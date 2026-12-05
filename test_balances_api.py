import unittest
from types import SimpleNamespace
from unittest.mock import patch

import app as backend


class FakeSupabaseQuery:
    def __init__(self, rows):
        self.rows = rows
        self.filters = []

    def select(self, fields):
        self.fields = [field.strip() for field in fields.split(',')]
        return self

    def eq(self, field, value):
        self.filters.append((field, value))
        return self

    def order(self, field, desc=False):
        return self

    def range(self, start, end):
        return self

    def execute(self):
        rows = [row for row in self.rows if all(row.get(field) == value for field, value in self.filters)]
        rows = [{field: row.get(field) for field in self.fields} for row in rows]
        return SimpleNamespace(data=rows)


class FakeSupabase:
    def __init__(self, rows):
        self.rows = rows
        self.queries = []
        self.table_names = []

    def table(self, name):
        self.table_name = name
        self.table_names.append(name)
        rows = self.rows.get(name, []) if isinstance(self.rows, dict) else self.rows
        query = FakeSupabaseQuery(rows)
        self.queries.append(query)
        return query


class ProBalancesApiTests(unittest.TestCase):
    def setUp(self):
        self.rows = [
            {'id_registro': 'record-a', 'id_cliente': 'client-a', 'anio': 2026, 'trimestre': 1},
            {'id_registro': 'record-b', 'id_cliente': 'client-b', 'anio': 2026, 'trimestre': 1},
        ]

    def test_requires_an_authenticated_client_session(self):
        fake_supabase = FakeSupabase(self.rows)
        with patch.object(backend, 'SUPABASE_CLIENT', fake_supabase):
            response = backend.app.test_client().get('/api/pro/balances')

        self.assertEqual(response.status_code, 401)
        self.assertEqual(fake_supabase.queries, [])

    def test_always_scopes_records_to_session_client(self):
        fake_supabase = FakeSupabase(self.rows)
        client = backend.app.test_client()
        with client.session_transaction() as session:
            session['cliente_id'] = 'client-a'
            session['cliente_username'] = 'CLIENTE-A'

        with patch.object(backend, 'SUPABASE_CLIENT', fake_supabase):
            response = client.get('/api/pro/balances?id_cliente=client-b')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get('Cache-Control'), 'private, no-store')
        self.assertEqual(fake_supabase.table_name, 'balances_pro')
        self.assertIn(('id_cliente', 'client-a'), fake_supabase.queries[0].filters)
        self.assertEqual([row['id_registro'] for row in response.get_json()['records']], ['record-a'])
        self.assertNotIn('id_cliente', response.get_json()['records'][0])

    def test_receipts_api_requires_session_and_scopes_both_tables(self):
        fake_supabase = FakeSupabase({
            'gestoria_movimientos': [
                {'id_movimiento': 'receipt-a', 'id_cliente': 'client-a', 'tipo': 'recibo', 'fecha': '2026-01-01'},
                {'id_movimiento': 'receipt-b', 'id_cliente': 'client-b', 'tipo': 'recibo', 'fecha': '2026-01-01'},
            ],
            'gestoria_pago_asignaciones': [
                {'id_asignacion': 'allocation-a', 'id_cliente': 'client-a', 'id_pago': 'payment-a', 'id_recibo': 'receipt-a', 'importe_asignado': 50},
                {'id_asignacion': 'allocation-b', 'id_cliente': 'client-b', 'id_pago': 'payment-b', 'id_recibo': 'receipt-b', 'importe_asignado': 75},
            ],
        })
        with patch.object(backend, 'SUPABASE_CLIENT', fake_supabase):
            unauthorized = backend.app.test_client().get('/api/pro/gestoria-receipts')
        self.assertEqual(unauthorized.status_code, 401)
        self.assertEqual(fake_supabase.queries, [])

        client = backend.app.test_client()
        with client.session_transaction() as session:
            session['cliente_id'] = 'client-a'
            session['cliente_username'] = 'CLIENTE-A'
        with patch.object(backend, 'SUPABASE_CLIENT', fake_supabase):
            response = client.get('/api/pro/gestoria-receipts?id_cliente=client-b')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get('Cache-Control'), 'private, no-store')
        self.assertEqual(fake_supabase.table_names, ['gestoria_movimientos', 'gestoria_pago_asignaciones'])
        self.assertTrue(all(('id_cliente', 'client-a') in query.filters for query in fake_supabase.queries))
        payload = response.get_json()
        self.assertEqual([row['id_movimiento'] for row in payload['movimientos']], ['receipt-a'])
        self.assertEqual([row['id_asignacion'] for row in payload['asignaciones']], ['allocation-a'])
        self.assertNotIn('id_cliente', payload['movimientos'][0])

    def test_receipts_api_requires_session_and_scopes_both_tables(self):
        fake_supabase = FakeSupabase({
            'gestoria_movimientos': [
                {'id_movimiento': 'receipt-a', 'id_cliente': 'client-a', 'tipo': 'recibo', 'fecha': '2026-01-01'},
                {'id_movimiento': 'receipt-b', 'id_cliente': 'client-b', 'tipo': 'recibo', 'fecha': '2026-01-01'},
            ],
            'gestoria_pago_asignaciones': [
                {'id_asignacion': 'allocation-a', 'id_cliente': 'client-a', 'id_pago': 'payment-a', 'id_recibo': 'receipt-a', 'importe_asignado': 50},
                {'id_asignacion': 'allocation-b', 'id_cliente': 'client-b', 'id_pago': 'payment-b', 'id_recibo': 'receipt-b', 'importe_asignado': 75},
            ],
        })
        anonymous = backend.app.test_client()
        with patch.object(backend, 'SUPABASE_CLIENT', fake_supabase):
            unauthorized = anonymous.get('/api/pro/gestoria-receipts')
        self.assertEqual(unauthorized.status_code, 401)
        self.assertEqual(fake_supabase.queries, [])

        client = backend.app.test_client()
        with client.session_transaction() as session:
            session['cliente_id'] = 'client-a'
            session['cliente_username'] = 'CLIENTE-A'
        with patch.object(backend, 'SUPABASE_CLIENT', fake_supabase):
            response = client.get('/api/pro/gestoria-receipts?id_cliente=client-b')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get('Cache-Control'), 'private, no-store')
        self.assertEqual(fake_supabase.table_names, ['gestoria_movimientos', 'gestoria_pago_asignaciones'])
        self.assertTrue(all(('id_cliente', 'client-a') in query.filters for query in fake_supabase.queries))
        payload = response.get_json()
        self.assertEqual([row['id_movimiento'] for row in payload['movimientos']], ['receipt-a'])
        self.assertEqual([row['id_asignacion'] for row in payload['asignaciones']], ['allocation-a'])
        self.assertNotIn('id_cliente', payload['movimientos'][0])


if __name__ == '__main__':
    unittest.main()
