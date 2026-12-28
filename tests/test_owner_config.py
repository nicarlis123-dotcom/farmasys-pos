"""
Pharma Nexus ERP 2.0 - Pruebas de Clave Técnica de Configuración del Dueño
"""
import os
import sqlite3
import sys
import unittest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import owner_config_service  # noqa: E402


class TestOwnerConfigService(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = sqlite3.connect(":memory:")
        owner_config_service.ensure_owner_config_table(self.conn)

    def tearDown(self) -> None:
        self.conn.close()

    def test_no_custom_password_returns_none(self) -> None:
        self.assertFalse(owner_config_service.has_custom_password(self.conn))
        self.assertIsNone(owner_config_service.verify_custom_password(self.conn, "anything"))

    def test_set_and_verify_custom_password(self) -> None:
        owner_config_service.set_custom_password(self.conn, "ClaveSegura99", updated_by="owner")
        self.conn.commit()
        self.assertTrue(owner_config_service.has_custom_password(self.conn))
        self.assertTrue(owner_config_service.verify_custom_password(self.conn, "ClaveSegura99"))
        self.assertFalse(owner_config_service.verify_custom_password(self.conn, "wrong"))

    def test_reject_too_short_password(self) -> None:
        with self.assertRaises(ValueError):
            owner_config_service.set_custom_password(self.conn, "12")


if __name__ == "__main__":
    unittest.main()
