"""
Pharma Nexus ERP 2.0 - Pruebas del Plan Familia Davalsi (Cédula, Puntos y Vencimiento 31 Dic)
"""
import os
import sqlite3
import sys
import unittest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import loyalty_service  # noqa: E402


class TestFamiliaDavalsiLoyalty(unittest.TestCase):
    def setUp(self) -> None:
        self.conn = sqlite3.connect(":memory:")
        loyalty_service.ensure_loyalty_table(self.conn)

    def tearDown(self) -> None:
        self.conn.close()

    def test_enroll_and_accumulate_points_with_expiry(self) -> None:
        member = loyalty_service.enroll_or_get_member(
            self.conn,
            patient_phone="809-555-1234",
            patient_name="María López",
            patient_cedula="402-1234567-1",
        )
        self.conn.commit()
        self.assertEqual(member["plan_name"], "Familia Davalsi")
        self.assertEqual(member["patient_cedula"], "40212345671")
        self.assertEqual(member["points_balance"], 0)
        self.assertTrue(member["expires_at"].endswith("-12-31 23:59:00"))

        # Acreditación usando solo la cédula con o sin guiones
        updated = loyalty_service.add_purchase_points(
            self.conn,
            patient_cedula="40212345671",
            purchase_amount=550.0,
        )
        self.conn.commit()
        self.assertEqual(updated["earned_points"], 5)
        self.assertEqual(updated["points_balance"], 5)

        # Consulta por cédula devuelve los mismos 5 puntos
        found = loyalty_service.enroll_or_get_member(
            self.conn, patient_cedula="402-1234567-1"
        )
        self.assertEqual(found["points_balance"], 5)

        # Canje válido de 3 puntos = RD$ 3.00
        red = loyalty_service.redeem_points(
            self.conn, points_to_redeem=3, patient_cedula="402-1234567-1"
        )
        self.conn.commit()
        self.assertEqual(red["points_redeemed"], 3)
        self.assertEqual(red["discount_rd"], 3.0)
        self.assertEqual(red["remaining_balance"], 2)

        # Rechazar canje mayor al saldo disponible
        with self.assertRaises(ValueError):
            loyalty_service.redeem_points(
                self.conn, points_to_redeem=10, patient_cedula="40212345671"
            )


if __name__ == "__main__":
    unittest.main()
