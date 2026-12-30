import io
import os
import shutil
import sys
import tempfile
import unittest
import zipfile

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from database import DatabaseManager


class TestBackupAndRestore(unittest.TestCase):
    def setUp(self):
        self.tmp_src = tempfile.mkdtemp(prefix="davalsi_bk_src_")
        self.tmp_dst = tempfile.mkdtemp(prefix="davalsi_bk_dst_")
        self.db_src = DatabaseManager(os.path.join(self.tmp_src, "data", "farmacia_davalsi.db"))
        self.db_dst = DatabaseManager(os.path.join(self.tmp_dst, "data", "farmacia_davalsi.db"))

    def tearDown(self):
        for d in (self.tmp_src, self.tmp_dst):
            shutil.rmtree(d, ignore_errors=True)

    def test_full_backup_and_restore_into_blank_instance(self):
        # 1. Crear farmacia, producto y paciente App en origen
        ph = self.db_src.create_pharmacy({
            "nombre": "Farmacia Davalsi Central",
            "codigo": "DAVALSI-CENTRAL",
            "ciudad_sector": "Santo Domingo",
            "telefono_whatsapp": "8095551122",
            "direccion": "Av. Principal #10",
            "usuario_admin": "admin",
            "clave_acceso": "miClave2026",
        })
        fid = int(ph["id"])

        prod = self.db_src.create_or_update_product({
            "farmacia_id": fid,
            "codigo_barras": "7501234567890",
            "nombre_comercial": "Acetaminofen 500mg",
            "principio_activo": "Acetaminofen",
            "concentracion": "500mg",
            "categoria": "Analgésicos",
            "precio_base": 10.0,
            "stock_total_unidades": 120,
            "unidades_por_blister": 10,
            "blisters_por_caja": 3,
        })
        self.assertGreater(int(prod["id"]), 0)

        self.db_src.register_patient({
            "nombre_completo": "Ana Perez",
            "telefono": "8095559988",
            "email": "ana@ejemplo.com",
            "cedula": "00112345678",
            "clave_acceso": "secreto99",
        })

        # 2. Generar respaldo privado por farmacia (.zip v3)
        zip_bytes, filename, stats = self.db_src.create_backup_zip(fid)
        self.assertTrue(filename.endswith(".zip"))
        self.assertEqual(stats["farmacias"], 1)
        self.assertEqual(stats["productos"], 1)
        self.assertEqual(stats["pacientes_app"], 1)

        with zipfile.ZipFile(io.BytesIO(zip_bytes), "r") as zf:
            names = zf.namelist()
            self.assertNotIn("base_datos/farmasys_master.db", names)
            self.assertIn("farmacia_meta.json", names)
            self.assertIn("pacientes_app.json", names)
            self.assertIn("manifest_backup.json", names)
            self.assertIn("inventario.csv", names)
            tenant_dbs = [n for n in names if n.startswith("base_datos/tenants/") and n.endswith(".db")]
            self.assertEqual(len(tenant_dbs), 1)

        # 3. Verificar que el destino (Render recién desplegado) está en blanco
        self.assertEqual(self.db_dst.list_public_pharmacies(), [])

        # 4. Restaurar en 1 clic sobre el destino en blanco
        res = self.db_dst.restore_backup_zip(zip_bytes)
        self.assertTrue(res["ok"])
        self.assertEqual(res["farmacias_restauradas"], 1)
        self.assertEqual(res["total_productos"], 1)
        self.assertEqual(res["total_pacientes_app"], 1)

        # 5. Confirmar que farmacia, inventario, login admin y login paciente App funcionan igual
        ph_list = self.db_dst.list_public_pharmacies()
        self.assertEqual(len(ph_list), 1)
        self.assertEqual(ph_list[0]["codigo"], "DAVALSI-CENTRAL")

        auth_ph = self.db_dst.authenticate_pharmacy(farmacia_id=fid, clave_acceso="miClave2026", username="admin")
        self.assertEqual(auth_ph["nombre"], "Farmacia Davalsi Central")

        prods_dst = self.db_dst.list_products(farmacia_id=fid)
        self.assertEqual(len(prods_dst), 1)
        self.assertEqual(prods_dst[0]["nombre_comercial"], "Acetaminofen 500mg")

        auth_pac = self.db_dst.authenticate_patient("ana@ejemplo.com", "secreto99")
        self.assertEqual(auth_pac["nombre_completo"], "Ana Perez")

    def test_reject_invalid_and_unsafe_zips(self):
        with self.assertRaises(ValueError):
            self.db_dst.restore_backup_zip(b"not a zip at all" * 10)

        # Zip Slip path traversal
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            zf.writestr("base_datos/../../evil.db", b"SQLite format 3\x00" + b"0" * 200)
        with self.assertRaises(ValueError):
            self.db_dst.restore_backup_zip(buf.getvalue())

        # Corrupted SQLite inside valid path
        buf2 = io.BytesIO()
        with zipfile.ZipFile(buf2, "w") as zf:
            zf.writestr("base_datos/tenants/farmacia_1_fake.db", b"FAKE_CORRUPTED_DB" * 20)
        with self.assertRaises(ValueError):
            self.db_dst.restore_backup_zip(buf2.getvalue())

    def test_multi_pharmacy_restore_never_deletes_other_pharmacies(self):
        # Crear 4 farmacias independientes en el mismo servidor
        pharms = {}
        for idx in range(1, 5):
            ph = self.db_src.create_pharmacy({
                "nombre": f"Farmacia Aislada {idx}",
                "codigo": f"AISLADA-{idx}",
                "ciudad_sector": f"Sector {idx}",
                "usuario_admin": f"admin{idx}",
                "clave_acceso": f"clave{idx}999",
                "clonar_catalogo_base": False,
            })
            fid = int(ph["id"])
            pharms[idx] = fid
            self.db_src.create_or_update_product({
                "farmacia_id": fid,
                "codigo_barras": f"77000000000{idx}1",
                "nombre_comercial": f"Prod Inicial F{idx}",
                "principio_activo": f"Activo F{idx}",
                "concentracion": "500mg",
                "categoria": "MEDICAMENTO",
                "precio_base": 50.0,
                "stock_total_unidades": 30,
            })

        # Respaldo privado de Farmacia 2 (contiene SOLO su propio tenant .db)
        z2, _, _ = self.db_src.create_backup_zip(pharms[2])
        z1, _, _ = self.db_src.create_backup_zip(pharms[1])

        # Agregar cambios nuevos en F1, F3, F4 y modificar F2
        for idx in (1, 3, 4):
            self.db_src.create_or_update_product({
                "farmacia_id": pharms[idx],
                "codigo_barras": f"88000000000{idx}9",
                "nombre_comercial": f"Prod Nuevo F{idx}",
                "principio_activo": f"Nuevo F{idx}",
                "concentracion": "100mg",
                "categoria": "MEDICAMENTO",
                "precio_base": 99.0,
                "stock_total_unidades": 10,
            })
        self.db_src.create_or_update_product({
            "farmacia_id": pharms[2],
            "codigo_barras": "9999999999999",
            "nombre_comercial": "Temporal F2",
            "principio_activo": "Temp",
            "concentracion": "10mg",
            "categoria": "MEDICAMENTO",
            "precio_base": 15.0,
            "stock_total_unidades": 5,
        })

        # Restaurar respaldo de F2 -> solo cambia F2; F1, F3 y F4 siguen intactas con sus productos nuevos
        res = self.db_src.restore_backup_zip(z2, target_farmacia_id=pharms[2])
        self.assertTrue(res["ok"])
        self.assertEqual(res["farmacias_restauradas"], 1)
        self.assertEqual(res["otras_farmacias_intactas"], 3)
        self.assertEqual(len(self.db_src.list_public_pharmacies()), 4)

        codes_f2 = {p["codigo_barras"] for p in self.db_src.list_products(farmacia_id=pharms[2])}
        self.assertEqual(codes_f2, {"7700000000021"})
        for idx in (1, 3, 4):
            codes = {p["codigo_barras"] for p in self.db_src.list_products(farmacia_id=pharms[idx])}
            self.assertEqual(codes, {f"77000000000{idx}1", f"88000000000{idx}9"})

        # Bloquear intento de subir respaldo de F1 estando dentro de F2
        with self.assertRaises(ValueError):
            self.db_src.restore_backup_zip(z1, target_farmacia_id=pharms[2])


if __name__ == "__main__":
    unittest.main()
