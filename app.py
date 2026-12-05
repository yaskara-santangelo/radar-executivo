"""Radar Executivo: static UI and ephemeral document text extraction."""
import codecs
import io
import os
import unicodedata

from flask import Flask, jsonify, request, send_from_directory
from pypdf import PdfReader
from werkzeug.exceptions import RequestEntityTooLarge

app = Flask(__name__, static_folder="static", static_url_path="/static")
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; style-src 'self'; "
        "img-src 'self' data:; font-src 'self'; connect-src 'self'; "
        "object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
    )
    return response


@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.errorhandler(RequestEntityTooLarge)
def too_large(_error):
    return jsonify(error="O arquivo deve ter no máximo 10 MB."), 413


def decode_text(data):
    if data.startswith((codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE)):
        text = data.decode("utf-16")
    elif data.startswith(codecs.BOM_UTF8):
        text = data.decode("utf-8-sig")
    else:
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError:
            text = data.decode("cp1252")
    if any(unicodedata.category(char) == "Cc" and char not in "\t\n\r\f" for char in text):
        raise ValueError("Non-text characters in upload")
    return text


@app.post("/api/extract")
def extract():
    """Extract only; do not save files, credentials or document contents."""
    upload = request.files.get("file")
    if not upload:
        return jsonify(error="Selecione um documento PDF ou TXT."), 400
    data = upload.read()
    warning = None
    try:
        filename = upload.filename.lower()
        if filename.endswith(".txt"):
            text = decode_text(data)
        elif filename.endswith(".pdf") and data.startswith(b"%PDF-"):
            reader = PdfReader(io.BytesIO(data))
            if reader.is_encrypted:
                return jsonify(error="O PDF está protegido. Envie uma cópia sem senha."), 400
            if len(reader.pages) > 150:
                return jsonify(error="Envie um PDF com até 150 páginas."), 400
            pages = [(page.extract_text() or "").strip() for page in reader.pages]
            text = "\n\n".join(page for page in pages if page)
            missing = len(pages) - sum(bool(page) for page in pages)
            if missing:
                warning = (
                    f"Não foi possível extrair texto de {missing} de {len(pages)} páginas. "
                    "Confira o conteúdo e complemente com OCR se houver páginas digitalizadas."
                )
        else:
            return jsonify(error="Formato não suportado. Envie um PDF com texto selecionável ou um TXT."), 400
    except Exception:
        return jsonify(error="Não foi possível ler o arquivo. Envie um PDF válido ou salve o TXT em UTF-8."), 400
    text = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    if len(text) < 20:
        if filename.endswith(".pdf"):
            return jsonify(error="Este PDF não tem texto suficiente para importar. Se for digitalizado, use OCR e envie o TXT gerado ou cole o texto reconhecido."), 400
        return jsonify(error="O TXT precisa ter pelo menos 20 caracteres de texto legível."), 400
    if len(text) > 250000:
        return jsonify(error="O texto ultrapassa 250 mil caracteres. Divida o documento."), 400
    result = {"text": text}
    if warning:
        result["warning"] = warning
    return jsonify(result)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "3000")))
