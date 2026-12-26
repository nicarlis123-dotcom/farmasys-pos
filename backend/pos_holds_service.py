"""
Pharma Nexus ERP 2.0 - Ventas Suspendidas y Recuperación (Capítulo VI)
Permite suspender carritos en el POS y recuperarlos sin descontar inventario hasta el cobro.
"""
import json
import sqlite3
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional


def ensure_holds_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS pos_held_sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            hold_code TEXT NOT NULL UNIQUE,
            customer_name TEXT DEFAULT '',
            items_json TEXT NOT NULL,
            notes TEXT DEFAULT '',
            created_by TEXT DEFAULT 'cajero',
            created_at TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'HELD'
        )
        """
    )


def create_held_sale(
    conn: sqlite3.Connection,
    items: List[Dict[str, Any]],
    customer_name: str = "",
    notes: str = "",
    created_by: str = "cajero",
) -> Dict[str, Any]:
    ensure_holds_table(conn)
    if not items:
        raise ValueError("No se puede suspender una venta vacía.")
    hold_code = f"HOLD-{uuid.uuid4().hex[:8].upper()}"
    now_iso = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        """
        INSERT INTO pos_held_sales (hold_code, customer_name, items_json, notes, created_by, created_at, status)
        VALUES (?, ?, ?, ?, ?, ?, 'HELD')
        """,
        (
            hold_code,
            customer_name or "",
            json.dumps(items, ensure_ascii=False),
            notes or "",
            created_by or "cajero",
            now_iso,
        ),
    )
    return {
        "hold_code": hold_code,
        "customer_name": customer_name or "",
        "items": items,
        "notes": notes or "",
        "created_by": created_by or "cajero",
        "created_at": now_iso,
        "status": "HELD",
    }


def list_held_sales(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    ensure_holds_table(conn)
    rows = conn.execute(
        """
        SELECT hold_code, customer_name, items_json, notes, created_by, created_at, status
        FROM pos_held_sales
        WHERE status = 'HELD'
        ORDER BY id DESC
        """
    ).fetchall()
    result: List[Dict[str, Any]] = []
    for r in rows:
        result.append(
            {
                "hold_code": r[0],
                "customer_name": r[1],
                "items": json.loads(r[2]),
                "notes": r[3],
                "created_by": r[4],
                "created_at": r[5],
                "status": r[6],
            }
        )
    return result


def restore_held_sale(conn: sqlite3.Connection, hold_code: str) -> Optional[Dict[str, Any]]:
    ensure_holds_table(conn)
    row = conn.execute(
        """
        SELECT hold_code, customer_name, items_json, notes, created_by, created_at
        FROM pos_held_sales
        WHERE hold_code = ? AND status = 'HELD'
        """,
        (hold_code,),
    ).fetchone()
    if not row:
        return None
    conn.execute(
        "UPDATE pos_held_sales SET status = 'RESTORED' WHERE hold_code = ?",
        (hold_code,),
    )
    return {
        "hold_code": row[0],
        "customer_name": row[1],
        "items": json.loads(row[2]),
        "notes": row[3],
        "created_by": row[4],
        "created_at": row[5],
        "status": "RESTORED",
    }
