"""
Pharma Nexus ERP 2.0 - Contabilidad de Partida Doble (Capítulo XVIII)
Plan de cuentas, asientos balanceados (debe == haber) y balance de comprobación.
"""
import sqlite3
import uuid
from datetime import datetime
from typing import Any, Dict, List


DEFAULT_ACCOUNTS = [
    ("1101", "Caja General", "ACTIVO"),
    ("1102", "Bancos", "ACTIVO"),
    ("1103", "Cuentas por Cobrar ARS", "ACTIVO"),
    ("1201", "Inventario de Mercancías", "ACTIVO"),
    ("2101", "Cuentas por Pagar Proveedores", "PASIVO"),
    ("2102", "ITBIS por Pagar", "PASIVO"),
    ("3101", "Capital Social", "PATRIMONIO"),
    ("4101", "Ingresos por Ventas", "INGRESO"),
    ("5101", "Costo de Ventas", "GASTO"),
]


def ensure_accounting_tables(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS acc_accounts (
            code TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            account_type TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS acc_journal_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entry_code TEXT NOT NULL UNIQUE,
            description TEXT NOT NULL,
            reference TEXT DEFAULT '',
            created_by TEXT DEFAULT 'system',
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS acc_journal_lines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entry_id INTEGER NOT NULL,
            account_code TEXT NOT NULL,
            debit REAL NOT NULL DEFAULT 0.0,
            credit REAL NOT NULL DEFAULT 0.0,
            FOREIGN KEY (entry_id) REFERENCES acc_journal_entries(id),
            FOREIGN KEY (account_code) REFERENCES acc_accounts(code)
        )
        """
    )


def seed_default_chart(conn: sqlite3.Connection) -> None:
    ensure_accounting_tables(conn)
    for code, name, acc_type in DEFAULT_ACCOUNTS:
        conn.execute(
            "INSERT OR IGNORE INTO acc_accounts (code, name, account_type) VALUES (?, ?, ?)",
            (code, name, acc_type),
        )


def create_journal_entry(
    conn: sqlite3.Connection,
    description: str,
    lines: List[Dict[str, Any]],
    reference: str = "",
    created_by: str = "system",
) -> Dict[str, Any]:
    seed_default_chart(conn)
    if not lines or len(lines) < 2:
        raise ValueError("Un asiento contable requiere al menos 2 líneas.")

    total_debit = round(sum(float(l.get("debit", 0.0)) for l in lines), 2)
    total_credit = round(sum(float(l.get("credit", 0.0)) for l in lines), 2)
    if total_debit <= 0 or total_debit != total_credit:
        raise ValueError(
            f"Asiento desbalanceado: Debe ({total_debit}) != Haber ({total_credit})."
        )

    entry_code = f"ASI-{uuid.uuid4().hex[:8].upper()}"
    now_iso = datetime.now().isoformat(timespec="seconds")
    cur = conn.execute(
        """
        INSERT INTO acc_journal_entries (entry_code, description, reference, created_by, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (entry_code, description.strip(), reference.strip(), created_by, now_iso),
    )
    entry_id = cur.lastrowid
    for line in lines:
        conn.execute(
            """
            INSERT INTO acc_journal_lines (entry_id, account_code, debit, credit)
            VALUES (?, ?, ?, ?)
            """,
            (
                entry_id,
                str(line["account_code"]).strip(),
                round(float(line.get("debit", 0.0)), 2),
                round(float(line.get("credit", 0.0)), 2),
            ),
        )
    return {
        "entry_code": entry_code,
        "description": description.strip(),
        "total_debit": total_debit,
        "total_credit": total_credit,
        "created_at": now_iso,
    }


def get_trial_balance(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    seed_default_chart(conn)
    rows = conn.execute(
        """
        SELECT a.code, a.name, a.account_type,
               COALESCE(SUM(l.debit), 0.0) AS total_debit,
               COALESCE(SUM(l.credit), 0.0) AS total_credit
        FROM acc_accounts a
        LEFT JOIN acc_journal_lines l ON l.account_code = a.code
        GROUP BY a.code, a.name, a.account_type
        ORDER BY a.code ASC
        """
    ).fetchall()
    return [
        {
            "code": r[0],
            "name": r[1],
            "account_type": r[2],
            "total_debit": round(r[3], 2),
            "total_credit": round(r[4], 2),
            "balance": round(r[3] - r[4], 2),
        }
        for r in rows
    ]
