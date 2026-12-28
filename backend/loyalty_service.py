"""
Pharma Nexus ERP 2.0 - Plan Único de Fidelización: Familia Davalsi (Capítulo XIII)
Todo paciente registrado en la App o identificado por cédula/teléfono en caja queda
inscrito en Familia Davalsi con acreditación automática de puntos y vencimiento 31 Dic 11:59 PM.
"""
import re
import sqlite3
from datetime import datetime
from typing import Any, Dict, Optional


PLAN_NAME = "Familia Davalsi"


def _digits_only(value: str) -> str:
    return re.sub(r"\D", "", str(value or ""))


def get_year_end_expiry(now: Optional[datetime] = None) -> str:
    ref = now or datetime.now()
    return f"{ref.year}-12-31 23:59:00"


def ensure_loyalty_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS loyalty_familia_davalsi (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_phone TEXT NOT NULL DEFAULT '',
            patient_cedula TEXT DEFAULT '',
            patient_name TEXT DEFAULT '',
            plan_name TEXT NOT NULL DEFAULT 'Familia Davalsi',
            points_balance INTEGER NOT NULL DEFAULT 0,
            expires_at TEXT NOT NULL,
            enrolled_at TEXT NOT NULL
        )
        """
    )
    cols = {r[1] for r in conn.execute("PRAGMA table_info(loyalty_familia_davalsi)").fetchall()}
    if "patient_cedula" not in cols:
        conn.execute("ALTER TABLE loyalty_familia_davalsi ADD COLUMN patient_cedula TEXT DEFAULT ''")
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_loyalty_cedula ON loyalty_familia_davalsi(patient_cedula)"
    )
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_loyalty_phone ON loyalty_familia_davalsi(patient_phone)"
    )


def _row_to_dict(row: tuple) -> Dict[str, Any]:
    return {
        "patient_phone": row[0],
        "patient_cedula": row[1] or "",
        "patient_name": row[2] or "",
        "plan_name": row[3],
        "points_balance": int(row[4] or 0),
        "expires_at": row[5],
        "enrolled_at": row[6],
    }


def _find_member_row(
    conn: sqlite3.Connection, clean_cedula: str, clean_phone: str
) -> Optional[tuple]:
    row = None
    if clean_cedula:
        row = conn.execute(
            """
            SELECT patient_phone, patient_cedula, patient_name, plan_name,
                   points_balance, expires_at, enrolled_at
            FROM loyalty_familia_davalsi
            WHERE patient_cedula = ?
            ORDER BY id DESC LIMIT 1
            """,
            (clean_cedula,),
        ).fetchone()
    if not row and clean_phone:
        row = conn.execute(
            """
            SELECT patient_phone, patient_cedula, patient_name, plan_name,
                   points_balance, expires_at, enrolled_at
            FROM loyalty_familia_davalsi
            WHERE patient_phone = ?
            ORDER BY id DESC LIMIT 1
            """,
            (clean_phone,),
        ).fetchone()
    return row


def enroll_or_get_member(
    conn: sqlite3.Connection,
    patient_phone: str = "",
    patient_name: str = "",
    patient_cedula: str = "",
) -> Dict[str, Any]:
    ensure_loyalty_table(conn)
    clean_cedula = _digits_only(patient_cedula)
    clean_phone = _digits_only(patient_phone)
    if not clean_cedula and not clean_phone:
        raise ValueError("La cédula o el teléfono del paciente es obligatorio.")

    row = _find_member_row(conn, clean_cedula, clean_phone)
    if row:
        member = _row_to_dict(row)
        # Sincronizar cédula/teléfono/nombre si faltaban
        new_ced = member["patient_cedula"] or clean_cedula
        new_ph = member["patient_phone"] or clean_phone
        new_nm = (patient_name or "").strip() or member["patient_name"]
        if (
            new_ced != member["patient_cedula"]
            or new_ph != member["patient_phone"]
            or new_nm != member["patient_name"]
        ):
            conn.execute(
                """
                UPDATE loyalty_familia_davalsi
                SET patient_cedula = ?, patient_phone = ?, patient_name = ?
                WHERE (patient_cedula = ? AND ? != '') OR (patient_phone = ? AND ? != '')
                """,
                (new_ced, new_ph, new_nm, member["patient_cedula"], member["patient_cedula"], member["patient_phone"], member["patient_phone"]),
            )
            member["patient_cedula"] = new_ced
            member["patient_phone"] = new_ph
            member["patient_name"] = new_nm
        return member

    now = datetime.now()
    enrolled_at = now.isoformat(timespec="seconds")
    expires_at = get_year_end_expiry(now)
    clean_name = (patient_name or "").strip()
    conn.execute(
        """
        INSERT INTO loyalty_familia_davalsi (
            patient_phone, patient_cedula, patient_name, plan_name,
            points_balance, expires_at, enrolled_at
        ) VALUES (?, ?, ?, ?, 0, ?, ?)
        """,
        (clean_phone, clean_cedula, clean_name, PLAN_NAME, expires_at, enrolled_at),
    )
    return {
        "patient_phone": clean_phone,
        "patient_cedula": clean_cedula,
        "patient_name": clean_name,
        "plan_name": PLAN_NAME,
        "points_balance": 0,
        "expires_at": expires_at,
        "enrolled_at": enrolled_at,
    }


def add_purchase_points(
    conn: sqlite3.Connection,
    patient_phone: str = "",
    purchase_amount: float = 0.0,
    patient_name: str = "",
    patient_cedula: str = "",
) -> Dict[str, Any]:
    member = enroll_or_get_member(
        conn,
        patient_phone=patient_phone,
        patient_name=patient_name,
        patient_cedula=patient_cedula,
    )
    earned = max(0, int(float(purchase_amount or 0.0) // 100))
    new_balance = int(member["points_balance"]) + earned
    new_expiry = get_year_end_expiry()
    if member["patient_cedula"]:
        conn.execute(
            """
            UPDATE loyalty_familia_davalsi
            SET points_balance = ?, expires_at = ?
            WHERE patient_cedula = ?
            """,
            (new_balance, new_expiry, member["patient_cedula"]),
        )
    else:
        conn.execute(
            """
            UPDATE loyalty_familia_davalsi
            SET points_balance = ?, expires_at = ?
            WHERE patient_phone = ?
            """,
            (new_balance, new_expiry, member["patient_phone"]),
        )
    member["points_balance"] = new_balance
    member["expires_at"] = new_expiry
    member["earned_points"] = earned
    return member


def redeem_points(
    conn: sqlite3.Connection,
    points_to_redeem: int,
    patient_phone: str = "",
    patient_cedula: str = "",
    point_value_rd: float = 1.0,
) -> Dict[str, Any]:
    """Canjea puntos de Familia Davalsi (1 punto = RD$ 1.00 por defecto) con validación estricta."""
    ensure_loyalty_table(conn)
    pts = int(points_to_redeem or 0)
    if pts <= 0:
        raise ValueError("La cantidad de puntos a canjear debe ser mayor a 0.")

    clean_cedula = _digits_only(patient_cedula)
    clean_phone = _digits_only(patient_phone)
    if not clean_cedula and not clean_phone:
        raise ValueError("Indica la cédula o el teléfono del cliente para canjear puntos.")

    row = _find_member_row(conn, clean_cedula, clean_phone)
    if not row:
        raise ValueError("Cliente no inscrito en Familia Davalsi.")

    member = _row_to_dict(row)
    if member["points_balance"] < pts:
        raise ValueError(
            f"Puntos insuficientes. Disponibles: {member['points_balance']} pts."
        )

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if member["expires_at"] and member["expires_at"] < now_str:
        raise ValueError("Los puntos del cliente se encuentran vencidos.")

    new_balance = member["points_balance"] - pts
    discount_rd = round(pts * float(point_value_rd), 2)
    if member["patient_cedula"]:
        conn.execute(
            "UPDATE loyalty_familia_davalsi SET points_balance = ? WHERE patient_cedula = ?",
            (new_balance, member["patient_cedula"]),
        )
    else:
        conn.execute(
            "UPDATE loyalty_familia_davalsi SET points_balance = ? WHERE patient_phone = ?",
            (new_balance, member["patient_phone"]),
        )

    return {
        "patient_cedula": member["patient_cedula"],
        "patient_phone": member["patient_phone"],
        "patient_name": member["patient_name"],
        "points_redeemed": pts,
        "discount_rd": discount_rd,
        "remaining_balance": new_balance,
        "expires_at": member["expires_at"],
    }


def list_all_members_merged(
    tenant_conn: sqlite3.Connection,
    master_conn: Optional[sqlite3.Connection] = None,
) -> list:
    """
    Lista todos los inscritos del plan único Familia Davalsi combinando:
    - Todos los pacientes registrados en la App (pacientes_usuarios en master_conn)
    - Todos los miembros con puntos en loyalty_familia_davalsi (tenant_conn)
    Todo paciente registrado en la App queda inscrito automáticamente en Familia Davalsi.
    """
    ensure_loyalty_table(tenant_conn)
    default_expiry = get_year_end_expiry()

    loyalty_rows = tenant_conn.execute(
        """
        SELECT patient_phone, patient_cedula, patient_name, plan_name,
               points_balance, expires_at, enrolled_at
        FROM loyalty_familia_davalsi
        ORDER BY points_balance DESC, id DESC
        """
    ).fetchall()

    by_key: Dict[str, Dict[str, Any]] = {}
    ordered: list = []

    def _make_key(ced: str, tel: str) -> str:
        c = _digits_only(ced)
        t = _digits_only(tel)
        if c:
            return f"C:{c}"
        if t:
            return f"T:{t[-10:] if len(t) >= 10 else t}"
        return ""

    if master_conn is not None:
        try:
            pac_rows = master_conn.execute(
                """
                SELECT id, nombre_completo, telefono, cedula, email, direccion_frecuente, fecha_registro
                FROM pacientes_usuarios
                WHERE activo = 1
                ORDER BY id DESC
                """
            ).fetchall()
            for r in pac_rows:
                nom = str(r[1] or "").strip()
                tel = _digits_only(r[2] or "")
                ced = _digits_only(r[3] or "")
                em = str(r[4] or "").strip().lower()
                direc = str(r[5] or "").strip()
                freg = str(r[6] or "").strip()
                k = _make_key(ced, tel)
                if not k:
                    continue
                item = {
                    "patient_name": nom,
                    "patient_phone": tel,
                    "patient_cedula": ced,
                    "patient_email": em,
                    "patient_address": direc,
                    "plan_name": PLAN_NAME,
                    "points_balance": 0,
                    "points_value_rd": 0.0,
                    "expires_at": default_expiry,
                    "enrolled_at": freg,
                    "source": "App Pacientes",
                }
                by_key[k] = item
                if tel:
                    by_key[f"T:{tel[-10:] if len(tel) >= 10 else tel}"] = item
                if ced:
                    by_key[f"C:{ced}"] = item
                ordered.append(item)
        except Exception:
            pass

    for lr in loyalty_rows:
        tel = _digits_only(lr[0] or "")
        ced = _digits_only(lr[1] or "")
        nom = str(lr[2] or "").strip()
        pts = int(lr[4] or 0)
        exp = str(lr[5] or default_expiry)
        enr = str(lr[6] or "")
        existing = (
            (by_key.get(f"C:{ced}") if ced else None)
            or (by_key.get(f"T:{tel[-10:] if len(tel) >= 10 else tel}") if tel else None)
        )
        if existing:
            existing["points_balance"] = max(existing["points_balance"], pts)
            existing["points_value_rd"] = round(float(existing["points_balance"]), 2)
            existing["expires_at"] = exp or default_expiry
            if nom and not existing["patient_name"]:
                existing["patient_name"] = nom
            if ced and not existing["patient_cedula"]:
                existing["patient_cedula"] = ced
            if tel and not existing["patient_phone"]:
                existing["patient_phone"] = tel
        else:
            k = _make_key(ced, tel)
            if not k:
                continue
            item = {
                "patient_name": nom or "Cliente Familia Davalsi",
                "patient_phone": tel,
                "patient_cedula": ced,
                "patient_email": "",
                "patient_address": "",
                "plan_name": PLAN_NAME,
                "points_balance": pts,
                "points_value_rd": round(float(pts), 2),
                "expires_at": exp or default_expiry,
                "enrolled_at": enr,
                "source": "Mostrador POS",
            }
            by_key[k] = item
            ordered.append(item)

    ordered.sort(key=lambda x: (-int(x.get("points_balance") or 0), str(x.get("patient_name") or "").lower()))
    return ordered

