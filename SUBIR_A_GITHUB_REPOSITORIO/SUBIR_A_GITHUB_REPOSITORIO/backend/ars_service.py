"""
Pharma Nexus ERP 2.0 - Módulo de Seguros Médicos y ARS (Capítulo XVI)
Gestión de aseguradoras, coberturas, copagos y reclamaciones sin simular API externas.
"""
import sqlite3
import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional


def ensure_ars_tables(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ars_insurers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            rnc TEXT DEFAULT '',
            default_coverage_pct REAL NOT NULL DEFAULT 80.0,
            active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS ars_claims (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            claim_code TEXT NOT NULL UNIQUE,
            insurer_id INTEGER NOT NULL,
            sale_id INTEGER,
            affiliate_code TEXT NOT NULL,
            authorization_code TEXT DEFAULT '',
            total_amount REAL NOT NULL,
            covered_amount REAL NOT NULL,
            patient_copay REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'PENDIENTE',
            created_at TEXT NOT NULL,
            FOREIGN KEY (insurer_id) REFERENCES ars_insurers(id)
        )
        """
    )


def create_insurer(
    conn: sqlite3.Connection,
    name: str,
    rnc: str = "",
    default_coverage_pct: float = 80.0,
) -> Dict[str, Any]:
    ensure_ars_tables(conn)
    clean_name = (name or "").strip()
    if not clean_name:
        raise ValueError("El nombre de la aseguradora/ARS es obligatorio.")
    pct = max(0.0, min(100.0, float(default_coverage_pct)))
    now_iso = datetime.now().isoformat(timespec="seconds")
    cur = conn.execute(
        """
        INSERT INTO ars_insurers (name, rnc, default_coverage_pct, active, created_at)
        VALUES (?, ?, ?, 1, ?)
        """,
        (clean_name, (rnc or "").strip(), pct, now_iso),
    )
    return {
        "id": cur.lastrowid,
        "name": clean_name,
        "rnc": (rnc or "").strip(),
        "default_coverage_pct": pct,
        "active": 1,
        "created_at": now_iso,
    }


def list_insurers(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    ensure_ars_tables(conn)
    rows = conn.execute(
        "SELECT id, name, rnc, default_coverage_pct, active, created_at FROM ars_insurers ORDER BY name ASC"
    ).fetchall()
    return [
        {
            "id": r[0],
            "name": r[1],
            "rnc": r[2],
            "default_coverage_pct": r[3],
            "active": r[4],
            "created_at": r[5],
        }
        for r in rows
    ]


def create_claim(
    conn: sqlite3.Connection,
    insurer_id: int,
    affiliate_code: str,
    total_amount: float,
    coverage_pct: Optional[float] = None,
    authorization_code: str = "",
    sale_id: Optional[int] = None,
) -> Dict[str, Any]:
    ensure_ars_tables(conn)
    row = conn.execute(
        "SELECT default_coverage_pct FROM ars_insurers WHERE id = ? AND active = 1",
        (insurer_id,),
    ).fetchone()
    if not row:
        raise ValueError("Aseguradora/ARS no encontrada o inactiva.")
    pct = max(0.0, min(100.0, float(coverage_pct if coverage_pct is not None else row[0])))
    total = round(max(0.0, float(total_amount)), 2)
    covered = round(total * (pct / 100.0), 2)
    copay = round(total - covered, 2)
    claim_code = f"ARS-{uuid.uuid4().hex[:8].upper()}"
    now_iso = datetime.now().isoformat(timespec="seconds")
    conn.execute(
        """
        INSERT INTO ars_claims (
            claim_code, insurer_id, sale_id, affiliate_code, authorization_code,
            total_amount, covered_amount, patient_copay, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', ?)
        """,
        (
            claim_code,
            insurer_id,
            sale_id,
            (affiliate_code or "").strip(),
            (authorization_code or "").strip(),
            total,
            covered,
            copay,
            now_iso,
        ),
    )
    return {
        "claim_code": claim_code,
        "insurer_id": insurer_id,
        "sale_id": sale_id,
        "affiliate_code": (affiliate_code or "").strip(),
        "authorization_code": (authorization_code or "").strip(),
        "total_amount": total,
        "covered_amount": covered,
        "patient_copay": copay,
        "status": "PENDIENTE",
        "created_at": now_iso,
    }


def list_claims(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    ensure_ars_tables(conn)
    rows = conn.execute(
        """
        SELECT c.claim_code, c.insurer_id, i.name, c.sale_id, c.affiliate_code,
               c.authorization_code, c.total_amount, c.covered_amount, c.patient_copay,
               c.status, c.created_at
        FROM ars_claims c
        JOIN ars_insurers i ON i.id = c.insurer_id
        ORDER BY c.id DESC
        """
    ).fetchall()
    return [
        {
            "claim_code": r[0],
            "insurer_id": r[1],
            "insurer_name": r[2],
            "sale_id": r[3],
            "affiliate_code": r[4],
            "authorization_code": r[5],
            "total_amount": r[6],
            "covered_amount": r[7],
            "patient_copay": r[8],
            "status": r[9],
            "created_at": r[10],
        }
        for r in rows
    ]
