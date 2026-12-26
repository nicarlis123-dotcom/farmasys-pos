"""
Pharma Nexus ERP 2.0 - Servicio de Auditoría Inmutable (Capítulo XXIX)
Módulo independiente para registrar operaciones críticas sin modificar datos históricos.
"""
import json
import sqlite3
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional


def ensure_audit_table(conn: sqlite3.Connection) -> None:
    """Crea la tabla audit_logs y sus índices si no existen."""
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tx_id TEXT NOT NULL,
            created_at TEXT NOT NULL,
            user_id INTEGER,
            username TEXT NOT NULL,
            role TEXT DEFAULT '',
            operation TEXT NOT NULL,
            entity TEXT NOT NULL,
            entity_id TEXT DEFAULT '',
            old_value TEXT DEFAULT '',
            new_value TEXT DEFAULT '',
            reason TEXT DEFAULT '',
            ip_address TEXT DEFAULT ''
        )
        """
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC)"
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity, entity_id)"
    )


def _serialize(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    try:
        return json.dumps(value, ensure_ascii=False, default=str)
    except Exception:
        return str(value)


def log_audit_event(
    conn: sqlite3.Connection,
    operation: str,
    entity: str,
    username: str = "system",
    user_id: Optional[int] = None,
    role: str = "",
    entity_id: Any = "",
    old_value: Any = None,
    new_value: Any = None,
    reason: str = "",
    ip_address: str = "",
    tx_id: Optional[str] = None,
) -> str:
    """Inserta un registro de auditoría append-only y devuelve su tx_id."""
    ensure_audit_table(conn)
    event_tx = tx_id or uuid.uuid4().hex
    now_iso = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        """
        INSERT INTO audit_logs (
            tx_id, created_at, user_id, username, role,
            operation, entity, entity_id, old_value, new_value,
            reason, ip_address
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            event_tx,
            now_iso,
            user_id,
            username or "system",
            role or "",
            operation,
            entity,
            str(entity_id) if entity_id is not None else "",
            _serialize(old_value),
            _serialize(new_value),
            reason or "",
            ip_address or "",
        ),
    )
    return event_tx


def list_audit_logs(
    conn: sqlite3.Connection,
    limit: int = 100,
    operation: Optional[str] = None,
    entity: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Consulta los registros de auditoría más recientes con filtros opcionales."""
    ensure_audit_table(conn)
    query = (
        "SELECT id, tx_id, created_at, user_id, username, role, operation, "
        "entity, entity_id, old_value, new_value, reason, ip_address "
        "FROM audit_logs WHERE 1=1"
    )
    params: List[Any] = []
    if operation:
        query += " AND operation = ?"
        params.append(operation)
    if entity:
        query += " AND entity = ?"
        params.append(entity)
    query += " ORDER BY id DESC LIMIT ?"
    params.append(max(1, min(int(limit), 500)))

    rows = conn.execute(query, params).fetchall()
    cols = [
        "id", "tx_id", "created_at", "user_id", "username", "role",
        "operation", "entity", "entity_id", "old_value", "new_value",
        "reason", "ip_address",
    ]
    return [dict(zip(cols, r)) for r in rows]
