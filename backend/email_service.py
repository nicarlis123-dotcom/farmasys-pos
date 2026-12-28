"""
FarmaSys - Servicio de Envío de Correos Electrónicos (Recuperación de Contraseña)
Soporta:
  1. Resend HTTPS API   (RESEND_API_KEY, EMAIL_FROM)     -> Recomendado para Render (puerto 443)
  2. Brevo HTTPS API    (BREVO_API_KEY, EMAIL_FROM)      -> Alternativa HTTPS para Render
  3. SMTP estándar/SSL  (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM)
     - Puerto 465 o SMTP_USE_SSL=1 -> SMTP_SSL
     - Puerto 587 (Gmail/Outlook/Zoho) -> SMTP + STARTTLS
"""
from __future__ import annotations

import json
import os
import smtplib
import urllib.error
import urllib.request
from email.message import EmailMessage
from typing import Any, Dict


def load_dotenv_file(env_path: str) -> None:
    """Carga variables desde un archivo .env local sin sobrescribir las del entorno del sistema."""
    if not env_path or not os.path.isfile(env_path):
        return
    try:
        with open(env_path, "r", encoding="utf-8") as fh:
            for raw_line in fh:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = val
    except Exception:
        pass


def get_email_config_status() -> Dict[str, Any]:
    """Indica qué proveedor de correo está configurado actualmente (sin exponer secretos)."""
    if os.environ.get("RESEND_API_KEY", "").strip():
        return {"configured": True, "provider": "resend"}
    if os.environ.get("BREVO_API_KEY", "").strip():
        return {"configured": True, "provider": "brevo"}
    if (
        os.environ.get("SMTP_HOST", "").strip()
        and os.environ.get("SMTP_USER", "").strip()
        and os.environ.get("SMTP_PASS", "").strip()
    ):
        return {"configured": True, "provider": "smtp"}
    return {"configured": False, "provider": "none"}


