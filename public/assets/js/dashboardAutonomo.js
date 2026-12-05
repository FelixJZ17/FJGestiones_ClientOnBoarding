(function () {
    'use strict';

    var MAX_FILE_BYTES = 5 * 1024 * 1024;
    var MAX_MOVEMENTS = 5000;
    var PAGE_SIZE = 50;
    var PENDING_PAGE_SIZE = 50;
    var REQUIRED_HEADERS = [
        'Fecha', 'Tipo', 'Categoría', 'Concepto', 'Cliente/Proveedor', 'Referencia',
        'Base (€)', 'IVA (€)', 'Retención IRPF (€)', 'Total (€)', 'Deducible (%)'
    ];
    var PENDING_HEADERS = [
        'Fecha', 'Proveedor', 'Concepto', 'Documento pendiente', 'Importe estimado (€)', 'Referencia', 'Observaciones'
    ];
    var movements = [];
    var pendingItems = [];
    var visibleMovements = [];
    var page = 0;
    var pendingPage = 0;
    var monthlyChart = null;
    var categoryChart = null;
    var clientChart = null;
    var supplierChart = null;

    var fileInput = document.getElementById('excel-file');
    var uploadButton = document.getElementById('upload-button');
    var demoButton = document.getElementById('demo-button');
    var clearButton = document.getElementById('clear-button');
    var fileStatus = document.getElementById('file-status');
    var tabMovements = document.getElementById('tab-movements');
    var tabPending = document.getElementById('tab-pending');
    var panelMovements = document.getElementById('panel-movements');
    var panelPending = document.getElementById('panel-pending');
    var filterFrom = document.getElementById('filter-from');
    var filterTo = document.getElementById('filter-to');
    var filterYear = document.getElementById('filter-year');
    var filterPeriod = document.getElementById('filter-period');
    var filterType = document.getElementById('filter-type');
    var filterCategory = document.getElementById('filter-category');
    var filterSearch = document.getElementById('filter-search');
    var movementsBody = document.getElementById('movements-body');
    var pendingProviderFilter = document.getElementById('pending-provider-filter');
    var pendingSearch = document.getElementById('pending-search');
    var pendingSuppliersBody = document.getElementById('pending-suppliers-body');
    var pendingDetailBody = document.getElementById('pending-detail-body');

    function normalize(value) {
        return String(value == null ? '' : value)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ' ');
    }

    function setStatus(message, kind) {
        fileStatus.textContent = message;
        fileStatus.className = 'rounded-xl border p-3 text-sm';
        if (kind === 'error') {
            fileStatus.classList.add('border-rose-200', 'bg-rose-50', 'text-rose-800');
        } else if (kind === 'success') {
            fileStatus.classList.add('border-emerald-200', 'bg-emerald-50', 'text-emerald-800');
        } else {
            fileStatus.classList.add('border-blue-200', 'bg-blue-50', 'text-blue-800');
        }
    }

    function parseDate(value, rowNumber) {
        var date;
        if (value instanceof Date && !isNaN(value.getTime())) {
            date = [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
        } else if (typeof value === 'number' && window.XLSX && window.XLSX.SSF && window.XLSX.SSF.parse_date_code) {
            var parts = window.XLSX.SSF.parse_date_code(value);
            if (parts) date = [parts.y, String(parts.m).padStart(2, '0'), String(parts.d).padStart(2, '0')].join('-');
        } else {
            var raw = String(value == null ? '' : value).trim();
            var iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            var spanish = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (iso) date = raw;
            else if (spanish) date = [spanish[3], spanish[2].padStart(2, '0'), spanish[1].padStart(2, '0')].join('-');
        }

        if (!date) throw new Error('La fecha de la fila ' + rowNumber + ' no es válida. Usa una fecha de Excel o AAAA-MM-DD.');
        var test = new Date(date + 'T00:00:00Z');
        if (isNaN(test.getTime()) || test.toISOString().slice(0, 10) !== date) {
            throw new Error('La fecha de la fila ' + rowNumber + ' no existe en el calendario.');
        }
        return date;
    }

    function parseAmount(value, label, rowNumber, allowBlank) {
        if (value === '' || value == null) {
            if (allowBlank) return null;
            throw new Error('Falta el importe «' + label + '» en la fila ' + rowNumber + '.');
        }
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
            throw new Error('«' + label + '» debe ser un número igual o mayor que cero en la fila ' + rowNumber + '.');
        }
        return value;
    }

    function parseText(value, label, rowNumber, required, maxLength) {
        var text = String(value == null ? '' : value).trim();
        if (required && !text) throw new Error('Falta «' + label + '» en la fila ' + rowNumber + '.');
        if (text.length > maxLength) throw new Error('«' + label + '» supera el límite de ' + maxLength + ' caracteres en la fila ' + rowNumber + '.');
        return text;
    }

    function parseRow(row, columns, rowNumber) {
        var rawType = normalize(row[columns.tipo]);
        var type = rawType === 'ingreso' ? 'Ingreso' : (rawType === 'gasto' ? 'Gasto' : '');
        if (!type) throw new Error('El tipo de la fila ' + rowNumber + ' debe ser Ingreso o Gasto.');

        var base = parseAmount(row[columns.base], 'Base (€)', rowNumber, false);
        var vat = parseAmount(row[columns.iva], 'IVA (€)', rowNumber, true);
        var withholding = parseAmount(row[columns.retencion], 'Retención IRPF (€)', rowNumber, true);
        var total = parseAmount(row[columns.total], 'Total (€)', rowNumber, true);
        var deductible = parseAmount(row[columns.deducible], 'Deducible (%)', rowNumber, type === 'Ingreso');
        if (vat == null) vat = 0;
        if (withholding == null) withholding = 0;
        if (total == null) total = Math.max(0, base + vat - withholding);
        if (deductible == null) deductible = 0;
        if (deductible > 100) throw new Error('«Deducible (%)» no puede superar 100 en la fila ' + rowNumber + '.');

        return {
            date: parseDate(row[columns.fecha], rowNumber),
            type: type,
            category: parseText(row[columns.categoria], 'Categoría', rowNumber, true, 80),
            concept: parseText(row[columns.concepto], 'Concepto', rowNumber, true, 200),
            counterparty: parseText(row[columns.contraparte], 'Cliente/Proveedor', rowNumber, false, 150),
            reference: parseText(row[columns.referencia], 'Referencia', rowNumber, false, 100),
            base: base,
            vat: vat,
            withholding: withholding,
            total: total,
            deductible: deductible
        };
    }

    function getSheetRows(worksheet, sheetName) {
        if (!worksheet || !worksheet['!ref']) throw new Error('La hoja «' + sheetName + '» no tiene encabezados.');
        var range = window.XLSX.utils.decode_range(worksheet['!ref']);
        if (range.e.r > MAX_MOVEMENTS) throw new Error('La hoja «' + sheetName + '» supera el límite de 5.000 filas.');
        if (range.e.c > 40) throw new Error('La hoja «' + sheetName + '» contiene demasiadas columnas.');
        var rows = window.XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: '' });
        if (!rows.length) throw new Error('La hoja «' + sheetName + '» está vacía.');
        return rows;
    }

    function mapHeaders(headerRow, requiredHeaders, sheetName) {
        var indexes = Object.create(null);
        headerRow.forEach(function (header, index) {
            var key = normalize(header);
            if (!key) return;
            if (Object.prototype.hasOwnProperty.call(indexes, key)) throw new Error('Hay encabezados repetidos en la hoja «' + sheetName + '».');
            indexes[key] = index;
        });
        var missing = requiredHeaders.filter(function (header) {
            return !Object.prototype.hasOwnProperty.call(indexes, normalize(header));
        });
        if (missing.length) throw new Error('En la hoja «' + sheetName + '» faltan estas columnas: ' + missing.join(', ') + '.');
        return indexes;
    }

    function parseMovementsSheet(worksheet) {
        if (!worksheet) return [];
        var rows = getSheetRows(worksheet, 'Movimientos');
        var indexes = mapHeaders(rows[0], REQUIRED_HEADERS, 'Movimientos');
        var columns = {
            fecha: indexes[normalize('Fecha')],
            tipo: indexes[normalize('Tipo')],
            categoria: indexes[normalize('Categoría')],
            concepto: indexes[normalize('Concepto')],
            contraparte: indexes[normalize('Cliente/Proveedor')],
            referencia: indexes[normalize('Referencia')],
            base: indexes[normalize('Base (€)')],
            iva: indexes[normalize('IVA (€)')],
            retencion: indexes[normalize('Retención IRPF (€)')],
            total: indexes[normalize('Total (€)')],
            deducible: indexes[normalize('Deducible (%)')]
        };
        var parsed = [];
        rows.slice(1).forEach(function (row, index) {
            if (!row || row.every(function (cell) { return cell === '' || cell == null; })) return;
            parsed.push(parseRow(row, columns, index + 2));
            if (parsed.length > MAX_MOVEMENTS) throw new Error('La hoja «Movimientos» supera el límite de 5.000 movimientos.');
        });
        return parsed;
    }

    function parsePendingSheet(worksheet) {
        if (!worksheet) return [];
        var rows = getSheetRows(worksheet, 'Pendientes');
        var indexes = mapHeaders(rows[0], PENDING_HEADERS, 'Pendientes');
        var parsed = [];
        rows.slice(1).forEach(function (row, index) {
            if (!row || row.every(function (cell) { return cell === '' || cell == null; })) return;
            var rowNumber = index + 2;
            var rawDate = row[indexes[normalize('Fecha')]];
            var amount = parseAmount(row[indexes[normalize('Importe estimado (€)')]], 'Importe estimado (€)', rowNumber, true);
            parsed.push({
                date: rawDate === '' || rawDate == null ? '' : parseDate(rawDate, rowNumber),
                supplier: parseText(row[indexes[normalize('Proveedor')]], 'Proveedor', rowNumber, true, 150),
                concept: parseText(row[indexes[normalize('Concepto')]], 'Concepto', rowNumber, true, 200),
                document: parseText(row[indexes[normalize('Documento pendiente')]], 'Documento pendiente', rowNumber, true, 120),
                amount: amount,
                reference: parseText(row[indexes[normalize('Referencia')]], 'Referencia', rowNumber, false, 100),
                notes: parseText(row[indexes[normalize('Observaciones')]], 'Observaciones', rowNumber, false, 500)
            });
            if (parsed.length > MAX_MOVEMENTS) throw new Error('La hoja «Pendientes» supera el límite de 5.000 filas.');
        });
        return parsed;
    }

    function readWorkbook(file) {
        if (!window.XLSX) throw new Error('No se pudo cargar el lector de Excel. Comprueba tu conexión e inténtalo de nuevo.');
        if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('Selecciona un fichero .xlsx.');
        if (file.size > MAX_FILE_BYTES) throw new Error('El fichero supera el límite de 5 MB.');
        if (file.size === 0) throw new Error('El fichero está vacío.');

        return file.arrayBuffer().then(function (buffer) {
            var workbook = window.XLSX.read(buffer, { type: 'array', cellDates: true });
            var movementSheet = workbook.Sheets.Movimientos;
            var pendingSheet = workbook.Sheets.Pendientes;
            if (!movementSheet && !pendingSheet) throw new Error('El libro debe incluir una hoja Movimientos o Pendientes.');
            return {
                movements: parseMovementsSheet(movementSheet),
                pending: parsePendingSheet(pendingSheet)
            };
        });
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(value) || 0);
    }

    function formatDate(value) {
        var parts = value.split('-');
        return parts.length === 3 ? parts[2] + '/' + parts[1] + '/' + parts[0] : value;
    }

    function filteredMovements() {
        var from = filterFrom.value;
        var to = filterTo.value;
        var year = filterYear.value;
        var period = filterPeriod.value;
        var type = filterType.value;
        var category = filterCategory.value;
        var search = normalize(filterSearch.value);
        return movements.filter(function (movement) {
            if (from && movement.date < from) return false;
            if (to && movement.date > to) return false;
            if (year && movement.date.slice(0, 4) !== year) return false;
            if (period) {
                var month = Number(movement.date.slice(5, 7));
                if (period.charAt(0) === 'Q' && Math.ceil(month / 3) !== Number(period.slice(1))) return false;
                if (period.charAt(0) !== 'Q' && movement.date.slice(5, 7) !== period) return false;
            }
            if (type && movement.type !== type) return false;
            if (category && movement.category !== category) return false;
            if (search && normalize([movement.concept, movement.category, movement.counterparty, movement.reference].join(' ')).indexOf(search) === -1) return false;
            return true;
        }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    }

    function updateYearOptions() {
        var selected = filterYear.value;
        var years = Array.from(new Set(movements.map(function (movement) { return movement.date.slice(0, 4); })));
        years.push(String(new Date().getFullYear()));
        years = Array.from(new Set(years)).sort(function (a, b) { return Number(b) - Number(a); });
        filterYear.replaceChildren(new Option('Todos', ''));
        years.forEach(function (year) { filterYear.add(new Option(year, year)); });
        if (years.indexOf(selected) !== -1) filterYear.value = selected;
    }

    function updateCategoryOptions() {
        var selected = filterCategory.value;
        var categories = Array.from(new Set(movements.map(function (movement) { return movement.category; })))
            .sort(function (a, b) { return a.localeCompare(b, 'es'); });
        filterCategory.replaceChildren(new Option('Todas', ''));
        categories.forEach(function (category) { filterCategory.add(new Option(category, category)); });
        if (categories.indexOf(selected) !== -1) filterCategory.value = selected;
    }

    function updatePendingSupplierOptions() {
        var selected = pendingProviderFilter.value;
        var suppliers = Array.from(new Set(pendingItems.map(function (item) { return item.supplier; })))
            .sort(function (a, b) { return a.localeCompare(b, 'es'); });
        pendingProviderFilter.replaceChildren(new Option('Todos los proveedores', ''));
        suppliers.forEach(function (supplier) { pendingProviderFilter.add(new Option(supplier, supplier)); });
        if (suppliers.indexOf(selected) !== -1) pendingProviderFilter.value = selected;
    }

    function filteredPendingItems() {
        var supplier = pendingProviderFilter.value;
        var search = normalize(pendingSearch.value);
        return pendingItems.filter(function (item) {
            if (supplier && item.supplier !== supplier) return false;
            if (search && normalize([item.supplier, item.concept, item.document, item.reference, item.notes].join(' ')).indexOf(search) === -1) return false;
            return true;
        }).sort(function (a, b) {
            if (!a.date) return b.date ? 1 : a.supplier.localeCompare(b.supplier, 'es');
            if (!b.date) return -1;
            return b.date.localeCompare(a.date);
        });
    }

    function updatePendingPanel() {
        var data = filteredPendingItems();
        var knownTotal = data.reduce(function (sum, item) { return sum + (item.amount == null ? 0 : item.amount); }, 0);
        document.getElementById('pending-count-total').textContent = String(data.length);
        document.getElementById('pending-amount-total').textContent = formatCurrency(knownTotal);
        document.getElementById('pending-detail-count').textContent = data.length + (data.length === 1 ? ' documento pendiente' : ' documentos pendientes');
        document.getElementById('pending-tab-count').textContent = String(pendingItems.length);

        var supplierTotals = Object.create(null);
        data.forEach(function (item) {
            if (!supplierTotals[item.supplier]) supplierTotals[item.supplier] = { count: 0, amount: 0 };
            supplierTotals[item.supplier].count += 1;
            if (item.amount != null) supplierTotals[item.supplier].amount += item.amount;
        });
        var supplierRows = Object.keys(supplierTotals).sort(function (a, b) { return a.localeCompare(b, 'es'); });
        pendingSuppliersBody.replaceChildren();
        if (!supplierRows.length) {
            var supplierEmpty = document.createElement('tr');
            var supplierEmptyCell = document.createElement('td');
            supplierEmptyCell.colSpan = 3;
            supplierEmptyCell.className = 'px-4 py-8 text-center text-slate-400';
            supplierEmptyCell.textContent = 'No hay documentos pendientes para este filtro.';
            supplierEmpty.appendChild(supplierEmptyCell);
            pendingSuppliersBody.appendChild(supplierEmpty);
        } else {
            supplierRows.forEach(function (supplier) {
                var row = document.createElement('tr');
                [supplier, String(supplierTotals[supplier].count), formatCurrency(supplierTotals[supplier].amount)].forEach(function (value, index) {
                    var cell = document.createElement('td');
                    cell.className = 'px-4 py-3 text-slate-700';
                    cell.textContent = value;
                    if (index > 0) cell.classList.add('text-right', 'font-mono');
                    row.appendChild(cell);
                });
                pendingSuppliersBody.appendChild(row);
            });
        }

        var pageCount = Math.ceil(data.length / PENDING_PAGE_SIZE);
        if (pageCount > 0) pendingPage = Math.min(pendingPage, pageCount - 1);
        else pendingPage = 0;
        var pageData = data.slice(pendingPage * PENDING_PAGE_SIZE, (pendingPage + 1) * PENDING_PAGE_SIZE);
        pendingDetailBody.replaceChildren();
        if (!pageData.length) {
            var detailEmpty = document.createElement('tr');
            var detailEmptyCell = document.createElement('td');
            detailEmptyCell.colSpan = 7;
            detailEmptyCell.className = 'px-3 py-8 text-center text-slate-400';
            detailEmptyCell.textContent = 'No hay documentos pendientes para este filtro.';
            detailEmpty.appendChild(detailEmptyCell);
            pendingDetailBody.appendChild(detailEmpty);
        } else {
            pageData.forEach(function (item) {
                var row = document.createElement('tr');
                [item.date ? formatDate(item.date) : '—', item.supplier, item.concept, item.document,
                    item.amount == null ? 'Sin estimar' : formatCurrency(item.amount), item.reference || '—', item.notes || '—']
                    .forEach(function (value, index) {
                        var cell = document.createElement('td');
                        cell.className = 'px-3 py-3 text-slate-700';
                        cell.textContent = value;
                        if (index === 4) cell.classList.add('text-right', 'font-mono');
                        row.appendChild(cell);
                    });
                pendingDetailBody.appendChild(row);
            });
        }
        document.getElementById('pending-page-caption').textContent = data.length ? (pendingPage + 1) + ' / ' + pageCount : '0 / 0';
        document.getElementById('pending-previous-page').disabled = pendingPage <= 0;
        document.getElementById('pending-next-page').disabled = pageCount === 0 || pendingPage >= pageCount - 1;
    }

    function switchTab(showPending) {
        panelMovements.hidden = showPending;
        panelMovements.classList.toggle('hidden', showPending);
        panelPending.hidden = !showPending;
        panelPending.classList.toggle('hidden', !showPending);
        tabMovements.setAttribute('aria-selected', String(!showPending));
        tabPending.setAttribute('aria-selected', String(showPending));
        tabMovements.className = showPending
            ? 'inline-flex items-center gap-2 border-b-2 border-transparent px-4 py-3 text-sm font-bold text-slate-500 hover:text-navy-900'
            : 'inline-flex items-center gap-2 border-b-2 border-teal-600 px-4 py-3 text-sm font-bold text-teal-800';
        tabPending.className = showPending
            ? 'inline-flex items-center gap-2 border-b-2 border-teal-600 px-4 py-3 text-sm font-bold text-teal-800'
            : 'inline-flex items-center gap-2 border-b-2 border-transparent px-4 py-3 text-sm font-bold text-slate-500 hover:text-navy-900';
        if (showPending) updatePendingPanel();
    }

    function setKpi(id, value) {
        document.getElementById(id).textContent = formatCurrency(value);
    }

    function updateKpis(data) {
        var income = 0;
        var deductibleExpenses = 0;
        var vatIncome = 0;
        var vatExpenses = 0;
        var supportedWithholding = 0;

        data.forEach(function (movement) {
            if (movement.type === 'Ingreso') {
                income += movement.base;
                vatIncome += movement.vat;
                supportedWithholding += movement.withholding;
            } else {
                deductibleExpenses += movement.base * movement.deductible / 100;
                vatExpenses += movement.vat;
            }
        });

        setKpi('kpi-income', income);
        setKpi('kpi-deductible', deductibleExpenses);
        setKpi('kpi-result', income - deductibleExpenses);
        setKpi('kpi-vat', vatIncome - vatExpenses);
        setKpi('kpi-withholding', supportedWithholding);
    }

    function renderTable(data) {
        var pageCount = Math.ceil(data.length / PAGE_SIZE);
        if (pageCount > 0) page = Math.min(page, pageCount - 1);
        else page = 0;

        var start = page * PAGE_SIZE;
        var pageData = data.slice(start, start + PAGE_SIZE);
        movementsBody.replaceChildren();
        if (!pageData.length) {
            var emptyRow = document.createElement('tr');
            var emptyCell = document.createElement('td');
            emptyCell.colSpan = 10;
            emptyCell.className = 'px-3 py-10 text-center text-slate-400';
            emptyCell.textContent = movements.length ? 'No hay movimientos que coincidan con los filtros.' : 'Importa un Excel o carga los datos de ejemplo para empezar.';
            emptyRow.appendChild(emptyCell);
            movementsBody.appendChild(emptyRow);
        } else {
            pageData.forEach(function (movement) {
                var row = document.createElement('tr');
                row.className = 'hover:bg-slate-50';
                var values = [
                    formatDate(movement.date),
                    movement.type,
                    movement.category + ' · ' + movement.concept,
                    movement.counterparty || '—',
                    movement.reference || '—',
                    formatCurrency(movement.base),
                    formatCurrency(movement.vat),
                    formatCurrency(movement.withholding),
                    formatCurrency(movement.total),
                    movement.type === 'Gasto' ? movement.deductible + '%' : '—'
                ];
                values.forEach(function (value, index) {
                    var cell = document.createElement('td');
                    cell.className = 'px-3 py-3 text-slate-700';
                    cell.textContent = value;
                    if (index >= 5) cell.classList.add('text-right', 'font-mono');
                    if (index === 1) {
                        cell.classList.add('font-semibold');
                        cell.classList.add(movement.type === 'Ingreso' ? 'text-emerald-700' : 'text-rose-700');
                    }
                    row.appendChild(cell);
                });
                movementsBody.appendChild(row);
            });
        }

        document.getElementById('table-caption').textContent = data.length + (data.length === 1 ? ' movimiento' : ' movimientos');
        document.getElementById('page-caption').textContent = data.length ? (page + 1) + ' / ' + pageCount : '0 / 0';
        document.getElementById('previous-page').disabled = page <= 0;
        document.getElementById('next-page').disabled = pageCount === 0 || page >= pageCount - 1;
    }

    function updateCharts(data) {
        if (!monthlyChart || !categoryChart || !clientChart || !supplierChart) return;
        var monthTotals = {};
        var expenseCategories = {};
        var clientTotals = {};
        var supplierTotals = {};
        data.forEach(function (movement) {
            var month = movement.date.slice(0, 7);
            if (!monthTotals[month]) monthTotals[month] = { income: 0, expense: 0 };
            if (movement.type === 'Ingreso') {
                monthTotals[month].income += movement.total;
                var client = movement.counterparty || 'Sin indicar';
                clientTotals[client] = (clientTotals[client] || 0) + movement.total;
            }
            else {
                monthTotals[month].expense += movement.total;
                expenseCategories[movement.category] = (expenseCategories[movement.category] || 0) + movement.base;
                var supplier = movement.counterparty || 'Sin indicar';
                supplierTotals[supplier] = (supplierTotals[supplier] || 0) + movement.total;
            }
        });

        var months = Object.keys(monthTotals).sort();
        monthlyChart.data.labels = months.map(function (month) {
            var parts = month.split('-');
            var date = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
            return date.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
        });
        monthlyChart.data.datasets[0].data = months.map(function (month) { return monthTotals[month].income; });
        monthlyChart.data.datasets[1].data = months.map(function (month) { return monthTotals[month].expense; });
        monthlyChart.update();

        var categories = Object.keys(expenseCategories).sort(function (a, b) { return expenseCategories[b] - expenseCategories[a]; });
        var topCategories = categories.slice(0, 7);
        var categoryValues = topCategories.map(function (category) { return expenseCategories[category]; });
        if (categories.length > 7) {
            topCategories.push('Otras categorías');
            categoryValues.push(categories.slice(7).reduce(function (sum, category) { return sum + expenseCategories[category]; }, 0));
        }
        categoryChart.data.labels = topCategories;
        categoryChart.data.datasets[0].data = categoryValues;
        categoryChart.update();

        function updateRanking(chart, totals, color) {
            var names = Object.keys(totals).sort(function (a, b) { return totals[b] - totals[a]; });
            var topNames = names.slice(0, 10);
            var values = topNames.map(function (name) { return totals[name]; });
            if (names.length > 10) {
                topNames.push('Otros');
                values.push(names.slice(10).reduce(function (sum, name) { return sum + totals[name]; }, 0));
            }
            chart.data.labels = topNames;
            chart.data.datasets[0].data = values;
            chart.data.datasets[0].backgroundColor = color;
            chart.update();
        }

        updateRanking(clientChart, clientTotals, '#0f9f6e');
        updateRanking(supplierChart, supplierTotals, '#e11d48');
    }

    function updateDashboard() {
        visibleMovements = filteredMovements();
        document.getElementById('movement-tab-count').textContent = String(movements.length);
        updateKpis(visibleMovements);
        renderTable(visibleMovements);
        updateCharts(visibleMovements);
        var activePeriod = [];
        if (filterYear.value) activePeriod.push(filterYear.value);
        if (filterPeriod.value) {
            var periodLabels = { Q1: '1.er trimestre', Q2: '2.º trimestre', Q3: '3.er trimestre', Q4: '4.º trimestre' };
            var monthLabels = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            activePeriod.push(periodLabels[filterPeriod.value] || monthLabels[Number(filterPeriod.value)]);
        }
        var periodCaption = activePeriod.length ? ' · Periodo: ' + activePeriod.join(' · ') : '';
        document.getElementById('dataset-caption').textContent = movements.length
            ? movements.length + (movements.length === 1 ? ' movimiento importado' : ' movimientos importados') + ' · ' + visibleMovements.length + ' en este filtro' + periodCaption
            : 'Aún no has importado movimientos.';
    }

    function makeDemoData() {
        var year = new Date().getFullYear();
        return [
            { date: year + '-01-10', type: 'Ingreso', category: 'Servicios', concept: 'Asesoría mensual', counterparty: 'Cliente Alfa', reference: 'F-001', base: 1200, vat: 252, withholding: 180, total: 1272, deductible: 0 },
            { date: year + '-01-15', type: 'Gasto', category: 'Alquiler', concept: 'Alquiler de oficina', counterparty: 'Inmuebles Norte', reference: 'G-001', base: 650, vat: 136.5, withholding: 97.5, total: 689, deductible: 100 },
            { date: year + '-01-22', type: 'Gasto', category: 'Suministros', concept: 'Electricidad e internet', counterparty: 'Energía Luz', reference: 'G-002', base: 115, vat: 24.15, withholding: 0, total: 139.15, deductible: 100 },
            { date: year + '-02-05', type: 'Ingreso', category: 'Servicios', concept: 'Proyecto de consultoría', counterparty: 'Cliente Beta', reference: 'F-002', base: 1850, vat: 388.5, withholding: 277.5, total: 1961, deductible: 0 },
            { date: year + '-02-11', type: 'Gasto', category: 'Software', concept: 'Licencias profesionales', counterparty: 'Aplicaciones SL', reference: 'G-003', base: 72, vat: 15.12, withholding: 0, total: 87.12, deductible: 100 },
            { date: year + '-03-03', type: 'Gasto', category: 'Transporte', concept: 'Desplazamiento a cliente', counterparty: 'Transportes', reference: 'T-010', base: 48, vat: 10.08, withholding: 0, total: 58.08, deductible: 50 },
            { date: year + '-03-18', type: 'Ingreso', category: 'Servicios', concept: 'Mantenimiento web', counterparty: 'Cliente Gamma', reference: 'F-003', base: 950, vat: 199.5, withholding: 142.5, total: 1007, deductible: 0 }
        ];
    }

    function makeDemoPendingData() {
        var year = new Date().getFullYear();
        return [
            { date: year + '-04-05', supplier: 'Inmuebles Norte', concept: 'Alquiler de abril', document: 'Factura', amount: 786.5, reference: 'ALQ-04', notes: 'Falta recibir la factura del arrendador.' },
            { date: year + '-04-10', supplier: 'Energía Luz', concept: 'Suministro eléctrico', document: 'Factura', amount: 92, reference: 'SUM-04', notes: 'Solicitar duplicado.' },
            { date: '', supplier: 'Aplicaciones SL', concept: 'Licencia anual', document: 'Factura', amount: null, reference: '', notes: 'Importe pendiente de confirmar.' }
        ];
    }

    function resetFilters() {
        filterFrom.value = '';
        filterTo.value = '';
        filterYear.value = '';
        filterPeriod.value = '';
        filterType.value = '';
        filterCategory.value = '';
        filterSearch.value = '';
        page = 0;
        updateDashboard();
    }

    function initializeCharts() {
        if (typeof window.Chart !== 'function') {
            setStatus('No se pudieron cargar las gráficas. Revisa tu conexión; puedes seguir consultando la tabla.', 'error');
            return;
        }

        var currencyTick = function (value) { return new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 }).format(value) + ' €'; };
        monthlyChart = new window.Chart(document.getElementById('monthly-chart'), {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    { label: 'Ingresos totales', data: [], borderColor: '#0f9f6e', backgroundColor: '#0f9f6e', tension: 0.25, pointRadius: 3 },
                    { label: 'Gastos totales', data: [], borderColor: '#e11d48', backgroundColor: '#e11d48', tension: 0.25, pointRadius: 3 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: { callbacks: { label: function (context) { return context.dataset.label + ': ' + formatCurrency(context.raw); } } } },
                scales: { y: { beginAtZero: true, ticks: { callback: currencyTick } }, x: { grid: { display: false } } }
            }
        });
        categoryChart = new window.Chart(document.getElementById('category-chart'), {
            type: 'doughnut',
            data: { labels: [], datasets: [{ data: [], backgroundColor: ['#0f766e', '#2563eb', '#e11d48', '#7c3aed', '#d97706', '#0891b2', '#4f46e5', '#94a3b8'], borderWidth: 2, borderColor: '#ffffff' }] },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '62%',
                plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } }, tooltip: { callbacks: { label: function (context) { return context.label + ': ' + formatCurrency(context.raw); } } } }
            }
        });
        clientChart = new window.Chart(document.getElementById('client-chart'), {
            type: 'bar',
            data: { labels: [], datasets: [{ label: 'Ingresos totales', data: [], backgroundColor: '#0f9f6e', borderRadius: 4 }] },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (context) { return formatCurrency(context.raw); } } } },
                scales: { x: { beginAtZero: true, ticks: { callback: currencyTick } }, y: { grid: { display: false } } }
            }
        });
        supplierChart = new window.Chart(document.getElementById('supplier-chart'), {
            type: 'bar',
            data: { labels: [], datasets: [{ label: 'Gastos totales', data: [], backgroundColor: '#e11d48', borderRadius: 4 }] },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (context) { return formatCurrency(context.raw); } } } },
                scales: { x: { beginAtZero: true, ticks: { callback: currencyTick } }, y: { grid: { display: false } } }
            }
        });
    }

    uploadButton.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        setStatus('Validando el Excel…', 'info');
        Promise.resolve().then(function () { return readWorkbook(file); }).then(function (loaded) {
            movements = loaded.movements;
            pendingItems = loaded.pending;
            page = 0;
            pendingPage = 0;
            updateYearOptions();
            updateCategoryOptions();
            updatePendingSupplierOptions();
            updateDashboard();
            updatePendingPanel();
            setStatus('Importación completa: ' + movements.length + ' movimientos y ' + pendingItems.length + ' documentos pendientes. El fichero no se ha enviado ni guardado.', 'success');
        }).catch(function (error) {
            setStatus(error && error.message ? error.message : 'No se pudo leer el Excel. Revisa el formato e inténtalo de nuevo.', 'error');
        }).finally(function () {
            fileInput.value = '';
        });
    });

    demoButton.addEventListener('click', function () {
        movements = makeDemoData();
        pendingItems = makeDemoPendingData();
        page = 0;
        pendingPage = 0;
        updateYearOptions();
        updateCategoryOptions();
        updatePendingSupplierOptions();
        updateDashboard();
        updatePendingPanel();
        setStatus('Datos de ejemplo cargados en las pestañas Movimientos y Pendientes.', 'success');
    });

    clearButton.addEventListener('click', function () {
        movements = [];
        pendingItems = [];
        page = 0;
        pendingPage = 0;
        updateYearOptions();
        updateCategoryOptions();
        updatePendingSupplierOptions();
        resetFilters();
        pendingProviderFilter.value = '';
        pendingSearch.value = '';
        updatePendingPanel();
        setStatus('Se han quitado los datos de esta sesión del navegador.', 'info');
    });

    [filterFrom, filterTo, filterYear, filterPeriod, filterType, filterCategory].forEach(function (input) {
        input.addEventListener('change', function () { page = 0; updateDashboard(); });
    });
    filterSearch.addEventListener('input', function () { page = 0; updateDashboard(); });
    pendingProviderFilter.addEventListener('change', function () { pendingPage = 0; updatePendingPanel(); });
    pendingSearch.addEventListener('input', function () { pendingPage = 0; updatePendingPanel(); });
    document.getElementById('reset-filters').addEventListener('click', resetFilters);
    document.querySelectorAll('[data-period-shortcut]').forEach(function (button) {
        button.addEventListener('click', function () {
            var shortcut = button.dataset.periodShortcut;
            var today = new Date();
            filterFrom.value = '';
            filterTo.value = '';
            if (shortcut === 'all') {
                filterYear.value = '';
                filterPeriod.value = '';
            } else {
                filterYear.value = String(today.getFullYear());
                if (shortcut === 'year') filterPeriod.value = '';
                if (shortcut === 'quarter') filterPeriod.value = 'Q' + (Math.floor(today.getMonth() / 3) + 1);
                if (shortcut === 'month') filterPeriod.value = String(today.getMonth() + 1).padStart(2, '0');
            }
            page = 0;
            updateDashboard();
        });
    });
    document.getElementById('previous-page').addEventListener('click', function () { if (page > 0) { page -= 1; renderTable(visibleMovements); } });
    document.getElementById('next-page').addEventListener('click', function () { if ((page + 1) * PAGE_SIZE < visibleMovements.length) { page += 1; renderTable(visibleMovements); } });
    document.getElementById('pending-previous-page').addEventListener('click', function () { if (pendingPage > 0) { pendingPage -= 1; updatePendingPanel(); } });
    document.getElementById('pending-next-page').addEventListener('click', function () { if ((pendingPage + 1) * PENDING_PAGE_SIZE < filteredPendingItems().length) { pendingPage += 1; updatePendingPanel(); } });
    tabMovements.addEventListener('click', function () { switchTab(false); });
    tabPending.addEventListener('click', function () { switchTab(true); });

    initializeCharts();
    updateDashboard();
    updatePendingPanel();
})();
