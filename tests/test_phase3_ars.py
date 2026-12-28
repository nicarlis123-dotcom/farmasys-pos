"""
Pharma Nexus ERP 2.0 - Suite de Pruebas Fase 3 (Seguros Médicos y ARS)
"""
import os
import sqlite3
import sys
import unittest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import ars_service  # noqa: E402


class TestArsService(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = sqlite3.connect(":memory:")
        ars_service.ensure_ars_tables(self.conn)

    def tearDown(self) -> None:
        self.conn.close()

    def test_insurer_and_claim_copay_calculation(self) -> None:
        insurer = ars_service.create_insurer(
            self.conn,
            name="ARS Humano",
            rnc="101010101",
            default_coverage_pct=80.0,
        )
        self.conn.commit()
        self.assertEqual(insurer["default_coverage_pct"], 80.0)

        claim = ars_service.create_claim(
            self.conn,
            insurer_id=insurer["id"],
            affiliate_code="AF-998877",
            total_amount=1000.0,
            authorization_code="AUTH-1234",
        )
        self.conn.commit()
        self.assertTrue(claim["claim_code"].startswith("ARS-"))
        self.assertEqual(claim["covered_amount"], 800.0)
        self.assertEqual(claim["patient_copay"], 200.0)

        claims = ars_service.list_claims(self.conn)
        self.assertEqual(len(claims), 1)
        self.assertEqual(claims[0]["insurer_name"], "ARS Humano")


if __name__ == "__main__":
    unittest.main()