def _send_via_resend(to_email: str, subject: str, text_body: str, html_body: str) -> Dict[str, Any]:
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    from_addr = (
        os.environ.get("EMAIL_FROM", "").strip()
        or os.environ.get("SMTP_FROM", "").strip()
        or "FarmaSys <onboarding@resend.dev>"
    )
    payload = json.dumps({
        "from": from_addr,
        "to": [to_email],
        "subject": subject,
        "text": text_body,
        "html": html_body,
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=payload,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "FarmaSys-ERP/2.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if 200 <= resp.status < 300:
                return {"sent": True, "provider": "resend", "error": ""}
            return {"sent": False, "provider": "resend", "error": f"HTTP {resp.status}"}
    except urllib.error.HTTPError as e:
        detail = ""
        try:
            detail = e.read().decode("utf-8", errors="ignore")[:240]
        except Exception:
            detail = str(e)
        return {"sent": False, "provider": "resend", "error": f"Resend HTTP {e.code}: {detail}"}
    except Exception as e:
        return {"sent": False, "provider": "resend", "error": f"Resend error: {e}"}


def _send_via_brevo(to_email: str, subject: str, text_body: str, html_body: str) -> Dict[str, Any]:
    api_key = os.environ.get("BREVO_API_KEY", "").strip()
    from_email = (
        os.environ.get("EMAIL_FROM", "").strip()
        or os.environ.get("SMTP_FROM", "").strip()
        or os.environ.get("SMTP_USER", "").strip()
    )
    from_name = os.environ.get("EMAIL_FROM_NAME", "FarmaSys").strip() or "FarmaSys"
    if not from_email:
        return {"sent": False, "provider": "brevo", "error": "Falta EMAIL_FROM para Brevo."}
    payload = json.dumps({
        "sender": {"name": from_name, "email": from_email},
        "to": [{"email": to_email}],
        "subject": subject,
        "textContent": text_body,
        "htmlContent": html_body,
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=payload,
        headers={
            "api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if 200 <= resp.status < 300:
                return {"sent": True, "provider": "brevo", "error": ""}
            return {"sent": False, "provider": "brevo", "error": f"HTTP {resp.status}"}
    except urllib.error.HTTPError as e:
        detail = ""
        try:
            detail = e.read().decode("utf-8", errors="ignore")[:240]
        except Exception:
            detail = str(e)
        return {"sent": False, "provider": "brevo", "error": f"Brevo HTTP {e.code}: {detail}"}
    except Exception as e:
        return {"sent": False, "provider": "brevo", "error": f"Brevo error: {e}"}


def _send_via_smtp(to_email: str, subject: str, text_body: str, html_body: str) -> Dict[str, Any]:
    smtp_host = os.environ.get("SMTP_HOST", "").strip()
    smtp_port = int(os.environ.get("SMTP_PORT", "587") or 587)
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    # Limpiar espacios en App Passwords de Gmail (ej. "abcd efgh ijkl mnop")
    smtp_pass = "".join(os.environ.get("SMTP_PASS", "").split())
    smtp_from = (
        os.environ.get("SMTP_FROM", "").strip()
        or os.environ.get("EMAIL_FROM", "").strip()
        or smtp_user
        or "no-reply@farmasys.app"
    )
    use_ssl = os.environ.get("SMTP_USE_SSL", "").strip().lower() in ("1", "true", "yes") or smtp_port == 465

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = smtp_from
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    try:
        if use_ssl:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
                server.ehlo()
                server.login(smtp_user, smtp_pass)
                server.send_message(msg)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.ehlo()
                server.starttls()
                server.ehlo()
                server.login(smtp_user, smtp_pass)
                server.send_message(msg)
        return {"sent": True, "provider": "smtp", "error": ""}
    except Exception as e:
        return {"sent": False, "provider": "smtp", "error": str(e)}


def send_password_reset_email(to_email: str, recipient_name: str, code: str) -> Dict[str, Any]:
    """Envía el código de recuperación de 6 dígitos usando el proveedor configurado."""
    status = get_email_config_status()
    if not status["configured"]:
        return {"sent": False, "provider": "none", "error": "No hay proveedor de correo configurado."}

    safe_name = str(recipient_name or "Paciente").strip()
    subject = f"Código de verificación ({code}) - FarmaSys"
    text_body = (
        f"Hola {safe_name},\n\n"
        f"Tu código de verificación para cambiar tu contraseña en FarmaSys es:\n\n"
        f"    {code}\n\n"
        f"Este código expira en 15 minutos.\n"
        f"Si no solicitaste este cambio, puedes ignorar este correo.\n"
    )
    html_body = f"""
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
      <h2 style="margin:0 0 12px;color:#0f172a;font-size:20px;">FarmaSys · Recuperación de Contraseña</h2>
      <p style="color:#334155;font-size:14px;line-height:1.5;">Hola <strong>{safe_name}</strong>,</p>
      <p style="color:#334155;font-size:14px;line-height:1.5;">Usa el siguiente código de verificación de 6 dígitos en la aplicación para establecer tu nueva contraseña:</p>
      <div style="margin:20px 0;padding:16px;text-align:center;background:#f0fdfa;border:2px dashed #0d9488;border-radius:12px;">
        <span style="font-family:monospace;font-size:32px;font-weight:900;letter-spacing:6px;color:#0f766e;">{code}</span>
      </div>
      <p style="color:#64748b;font-size:12px;margin:0;">Este código expira en <strong>15 minutos</strong>. Si no solicitaste este cambio, ignora este mensaje.</p>
    </div>
    """

    provider = status["provider"]
    if provider == "resend":
        return _send_via_resend(to_email, subject, text_body, html_body)
    if provider == "brevo":
        return _send_via_brevo(to_email, subject, text_body, html_body)
    return _send_via_smtp(to_email, subject, text_body, html_body)
