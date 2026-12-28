"""
Pharma Nexus ERP 2.0 - Suite de Pruebas Fase 3 (Ventas Suspendidas y Recuperación)
"""
import os
import sqlite3
import sys
import unittest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import pos_holds_service  # noqa: E402


class TestPosHoldsService(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = sqlite3.connect(":memory:")
        pos_holds_service.ensure_holds_table(self.conn)

    def tearDown(self) -> None:
        self.conn.close()

    def test_create_list_and_restore_held_sale(self) -> None:
        items = [{"product_id": 10, "name": "Acetaminofén 500mg", "qty": 2, "price": 50.0}]
        created = pos_holds_service.create_held_sale(
            self.conn,
            items=items,
            customer_name="Juan Pérez",
            notes="Cliente fue a buscar efectivo",
            created_by="cajero_1",
        )
        self.conn.commit()
        self.assertTrue(created["hold_code"].startswith("HOLD-"))
        self.assertEqual(created["status"], "HELD")

        held_list = pos_holds_service.list_held_sales(self.conn)
        self.assertEqual(len(held_list), 1)
        self.assertEqual(held_list[0]["customer_name"], "Juan Pérez")

        restored = pos_holds_service.restore_held_sale(self.conn, created["hold_code"])
        self.conn.commit()
        self.assertIsNotNone(restored)
        self.assertEqual(restored["status"], "RESTORED")
        self.assertEqual(len(restored["items"]), 1)

        # Ya no debe aparecer como HELD
        self.assertEqual(len(pos_holds_service.list_held_sales(self.conn)), 0)


if __name__ == "__main__":
    unittest.main()
