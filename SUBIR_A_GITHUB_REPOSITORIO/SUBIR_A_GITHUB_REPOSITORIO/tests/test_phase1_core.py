"""
Pharma Nexus ERP 2.0 - Suite de Pruebas Fase 1 (Núcleo, Auditoría y Seguridad)
"""
import os
import sqlite3
import sys
import unittest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import audit_service  # noqa: E402


class TestAuditService(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = sqlite3.connect(":memory:")
        audit_service.ensure_audit_table(self.conn)

    def tearDown(self) -> None:
        self.conn.close()

    def test_log_and_filter_audit_events(self) -> None:
        tx1 = audit_service.log_audit_event(
            self.conn,
            operation="PRICE_CHANGE",
            entity="product",
            username="admin_test",
            role="Administrador",
            entity_id=101,
            old_value={"price": 100.0},
            new_value={"price": 120.0},
            reason="Ajuste de proveedor",
            ip_address="127.0.0.1",
        )
        tx2 = audit_service.log_audit_event(
            self.conn,
            operation="SALE_VOID",
            entity="sale",
            username="cajero_1",
            role="Cajero",
            entity_id=505,
            old_value={"status": "COMPLETADA"},
            new_value={"status": "ANULADA"},
            reason="Error de digitación",
        )
        self.conn.commit()

        self.assertTrue(len(tx1) == 32)
        self.assertTrue(len(tx2) == 32)

        all_logs = audit_service.list_audit_logs(self.conn, limit=10)
        self.assertEqual(len(all_logs), 2)
        self.assertEqual(all_logs[0]["operation"], "SALE_VOID")
        self.assertEqual(all_logs[1]["operation"], "PRICE_CHANGE")

        price_logs = audit_service.list_audit_logs(
            self.conn, operation="PRICE_CHANGE", entity="product"
        )
        self.assertEqual(len(price_logs), 1)
        self.assertEqual(price_logs[0]["username"], "admin_test")
        self.assertIn("120.0", price_logs[0]["new_value"])


if __name__ == "__main__":
    unittest.main()
