"""Radar Executivo: static UI and ephemeral PDF text extraction."""
import io
import os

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


@app.post("/api/extract")
def extract():
    """Extract only; do not save files, credentials or document contents."""
    upload = request.files.get("file")
    if not upload:
        return jsonify(error="Selecione um documento PDF ou TXT."), 400
    data = upload.read()
    try:
        if upload.filename.lower().endswith(".txt"):
            text = data.decode("utf-8-sig")
        elif upload.filename.lower().endswith(".pdf") and data.startswith(b"%PDF-"):
            reader = PdfReader(io.BytesIO(data))
            if reader.is_encrypted:
                return jsonify(error="O PDF está protegido. Envie uma cópia sem senha."), 400
            if len(reader.pages) > 150:
                return jsonify(error="Envie um PDF com até 150 páginas."), 400
            text = "\n\n".join(page.extract_text() or "" for page in reader.pages)
        else:
            return jsonify(error="Formato não suportado. Use PDF com texto ou TXT em UTF-8."), 400
    except Exception:
        return jsonify(error="Não foi possível ler o arquivo. Tente um PDF com texto ou TXT em UTF-8."), 400
    if len(text.strip()) < 20:
        return jsonify(error="Nenhum texto legível encontrado. PDFs digitalizados precisam de OCR; envie um TXT ou cole o texto."), 400
    if len(text) > 250000:
        return jsonify(error="O texto ultrapassa 250 mil caracteres. Divida o documento."), 400
    return jsonify(text=text.strip())


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "3000")))
