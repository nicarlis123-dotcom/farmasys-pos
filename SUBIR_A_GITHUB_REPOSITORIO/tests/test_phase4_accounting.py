"""
Pharma Nexus ERP 2.0 - Suite de Pruebas Fase 4 (Contabilidad de Partida Doble)
"""
import os
import sqlite3
import sys
import unittest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import accounting_service  # noqa: E402


class TestAccountingService(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = sqlite3.connect(":memory:")
        accounting_service.seed_default_chart(self.conn)

    def tearDown(self) -> None:
        self.conn.close()

    def test_balanced_entry_and_trial_balance(self) -> None:
        entry = accounting_service.create_journal_entry(
            self.conn,
            description="Venta al contado #1001",
            lines=[
                {"account_code": "1101", "debit": 500.0, "credit": 0.0},
                {"account_code": "4101", "debit": 0.0, "credit": 500.0},
            ],
            reference="FAC-1001",
            created_by="cajero_1",
        )
        self.conn.commit()
        self.assertTrue(entry["entry_code"].startswith("ASI-"))
        self.assertEqual(entry["total_debit"], 500.0)

        balance = accounting_service.get_trial_balance(self.conn)
        by_code = {b["code"]: b for b in balance}
        self.assertEqual(by_code["1101"]["balance"], 500.0)
        self.assertEqual(by_code["4101"]["balance"], -500.0)

    def test_reject_unbalanced_entry(self) -> None:
        with self.assertRaises(ValueError):
            accounting_service.create_journal_entry(
                self.conn,
                description="Asiento inválido",
                lines=[
                    {"account_code": "1101", "debit": 500.0, "credit": 0.0},
                    {"account_code": "4101", "debit": 0.0, "credit": 400.0},
                ],
            )


if __name__ == "__main__":
    unittest.main()
