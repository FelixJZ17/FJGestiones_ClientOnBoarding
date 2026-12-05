import importlib.util
import tempfile
import unittest
from pathlib import Path

from openpyxl import Workbook


ROOT = Path(__file__).resolve().parent
ADMIN_UI_PATH = ROOT / 'DATABASE-UI' / 'admin-UI.py'
SPEC = importlib.util.spec_from_file_location('admin_ui', ADMIN_UI_PATH)
ADMIN_UI = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ADMIN_UI)


class GestoriaExcelImportTests(unittest.TestCase):
    def test_imports_multiple_receipts_and_allocates_one_payment_to_both(self):
        workbook = Workbook()
        receipts = workbook.active
        receipts.title = 'Recibos'
        receipts.append(ADMIN_UI.GESTORIA_RECEIPT_EXCEL_HEADERS)
        receipts.append(['client-a', '2026-01-05', '2026-01-20', 'Asesoría enero', 'F-001', 500])
        receipts.append(['client-a', '2026-01-06', '2026-01-20', 'Asesoría febrero', 'F-002', 300])

        payments = workbook.create_sheet('Pagos')
        payments.append(ADMIN_UI.GESTORIA_PAYMENT_EXCEL_HEADERS)
        common = ['PAY-001', 'client-a', '2026-01-18', 'Transferencia de enero', 'TR-001', 700]
        payments.append(common + ['F-001', 500])
        payments.append(common + ['F-002', 200])

        with tempfile.TemporaryDirectory() as temp_dir:
            path = Path(temp_dir) / 'recibos-pagos.xlsx'
            workbook.save(path)
            receipts_data, payments_data = ADMIN_UI.gestoria_excel_payloads(str(path))

        self.assertEqual(len(receipts_data), 2)
        self.assertEqual(len(payments_data), 1)
        self.assertEqual(payments_data[0]['id_pago_excel'], 'PAY-001')
        self.assertEqual(payments_data[0]['importe'], 700)
        self.assertEqual(
            [(item['num_fra'], item['importe']) for item in payments_data[0]['asignaciones']],
            [('F-001', 500), ('F-002', 200)],
        )

    def test_rejects_inconsistent_repeated_payment_information(self):
        workbook = Workbook()
        receipts = workbook.active
        receipts.title = 'Recibos'
        receipts.append(ADMIN_UI.GESTORIA_RECEIPT_EXCEL_HEADERS)
        receipts.append(['client-a', '2026-01-05', '2026-01-20', 'Asesoría enero', 'F-001', 500])

        payments = workbook.create_sheet('Pagos')
        payments.append(ADMIN_UI.GESTORIA_PAYMENT_EXCEL_HEADERS)
        payments.append(['PAY-001', 'client-a', '2026-01-18', 'Transferencia de enero', 'TR-001', 500, 'F-001', 250])
        payments.append(['PAY-001', 'client-a', '2026-01-18', 'Transferencia de enero', 'TR-001', 450, 'F-001', 200])

        with tempfile.TemporaryDirectory() as temp_dir:
            path = Path(temp_dir) / 'recibos-pagos-invalid.xlsx'
            workbook.save(path)
            with self.assertRaisesRegex(ValueError, 'mismos datos del pago'):
                ADMIN_UI.gestoria_excel_payloads(str(path))


if __name__ == '__main__':
    unittest.main()
