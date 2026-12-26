"""
Pharma Nexus ERP 2.0 - Plan Único de Fidelización: Familia Davalsi (Capítulo XIII)
Todo paciente registrado en la App queda inscrito en Familia Davalsi con puntos y fecha de vencimiento.
"""
import sqlite3
from datetime import datetime, timedelta
from typing import Any, Dict


PLAN_NAME = "Familia Davalsi"
DEFAULT_EXPIRY_DAYS = 180


def ensure_loyalty_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS loyalty_familia_davalsi (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_phone TEXT NOT NULL UNIQUE,
            patient_name TEXT DEFAULT '',
            plan_name TEXT NOT NULL DEFAULT 'Familia Davalsi',
            points_balance INTEGER NOT NULL DEFAULT 0,
            expires_at TEXT NOT NULL,
            enrolled_at TEXT NOT NULL
        )
        """
    )


def get_year_end_expiry(now: datetime | None = None) -> str:
    ref = now or datetime.now()
    return f"{ref.year}-12-31 23:59:00"


def enroll_or_get_member(
    conn: sqlite3.Connection,
    patient_phone: str,
    patient_name: str = "",
) -> Dict[str, Any]:
    ensure_loyalty_table(conn)
    clean_phone = (patient_phone or "").strip()
    if not clean_phone:
        raise ValueError("El teléfono del paciente es obligatorio.")

    row = conn.execute(
        """
        SELECT patient_phone, patient_name, plan_name, points_balance, expires_at, enrolled_at
        FROM loyalty_familia_davalsi
        WHERE patient_phone = ?
        """,
        (clean_phone,),
    ).fetchone()
    if row:
        return {
            "patient_phone": row[0],
            "patient_name": row[1],
            "plan_name": row[2],
            "points_balance": row[3],
            "expires_at": row[4],
            "enrolled_at": row[5],
        }

    now = datetime.now()
    enrolled_at = now.isoformat(timespec="seconds")
    expires_at = get_year_end_expiry(now)
    conn.execute(
        """
        INSERT INTO loyalty_familia_davalsi (
            patient_phone, patient_name, plan_name, points_balance, expires_at, enrolled_at
        ) VALUES (?, ?, ?, 0, ?, ?)
        """,
        (clean_phone, (patient_name or "").strip(), PLAN_NAME, expires_at, enrolled_at),
    )
    return {
        "patient_phone": clean_phone,
        "patient_name": (patient_name or "").strip(),
        "plan_name": PLAN_NAME,
        "points_balance": 0,
        "expires_at": expires_at,
        "enrolled_at": enrolled_at,
    }


def add_purchase_points(
    conn: sqlite3.Connection,
    patient_phone: str,
    purchase_amount: float,
    patient_name: str = "",
) -> Dict[str, Any]:
    member = enroll_or_get_member(conn, patient_phone, patient_name)
    earned = max(0, int(float(purchase_amount) // 100))
    new_balance = int(member["points_balance"]) + earned
    new_expiry = get_year_end_expiry()
    conn.execute(
        """
        UPDATE loyalty_familia_davalsi
        SET points_balance = ?, expires_at = ?,
            patient_name = CASE WHEN ? != '' THEN ? ELSE patient_name END
        WHERE patient_phone = ?
        """,
        (new_balance, new_expiry, patient_name, patient_name, member["patient_phone"]),
    )
    member["points_balance"] = new_balance
    member["expires_at"] = new_expiry
    member["earned_points"] = earned
    return member
