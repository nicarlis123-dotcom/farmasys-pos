"""
Pharma Nexus ERP 2.0 - Pruebas de Autenticación y Recuperación de Cuenta de Pacientes
"""
import os
import shutil
import sys
import tempfile
import unittest

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from database import DatabaseManager  # noqa: E402


class TestPatientAuth(unittest.TestCase):
    def setUp(self) -> None:
        self.tmpdir = tempfile.mkdtemp(prefix="farmasys_pat_auth_")
        self.db_path = os.path.join(self.tmpdir, "farmacia_davalsi.db")
        self.db = DatabaseManager(self.db_path)

    def tearDown(self) -> None:
        shutil.rmtree(self.tmpdir, ignore_errors=True)

    def test_register_and_login_by_email_phone_and_cedula(self) -> None:
        created = self.db.register_patient({
            "nombre_completo": "Eliot Prueba",
            "telefono": "(829) 284-2800",
            "cedula": "402-2052161-7",
            "email": "  Nicarlis123@Gmail.COM ",
            "clave_acceso": "1234",
            "direccion_frecuente": "Santo Domingo",
        })
        self.assertEqual(created["telefono"], "8292842800")
        self.assertEqual(created["cedula"], "40220521617")
        self.assertEqual(created["email"], "nicarlis123@gmail.com")
        self.assertEqual(created["pista_clave"], "")

        # Rechaza duplicados con distinto formato
        with self.assertRaises(ValueError):
            self.db.register_patient({
                "nombre_completo": "Dup Tel",
                "telefono": "8292842800",
                "email": "otro@gmail.com",
                "clave_acceso": "9999",
            })
        with self.assertRaises(ValueError):
            self.db.register_patient({
                "nombre_completo": "Dup Email",
                "telefono": "8091112222",
                "email": "NICARLIS123@gmail.com",
                "clave_acceso": "9999",
            })
        with self.assertRaises(ValueError):
            self.db.register_patient({
                "nombre_completo": "Dup Ced",
                "telefono": "8091113333",
                "cedula": "40220521617",
                "email": "otro2@gmail.com",
                "clave_acceso": "9999",
            })

        # Login exitoso por correo, teléfono (con/sin formato/+1) y cédula (con/sin guiones)
        for ident in [
            "nicarlis123@gmail.com",
            "  NICARLIS123@GMAIL.COM  ",
            "8292842800",
            "829-284-2800",
            "(829) 284-2800",
            "+1 829-284-2800",
            "40220521617",
            "402-2052161-7",
        ]:
            res = self.db.authenticate_patient(ident, "1234")
            self.assertEqual(res["id"], created["id"])

        # Contraseña incorrecta falla
        with self.assertRaises(ValueError) as ctx:
            self.db.authenticate_patient("nicarlis123@gmail.com", "wrong")
        self.assertIn("incorrecta", str(ctx.exception).lower())

    def test_email_digits_do_not_match_phone(self) -> None:
        self.db.register_patient({
            "nombre_completo": "Corto",
            "telefono": "123",
            "email": "corto@test.com",
            "clave_acceso": "1234",
        })
        with self.assertRaises(ValueError):
            self.db.authenticate_patient("otro123@test.com", "1234")

    def test_fallback_sync_email_from_pacientes_table(self) -> None:
        created = self.db.register_patient({
            "nombre_completo": "Sin Correo",
            "telefono": "8295559999",
            "email": "",
            "clave_acceso": "5678",
        })
        # Simular ficha en `pacientes` con correo pero sin sincronizar en `pacientes_usuarios`
        self.db.get_or_register_paciente({
            "nombre_completo": "Sin Correo",
            "telefono": "829-555-9999",
            "email": "Recuperado@Test.com",
        })

        # Login por correo debe encontrar la cuenta y sincronizar el correo
        res = self.db.authenticate_patient("recuperado@test.com", "5678")
        self.assertEqual(res["id"], created["id"])
        self.assertEqual(res["email"], "recuperado@test.com")

        # Recuperación de clave debe funcionar también
        reset_req = self.db.request_patient_password_reset("  RECUPERADO@test.com ")
        self.assertTrue(reset_req["ok"])
        code = reset_req["verification_code"]
        done = self.db.reset_patient_password_with_code("recuperado@test.com", code, "nueva99")
        self.assertTrue(done["ok"])
        self.assertEqual(self.db.authenticate_patient("recuperado@test.com", "nueva99")["id"], created["id"])

    def test_inactive_account_message(self) -> None:
        created = self.db.register_patient({
            "nombre_completo": "Inactivo",
            "telefono": "8097778888",
            "email": "inactivo@test.com",
            "clave_acceso": "4321",
        })
        with self.db._get_connection() as conn:
            conn.execute("UPDATE pacientes_usuarios SET activo = 0 WHERE id = ?", (created["id"],))
        with self.assertRaises(ValueError) as ctx:
            self.db.authenticate_patient("inactivo@test.com", "4321")
        self.assertIn("desactivada", str(ctx.exception).lower())

    def test_purge_all_patient_accounts_and_verify_session(self) -> None:
        c1 = self.db.register_patient({
            "nombre_completo": "Paciente Uno",
            "telefono": "8292842800",
            "email": "uno@test.com",
            "clave_acceso": "1234",
        })
        self.assertTrue(self.db.patient_account_exists(patient_id=c1["id"], telefono="8292842800", email="uno@test.com"))
        res = self.db.purge_all_patient_accounts()
        self.assertTrue(res["ok"])
        self.assertFalse(self.db.patient_account_exists(patient_id=c1["id"], telefono="8292842800", email="uno@test.com"))
        with self.assertRaises(ValueError):
            self.db.authenticate_patient("8292842800", "1234")

    def test_update_patient_phone_email_password_and_self_delete(self) -> None:
        c1 = self.db.register_patient({
            "nombre_completo": "Eliot Original",
            "telefono": "8292842800",
            "cedula": "40220521617",
            "email": "original@test.com",
            "clave_acceso": "1234",
            "direccion_frecuente": "Calle 1",
        })
        self.db.register_patient({
            "nombre_completo": "Otro Paciente",
            "telefono": "8090001111",
            "email": "ocupado@test.com",
            "clave_acceso": "5678",
        })

        # No permite usar teléfono ni correo de otro paciente
        with self.assertRaises(ValueError):
            self.db.update_patient_account(c1["id"], {"telefono": "809-000-1111"})
        with self.assertRaises(ValueError):
            self.db.update_patient_account(c1["id"], {"email": "OCUPADO@test.com"})

        # Actualizar teléfono, correo, nombre y contraseña
        updated = self.db.update_patient_account(c1["id"], {
            "nombre_completo": "Eliot Actualizado",
            "telefono": "829-999-0000",
            "email": "  NuevoCorreo@Test.com ",
            "direccion_frecuente": "Av. Nueva #10",
            "clave_actual": "1234",
            "nueva_clave": "abcd",
        })
        self.assertEqual(updated["telefono"], "8299990000")
        self.assertEqual(updated["email"], "nuevocorreo@test.com")
        self.assertEqual(updated["nombre_completo"], "Eliot Actualizado")

        # Login con nuevos datos funciona y clave vieja ya no
        self.assertEqual(self.db.authenticate_patient("nuevocorreo@test.com", "abcd")["id"], c1["id"])
        self.assertEqual(self.db.authenticate_patient("8299990000", "abcd")["id"], c1["id"])
        with self.assertRaises(ValueError):
            self.db.authenticate_patient("8299990000", "1234")

        # Borrado propio exige contraseña correcta
        with self.assertRaises(ValueError):
            self.db.delete_own_patient_account(c1["id"], "clave_mala")
        del_res = self.db.delete_own_patient_account(c1["id"], "abcd")
        self.assertTrue(del_res["ok"])
        self.assertFalse(self.db.patient_account_exists(patient_id=c1["id"], telefono="8299990000", email="nuevocorreo@test.com"))


if __name__ == "__main__":
    unittest.main()
