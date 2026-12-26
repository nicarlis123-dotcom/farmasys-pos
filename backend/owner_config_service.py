"""
Pharma Nexus ERP 2.0 - Protección de Configuración Técnica del Dueño
Almacena opcionalmente una contraseña exclusiva de configuración con hash PBKDF2-SHA256 y sal aleatoria.
Si no se ha configurado una clave propia, se valida con la clave real de administrador de la farmacia.
"""
import hashlib
import hmac
import os
import sqlite3
from datetime import datetime
from typing import Optional


def ensure_owner_config_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS owner_config_security (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            password_hash TEXT NOT NULL,
            salt_hex TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            updated_by TEXT DEFAULT 'admin'
        )
        """
    )


def _hash_password(password: str, salt: bytes) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, 100_000
    ).hex()


def has_custom_password(conn: sqlite3.Connection) -> bool:
    ensure_owner_config_table(conn)
    row = conn.execute("SELECT 1 FROM owner_config_security WHERE id = 1").fetchone()
    return row is not None


def set_custom_password(
    conn: sqlite3.Connection, new_password: str, updated_by: str = "admin"
) -> None:
    clean = (new_password or "").strip()
    if len(clean) < 4:
        raise ValueError("La contraseña de configuración debe tener al menos 4 caracteres.")
    ensure_owner_config_table(conn)
    salt = os.urandom(16)
    pwd_hash = _hash_password(clean, salt)
    now_iso = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        """
        INSERT INTO owner_config_security (id, password_hash, salt_hex, updated_at, updated_by)
        VALUES (1, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
            password_hash = excluded.password_hash,
            salt_hex = excluded.salt_hex,
            updated_at = excluded.updated_at,
            updated_by = excluded.updated_by
        """,
        (pwd_hash, salt.hex(), now_iso, updated_by or "admin"),
    )


def verify_custom_password(conn: sqlite3.Connection, candidate: str) -> Optional[bool]:
    """
    Devuelve:
    - True si existe clave propia y coincide.
    - False si existe clave propia y NO coincide.
    - None si no existe clave propia (debe validarse contra la clave admin real de la farmacia).
    """
    ensure_owner_config_table(conn)
    row = conn.execute(
        "SELECT password_hash, salt_hex FROM owner_config_security WHERE id = 1"
    ).fetchone()
    if not row:
        return None
    expected_hash, salt_hex = row[0], row[1]
    salt = bytes.fromhex(salt_hex)
    actual_hash = _hash_password((candidate or "").strip(), salt)
    return hmac.compare_digest(expected_hash, actual_hash)
