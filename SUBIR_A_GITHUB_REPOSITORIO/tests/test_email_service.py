"""
FarmaSys - Pruebas del Servicio de Envío de Correos (Resend, Brevo, SMTP 587/465)
"""
import io
import os
import shutil
import sys
import tempfile
import unittest
from unittest import mock

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import email_service  # noqa: E402
from database import DatabaseManager  # noqa: E402


class _FakeHTTPResponse:
    def __init__(self, status: int = 200, body: bytes = b'{"id":"ok"}') -> None:
        self.status = status
        self._body = body

    def read(self) -> bytes:
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class TestEmailService(unittest.TestCase):
    ENV_KEYS = [
        "RESEND_API_KEY",
        "BREVO_API_KEY",
        "EMAIL_FROM",
        "EMAIL_FROM_NAME",
        "SMTP_HOST",
        "SMTP_PORT",
        "SMTP_USER",
        "SMTP_PASS",
        "SMTP_FROM",
        "SMTP_USE_SSL",
    ]

    def setUp(self) -> None:
        self._saved_env = {k: os.environ.get(k) for k in self.ENV_KEYS}
        for k in self.ENV_KEYS:
            os.environ.pop(k, None)

    def tearDown(self) -> None:
        for k in self.ENV_KEYS:
            os.environ.pop(k, None)
            if self._saved_env[k] is not None:
                os.environ[k] = self._saved_env[k]

    def test_unconfigured_returns_provider_none(self) -> None:
        res = email_service.send_password_reset_email("test@example.com", "Juan", "123456")
        self.assertFalse(res["sent"])
        self.assertEqual(res["provider"], "none")

    def test_resend_https_delivery(self) -> None:
        os.environ["RESEND_API_KEY"] = "re_test_123"
        os.environ["EMAIL_FROM"] = "FarmaSys <no-reply@davalsi.com>"
        with mock.patch("urllib.request.urlopen", return_value=_FakeHTTPResponse(200)) as m_open:
            res = email_service.send_password_reset_email("pac@example.com", "Ana", "654321")
            self.assertTrue(res["sent"])
            self.assertEqual(res["provider"], "resend")
            req = m_open.call_args[0][0]
            self.assertEqual(req.full_url, "https://api.resend.com/emails")
            self.assertIn(b"654321", req.data)

    def test_brevo_https_delivery(self) -> None:
        os.environ["BREVO_API_KEY"] = "xkeysib-test"
        os.environ["EMAIL_FROM"] = "no-reply@davalsi.com"
        with mock.patch("urllib.request.urlopen", return_value=_FakeHTTPResponse(201)) as m_open:
            res = email_service.send_password_reset_email("pac@example.com", "Ana", "112233")
            self.assertTrue(res["sent"])
            self.assertEqual(res["provider"], "brevo")
            req = m_open.call_args[0][0]
            self.assertEqual(req.full_url, "https://api.brevo.com/v3/smtp/email")
            self.assertIn(b"112233", req.data)

    def test_smtp_starttls_strips_app_password_spaces(self) -> None:
        os.environ["SMTP_HOST"] = "smtp.gmail.com"
        os.environ["SMTP_PORT"] = "587"
        os.environ["SMTP_USER"] = "farmacia@gmail.com"
        os.environ["SMTP_PASS"] = "abcd efgh ijkl mnop"
        fake_srv = mock.MagicMock()
        fake_srv.__enter__.return_value = fake_srv
        with mock.patch("smtplib.SMTP", return_value=fake_srv) as m_smtp:
            res = email_service.send_password_reset_email("pac@example.com", "Luis", "998877")
            self.assertTrue(res["sent"])
            self.assertEqual(res["provider"], "smtp")
            m_smtp.assert_called_once_with("smtp.gmail.com", 587, timeout=15)
            fake_srv.starttls.assert_called_once()
            fake_srv.login.assert_called_once_with("farmacia@gmail.com", "abcdefghijklmnop")
            fake_srv.send_message.assert_called_once()

    def test_smtp_port_465_uses_ssl(self) -> None:
        os.environ["SMTP_HOST"] = "smtp.gmail.com"
        os.environ["SMTP_PORT"] = "465"
        os.environ["SMTP_USER"] = "farmacia@gmail.com"
        os.environ["SMTP_PASS"] = "secret1234"
        fake_srv = mock.MagicMock()
        fake_srv.__enter__.return_value = fake_srv
        with mock.patch("smtplib.SMTP_SSL", return_value=fake_srv) as m_ssl:
            res = email_service.send_password_reset_email("pac@example.com", "Luis", "445566")
            self.assertTrue(res["sent"])
            self.assertEqual(res["provider"], "smtp")
            m_ssl.assert_called_once_with("smtp.gmail.com", 465, timeout=15)
            fake_srv.login.assert_called_once_with("farmacia@gmail.com", "secret1234")

    def test_configured_provider_failure_raises_without_leaking_code(self) -> None:
        tmpdir = tempfile.mkdtemp(prefix="farmasys_mail_fail_")
        try:
            db = DatabaseManager(os.path.join(tmpdir, "farmacia_davalsi.db"))
            db.register_patient({
                "nombre_completo": "Usuario Prueba",
                "telefono": "8094445555",
                "email": "usuario@test.com",
                "clave_acceso": "1234",
            })
            os.environ["RESEND_API_KEY"] = "re_invalid"
            with mock.patch("urllib.request.urlopen", side_effect=RuntimeError("network down")):
                with self.assertRaises(ValueError) as ctx:
                    db.request_patient_password_reset("usuario@test.com")
                self.assertIn("RESEND", str(ctx.exception))
        finally:
            shutil.rmtree(tmpdir, ignore_errors=True)

    def test_dotenv_loader_preserves_existing_env(self) -> None:
        tmpdir = tempfile.mkdtemp(prefix="farmasys_dotenv_")
        try:
            envp = os.path.join(tmpdir, ".env")
            with open(envp, "w", encoding="utf-8") as fh:
                fh.write('SMTP_HOST="smtp.example.com"\nSMTP_PORT=587\n')
            os.environ["SMTP_PORT"] = "465"
            email_service.load_dotenv_file(envp)
            self.assertEqual(os.environ.get("SMTP_HOST"), "smtp.example.com")
            self.assertEqual(os.environ.get("SMTP_PORT"), "465")
        finally:
            shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
