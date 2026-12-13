import importlib.util
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

from openpyxl import Workbook


ROOT = Path(__file__).resolve().parent
ADMIN_UI_PATH = ROOT / 'DATABASE-UI' / 'admin-UI.py'
SPEC = importlib.util.spec_from_file_location('admin_ui_results_test', ADMIN_UI_PATH)
ADMIN_UI = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ADMIN_UI)


class ResultPeriodExcelImportTests(unittest.TestCase):
    def test_result_client_label_uses_the_results_client_map(self):
        admin = SimpleNamespace(result_client_labels={'client-a': 'Cliente A · client-a'})

        label = ADMIN_UI.AdminApp.result_client_label(admin, 'client-a')

        self.assertEqual(label, 'Cliente A · client-a')

    def test_imports_result_period_and_normalizes_spanish_quarter(self):
        workbook = Workbook()
        sheet = workbook.active
        sheet.title = 'Resultados'
        sheet.append(ADMIN_UI.RESULT_EXCEL_HEADERS)
        sheet.append([
            'client-a', 2025, '1T', '12.500,50', 2500, 1000, 300, 150, 450, 200,
            900, 280, 1200, 110, 75, 60, 100, 2400, 2200,
        ])

        with tempfile.TemporaryDirectory() as temp_dir:
            path = Path(temp_dir) / 'resultados.xlsx'
            workbook.save(path)
            payloads = ADMIN_UI.result_period_excel_payloads(str(path))

        self.assertEqual(len(payloads), 1)
        self.assertEqual(payloads[0]['id_cliente'], 'client-a')
        self.assertEqual(payloads[0]['anio'], 2025)
        self.assertEqual(payloads[0]['periodo'], 1)
        self.assertEqual(payloads[0]['ingresos'], 12500.5)
        self.assertEqual(payloads[0]['seguros_sociales'], 280)
        self.assertEqual(payloads[0]['alquileres'], 1200)
        self.assertEqual(payloads[0]['reparacion_conservacion'], 75)
        self.assertEqual(payloads[0]['iva_soportado'], 2400)
        self.assertEqual(payloads[0]['iva_repercutido'], 2200)

    def test_rejects_repeated_client_year_and_period(self):
        workbook = Workbook()
        sheet = workbook.active
        sheet.append(ADMIN_UI.RESULT_EXCEL_HEADERS)
        sheet.append(['client-a', 2025, '1T'] + [0] * len(ADMIN_UI.RESULT_AMOUNT_FIELDS))
        sheet.append(['client-a', 2025, 1] + [10] * len(ADMIN_UI.RESULT_AMOUNT_FIELDS))

        with tempfile.TemporaryDirectory() as temp_dir:
            path = Path(temp_dir) / 'resultados-repetidos.xlsx'
            workbook.save(path)
            with self.assertRaisesRegex(ValueError, 'repetido'):
                ADMIN_UI.result_period_excel_payloads(str(path))


if __name__ == '__main__':
    unittest.main()
