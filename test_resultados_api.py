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
        return SimpleNamespace(data=[{field: row.get(field) for field in self.fields} for row in rows])


class FakeSupabase:
    def __init__(self, rows):
        self.rows = rows
        self.queries = []

    def table(self, name):
        self.table_name = name
        query = FakeSupabaseQuery(self.rows)
        self.queries.append(query)
        return query


class ProResultsApiTests(unittest.TestCase):
    def test_requires_an_authenticated_client_session(self):
        supabase = FakeSupabase([])
        with patch.object(backend, 'SUPABASE_CLIENT', supabase):
            response = backend.app.test_client().get('/api/pro/resultados-periodos')

        self.assertEqual(response.status_code, 401)
        self.assertEqual(supabase.queries, [])

    def test_scopes_results_to_session_client_and_omits_client_id(self):
        rows = [
            {
                'id_registro': 'result-a', 'id_cliente': 'client-a', 'anio': 2025,
                'periodo': 1, 'ingresos': 1000, 'alquileres': 200,
                'iva_soportado': 80, 'iva_repercutido': 160,
            },
            {'id_registro': 'result-b', 'id_cliente': 'client-b', 'anio': 2025, 'periodo': 1, 'ingresos': 2000},
        ]
        supabase = FakeSupabase(rows)
        client = backend.app.test_client()
        with client.session_transaction() as session:
            session['cliente_id'] = 'client-a'
            session['cliente_username'] = 'CLIENTE-A'

        with patch.object(backend, 'SUPABASE_CLIENT', supabase):
            response = client.get('/api/pro/resultados-periodos?id_cliente=client-b')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get('Cache-Control'), 'private, no-store')
        self.assertEqual(supabase.table_name, 'resultados_periodos_pro')
        self.assertIn(('id_cliente', 'client-a'), supabase.queries[0].filters)
        records = response.get_json()['records']
        self.assertEqual([row['id_registro'] for row in records], ['result-a'])
        self.assertNotIn('id_cliente', records[0])
        self.assertEqual(records[0]['alquileres'], 200)
        self.assertEqual(records[0]['iva_soportado'], 80)
        self.assertEqual(records[0]['iva_repercutido'], 160)


if __name__ == '__main__':
    unittest.main()
