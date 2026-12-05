import io
import unittest

from app import app
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject


class AppTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def upload(self, data, name):
        return self.client.post('/api/extract', data={'file': (io.BytesIO(data), name)})

    def test_shell_and_assets_have_security_headers(self):
        for path in ('/', '/static/app.js', '/static/style.css', '/static/manifest.json', '/static/icon-192.png', '/static/icon-512.png'):
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200, path)
            self.assertEqual(response.headers['X-Content-Type-Options'], 'nosniff')
            self.assertIn("script-src 'self'", response.headers['Content-Security-Policy'])
            response.close()

    def test_pdf_text_extraction(self):
        pdf = PdfWriter()
        page = pdf.add_blank_page(width=612, height=792)
        font = DictionaryObject({NameObject('/Type'): NameObject('/Font'), NameObject('/Subtype'): NameObject('/Type1'), NameObject('/BaseFont'): NameObject('/Helvetica')})
        page[NameObject('/Resources')] = DictionaryObject({NameObject('/Font'): DictionaryObject({NameObject('/F1'): font})})
        content = DecodedStreamObject()
        content.set_data(b'BT /F1 12 Tf 50 700 Td (Contrato: pagamento mensal de R$ 1500 no dia 10.) Tj ET')
        page[NameObject('/Contents')] = pdf._add_object(content)
        buffer = io.BytesIO()
        pdf.write(buffer)
        response = self.upload(buffer.getvalue(), 'contrato.pdf')
        self.assertEqual(response.status_code, 200)
        self.assertIn('pagamento mensal de R$ 1500', response.json['text'])

    def test_utf8_text_is_preserved(self):
        text = 'Cláusula de rescisão: multa de 10% do valor contratado.'
        response = self.upload(text.encode('utf-8-sig'), 'carta.txt')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json['text'], text)

    def test_legacy_and_utf16_encodings_preserve_portuguese(self):
        for encoding, dash in (('cp1252', '—'), ('latin-1', '-'), ('utf-16', '—')):
            text = f'Cláusula de rescisão {dash} aviso prévio.\r\nValor mensal: R$ 12.345,67.'
            with self.subTest(encoding=encoding):
                response = self.upload(text.encode(encoding), 'contrato.TXT')
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json['text'], text.replace('\r\n', '\n'))

    def test_binary_text_with_printable_suffix_is_rejected(self):
        response = self.upload(b'\0\x03Texto de contrato meramente demonstrativo', 'binario.txt')
        self.assertEqual(response.status_code, 400)

    def test_missing_or_invalid_file_rejected(self):
        self.assertEqual(self.client.post('/api/extract').status_code, 400)
        for data, name in ((b'not a PDF', 'test.pdf'), (b'hello', 'image.png'), (b'\xff\xfe', 'bad.txt'), (b'%PDF-broken', 'broken.pdf')):
            self.assertEqual(self.upload(data, name).status_code, 400, name)

    def test_scanned_or_empty_pdf_has_actionable_error(self):
        pdf = PdfWriter()
        pdf.add_blank_page(width=100, height=100)
        buffer = io.BytesIO()
        pdf.write(buffer)
        response = self.upload(buffer.getvalue(), 'blank.pdf')
        self.assertEqual(response.status_code, 400)
        self.assertIn('OCR', response.json['error'])
        self.assertIn('cole o texto', response.json['error'])

    def test_mixed_pdf_warns_when_only_some_pages_have_text(self):
        pdf = PdfWriter()
        page = pdf.add_blank_page(width=612, height=792)
        font = DictionaryObject({NameObject('/Type'): NameObject('/Font'), NameObject('/Subtype'): NameObject('/Type1'), NameObject('/BaseFont'): NameObject('/Helvetica')})
        page[NameObject('/Resources')] = DictionaryObject({NameObject('/Font'): DictionaryObject({NameObject('/F1'): font})})
        content = DecodedStreamObject()
        content.set_data(b'BT /F1 12 Tf 50 700 Td (Contrato: pagamento mensal de R$ 1500 no dia 10.) Tj ET')
        page[NameObject('/Contents')] = pdf._add_object(content)
        pdf.add_blank_page(width=612, height=792)
        buffer = io.BytesIO()
        pdf.write(buffer)
        response = self.upload(buffer.getvalue(), 'misto.pdf')
        self.assertEqual(response.status_code, 200)
        self.assertIn('pagamento mensal de R$ 1500', response.json['text'])
        self.assertIn('1 de 2', response.json['warning'])

    def test_encrypted_pdf_rejected(self):
        pdf = PdfWriter()
        pdf.add_blank_page(width=100, height=100)
        pdf.encrypt('example-password')
        buffer = io.BytesIO()
        pdf.write(buffer)
        response = self.upload(buffer.getvalue(), 'encrypted.pdf')
        self.assertEqual(response.status_code, 400)
        self.assertIn('senha', response.json['error'])

    def test_text_and_upload_limits(self):
        self.assertEqual(self.upload(b'a'*250001, 'long.txt').status_code, 400)
        response = self.upload(b'a'*(10*1024*1024), 'huge.txt')
        self.assertEqual(response.status_code, 413)
        self.assertIn('10 MB', response.json['error'])


if __name__ == '__main__':
    unittest.main()
