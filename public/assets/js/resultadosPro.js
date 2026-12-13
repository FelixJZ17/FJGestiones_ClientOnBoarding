(function () {
    'use strict';

    var loadingPanel = document.getElementById('loading-panel');
    var errorPanel = document.getElementById('error-panel');
    var emptyPanel = document.getElementById('empty-panel');
    var dashboard = document.getElementById('results-dashboard');
    var logoutButton = document.getElementById('logout-button');
    var reportButton = document.getElementById('generate-report-button');
    var modeSelector = document.getElementById('filter-mode');
    var rangeControls = document.getElementById('range-controls');
    var compareControls = document.getElementById('compare-controls');
    var fromSelector = document.getElementById('period-from');
    var toSelector = document.getElementById('period-to');
    var compareSelector = document.getElementById('period-checkboxes');
    var filterMessage = document.getElementById('filter-message');
    var records = [];
    var displayedRecords = [];
    var displayedMonths = 0;
    var displayedPeriodDescription = '';
    var summaryChart = null;
    var expensesChart = null;
    var vatChart = null;

    var EXPENSE_FIELDS = [
        { field: 'compras_explotacion', label: 'Compras explotación', color: '#2563eb' },
        { field: 'autonomo', label: 'Autónomo', color: '#7c3aed' },
        { field: 'servicios', label: 'Servicios', color: '#0891b2' },
        { field: 'suministros', label: 'Suministros', color: '#0f9f6e' },
        { field: 'serv_prof_independientes', label: 'Serv. profesionales independientes', color: '#db2777' },
        { field: 'amortizaciones', label: 'Amortizaciones', color: '#d97706' },
        { field: 'nominas', label: 'Nóminas', color: '#64748b' },
        { field: 'seguros_sociales', label: 'Seguros sociales', color: '#ea580c' },
        { field: 'alquileres', label: 'Alquileres', color: '#4f46e5' },
        { field: 'aseguradoras', label: 'Aseguradoras', color: '#059669' },
        { field: 'reparacion_conservacion', label: 'Reparación y conservación', color: '#c2410c' },
        { field: 'publicidad', label: 'Publicidad', color: '#9333ea' },
        { field: 'otros', label: 'Otros', color: '#a855f7' }
    ];
    var TABLE_FIELDS = [
        { field: 'periodo_label', label: 'Periodo' },
        { field: 'ingresos', label: 'Ingresos' }
    ].concat(EXPENSE_FIELDS.map(function (item) {
        return { field: item.field, label: item.label };
    })).concat([
        { field: 'resultado', label: 'Resultado' },
        { field: 'iva_repercutido', label: 'IVA repercutido' },
        { field: 'iva_soportado', label: 'IVA soportado' },
        { field: 'resultado_iva', label: 'Resultado IVA' }
    ]);
    function amount(value) {
        var parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount(value));
    }

    function formatPercent(value) {
        return new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value) + '%';
    }

    function periodKey(record) {
        return Number(record.anio) * 10 + Number(record.periodo);
    }

    function periodLabel(record) {
        return String(record.periodo) + 'T' + String(record.anio);
    }

    function expenseTotal(record) {
        return EXPENSE_FIELDS.reduce(function (total, item) {
            return total + amount(record[item.field]);
        }, 0);
    }

    function resultTotal(record) {
        return amount(record.ingresos) - expenseTotal(record);
    }

    function resultVatTotal(record) {
        return amount(record.iva_repercutido) - amount(record.iva_soportado);
    }

    function vatOutcomeTitle(value) {
        if (value > 0) return 'Resultado de IVA a pagar';
        if (value < 0) return 'IVA a compensar';
        return 'Resultado IVA';
    }

    function formatVatOutcome(value) {
        var amountLabel = formatCurrency(Math.abs(value));
        if (value > 0) return amountLabel + ' a pagar';
        if (value < 0) return amountLabel + ' a compensar';
        return amountLabel;
    }

    function formatVatAmount(value) {
        return formatCurrency(Math.abs(value));
    }

    function ratioPercent(numerator, income) {
        return income === 0 ? null : numerator / income * 100;
    }

    function aggregateMetrics(items) {
        var income = items.reduce(function (total, record) { return total + amount(record.ingresos); }, 0);
        var expenses = items.reduce(function (total, record) { return total + expenseTotal(record); }, 0);
        var purchases = items.reduce(function (total, record) { return total + amount(record.compras_explotacion); }, 0);
        var depreciation = items.reduce(function (total, record) { return total + amount(record.amortizaciones); }, 0);
        var personnel = items.reduce(function (total, record) {
            return total + amount(record.nominas) + amount(record.seguros_sociales);
        }, 0);
        var ebitdaTotal = income - (expenses - depreciation);
        var operatingProfit = ebitdaTotal - depreciation;
        var chargedVat = items.reduce(function (total, record) { return total + amount(record.iva_repercutido); }, 0);
        var supportedVat = items.reduce(function (total, record) { return total + amount(record.iva_soportado); }, 0);
        return {
            income: income,
            expenses: expenses,
            economicResult: income - expenses,
            grossMargin: ratioPercent(income - purchases, income),
            ebitda: ebitdaTotal,
            ebitdaMargin: ratioPercent(ebitdaTotal, income),
            operatingMargin: ratioPercent(operatingProfit, income),
            depreciationWeight: ratioPercent(depreciation, income),
            personnelWeight: ratioPercent(personnel, income),
            chargedVat: chargedVat,
            supportedVat: supportedVat,
            vatResult: chargedVat - supportedVat
        };
    }

    function setError(message) {
        loadingPanel.classList.add('hidden');
        dashboard.classList.add('hidden');
        emptyPanel.classList.add('hidden');
        errorPanel.textContent = message;
        errorPanel.classList.remove('hidden');
    }

    function fillPeriodSelectors() {
        var chronological = records.slice().sort(function (left, right) {
            return periodKey(left) - periodKey(right);
        });
        [fromSelector, toSelector].forEach(function (selector) {
            selector.replaceChildren();
            chronological.forEach(function (record) {
                var option = new Option(periodLabel(record), periodLabel(record));
                selector.add(option);
            });
        });
        compareSelector.replaceChildren();
        chronological.forEach(function (record) {
            var label = document.createElement('label');
            label.className = 'flex items-center gap-2 whitespace-nowrap rounded px-1 py-1';
            var checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = periodLabel(record);
            checkbox.className = 'rounded border-slate-300 text-sky-700 focus:ring-sky-600';
            label.append(checkbox, document.createTextNode(periodLabel(record)));
            compareSelector.appendChild(label);
        });
        fromSelector.value = periodLabel(chronological[0]);
        toSelector.value = periodLabel(chronological[chronological.length - 1]);
    }

    function updateMode() {
        var comparing = modeSelector.value === 'compare';
        rangeControls.classList.toggle('hidden', comparing);
        compareControls.classList.toggle('hidden', !comparing);
        filterMessage.classList.add('hidden');
    }

    function selectedRecords() {
        var selected;
        if (modeSelector.value === 'compare') {
            var selectedLabels = Array.from(compareSelector.querySelectorAll('input:checked')).map(function (checkbox) {
                return checkbox.value;
            });
            selected = records.filter(function (record) {
                return selectedLabels.indexOf(periodLabel(record)) !== -1;
            });
        } else {
            var fromRecord = records.find(function (record) { return periodLabel(record) === fromSelector.value; });
            var toRecord = records.find(function (record) { return periodLabel(record) === toSelector.value; });
            if (!fromRecord || !toRecord || periodKey(fromRecord) > periodKey(toRecord)) {
                throw new Error('El periodo «Desde» debe ser anterior o igual a «Hasta».');
            }
            selected = records.filter(function (record) {
                return periodKey(record) >= periodKey(fromRecord) && periodKey(record) <= periodKey(toRecord);
            });
        }
        return selected.sort(function (left, right) {
            return periodKey(left) - periodKey(right);
        });
    }

    function selectedMonthCount() {
        if (modeSelector.value === 'compare') {
            return compareSelector.querySelectorAll('input:checked').length * 3;
        }
        var fromRecord = records.find(function (record) { return periodLabel(record) === fromSelector.value; });
        var toRecord = records.find(function (record) { return periodLabel(record) === toSelector.value; });
        var quarterCount = (Number(toRecord.anio) - Number(fromRecord.anio)) * 4
            + Number(toRecord.periodo) - Number(fromRecord.periodo) + 1;
        return quarterCount * 3;
    }

    function renderMonthlyAverages(items, months) {
        var caption = document.getElementById('monthly-average-caption');
        var expenseDetails = document.getElementById('monthly-expense-details');
        var quarterCount = months / 3;
        var selectionDescription = modeSelector.value === 'compare'
            ? 'los trimestres marcados'
            : 'todos los trimestres comprendidos entre Desde y Hasta';
        var missingQuarterNote = modeSelector.value === 'compare'
            ? ''
            : ' Se incluyen en el divisor los trimestres sin registro dentro del rango.';
        caption.textContent = 'Media conjunta: suma de ' + selectionDescription + ' dividida entre '
            + months + ' meses (' + quarterCount + ' trimestre(s)).' + missingQuarterNote;
        var income = items.reduce(function (total, record) { return total + amount(record.ingresos); }, 0);
        var chargedVat = items.reduce(function (total, record) { return total + amount(record.iva_repercutido); }, 0);
        var expenses = items.reduce(function (total, record) { return total + expenseTotal(record); }, 0);
        var supportedVat = items.reduce(function (total, record) { return total + amount(record.iva_soportado); }, 0);
        var economicResult = items.reduce(function (total, record) { return total + resultTotal(record); }, 0);
        var vatResult = items.reduce(function (total, record) { return total + resultVatTotal(record); }, 0);

        document.getElementById('monthly-income').textContent = formatCurrency(income / months);
        document.getElementById('monthly-vat-charged').textContent = formatCurrency(chargedVat / months);
        document.getElementById('monthly-income-including-vat').textContent = formatCurrency((income + chargedVat) / months);
        document.getElementById('monthly-expenses').textContent = formatCurrency(expenses / months);
        document.getElementById('monthly-vat-supported').textContent = formatCurrency(supportedVat / months);
        document.getElementById('monthly-expenses-including-vat').textContent = formatCurrency((expenses + supportedVat) / months);
        document.getElementById('monthly-economic-result').textContent = formatCurrency(economicResult / months);
        document.getElementById('monthly-vat-result-label').textContent = vatOutcomeTitle(vatResult / months);
        document.getElementById('monthly-vat-result').textContent = formatVatAmount(vatResult / months);

        expenseDetails.replaceChildren();
        EXPENSE_FIELDS.forEach(function (field) {
            var average = items.reduce(function (total, record) {
                return total + amount(record[field.field]);
            }, 0) / months;
            var row = document.createElement('div');
            row.className = 'flex items-center justify-between gap-3 border-b border-rose-100 py-2 text-xs';
            var label = document.createElement('span');
            label.className = 'text-slate-600';
            label.textContent = field.label;
            var value = document.createElement('strong');
            value.className = 'whitespace-nowrap text-slate-800';
            value.textContent = formatCurrency(average);
            row.append(label, value);
            expenseDetails.appendChild(row);
        });
    }

    function renderRatioCards(items) {
        var metrics = aggregateMetrics(items);
        document.getElementById('ratio-gross-margin-value').textContent = metrics.grossMargin === null ? '—' : formatPercent(metrics.grossMargin);
        document.getElementById('ratio-ebitda-value').textContent = formatCurrency(metrics.ebitda);
        document.getElementById('ratio-ebitda-margin-value').textContent = metrics.ebitdaMargin === null ? '—' : formatPercent(metrics.ebitdaMargin);
        document.getElementById('ratio-operating-margin-value').textContent = metrics.operatingMargin === null ? '—' : formatPercent(metrics.operatingMargin);
        document.getElementById('ratio-depreciation-value').textContent = metrics.depreciationWeight === null ? '—' : formatPercent(metrics.depreciationWeight);
        document.getElementById('ratio-personnel-value').textContent = metrics.personnelWeight === null ? '—' : formatPercent(metrics.personnelWeight);
    }

    function updateTotals(items) {
        var metrics = aggregateMetrics(items);
        document.getElementById('kpi-income').textContent = formatCurrency(metrics.income);
        document.getElementById('kpi-expenses').textContent = formatCurrency(metrics.expenses);
        document.getElementById('kpi-result').textContent = formatCurrency(metrics.economicResult);
        document.getElementById('kpi-vat-supported').textContent = formatCurrency(metrics.supportedVat);
        document.getElementById('kpi-vat-charged').textContent = formatCurrency(metrics.chargedVat);
        document.getElementById('kpi-vat-result-label').textContent = vatOutcomeTitle(metrics.vatResult);
        document.getElementById('kpi-vat-result').textContent = formatVatAmount(metrics.vatResult);
    }

    function renderTable(items) {
        var head = document.getElementById('results-table-head');
        var body = document.getElementById('results-table-body');
        head.replaceChildren();
        body.replaceChildren();
        TABLE_FIELDS.forEach(function (column) {
            var cell = document.createElement('th');
            cell.scope = 'col';
            cell.className = 'whitespace-nowrap px-3 py-3';
            cell.textContent = column.label;
            head.appendChild(cell);
        });
        items.forEach(function (record) {
            var row = document.createElement('tr');
            row.className = 'hover:bg-slate-50';
            TABLE_FIELDS.forEach(function (column, index) {
                var cell = document.createElement('td');
                cell.className = 'whitespace-nowrap px-3 py-3 ' + (index === 0 ? 'font-bold text-navy-900' : 'text-slate-700');
                var value = column.field === 'periodo_label'
                    ? periodLabel(record)
                    : column.field === 'resultado'
                        ? resultTotal(record)
                        : column.field === 'resultado_iva'
                            ? resultVatTotal(record)
                            : record[column.field];
                cell.textContent = column.field === 'periodo_label'
                    ? value
                    : column.field === 'resultado_iva'
                        ? formatVatOutcome(value)
                        : formatCurrency(value);
                row.appendChild(cell);
            });
            body.appendChild(row);
        });
    }

    function renderCharts(items) {
        if (summaryChart) summaryChart.destroy();
        if (expensesChart) expensesChart.destroy();
        if (vatChart) vatChart.destroy();
        var labels = items.map(periodLabel);
        var currencyTick = function (value) {
            return new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 }).format(value) + ' €';
        };
        summaryChart = new Chart(document.getElementById('summary-chart'), {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    { label: 'Ingresos', data: items.map(function (record) { return amount(record.ingresos); }), backgroundColor: '#0f9f6e' },
                    { label: 'Gastos', data: items.map(expenseTotal), backgroundColor: '#e11d48' },
                    { label: 'Resultado', data: items.map(resultTotal), type: 'line', borderColor: '#0284c7', backgroundColor: '#0284c7', pointRadius: 4, tension: 0.25 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: { tooltip: { callbacks: { label: function (context) { return context.dataset.label + ': ' + formatCurrency(context.parsed.y); } } } },
                scales: { y: { ticks: { callback: currencyTick } } }
            }
        });
        expensesChart = new Chart(document.getElementById('expenses-chart'), {
            type: 'pie',
            data: {
                labels: EXPENSE_FIELDS.map(function (item) { return item.label; }),
                datasets: [{
                    label: 'Gastos sin IVA',
                    data: EXPENSE_FIELDS.map(function (item) {
                        return items.reduce(function (total, record) {
                            return total + amount(record[item.field]);
                        }, 0);
                    }),
                    backgroundColor: EXPENSE_FIELDS.map(function (item) { return item.color; })
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: { callbacks: { label: function (context) {
                        var total = context.dataset.data.reduce(function (sum, value) { return sum + amount(value); }, 0);
                        var share = total > 0 ? amount(context.parsed) / total * 100 : 0;
                        return context.label + ': ' + formatCurrency(context.parsed) + ' (' + new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(share) + '%)';
                    } } }
                }
            }
        });
        vatChart = new Chart(document.getElementById('vat-chart'), {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'IVA repercutido',
                        data: items.map(function (record) { return amount(record.iva_repercutido); }),
                        backgroundColor: '#d97706',
                        type: 'bar'
                    },
                    {
                        label: 'IVA soportado',
                        data: items.map(function (record) { return amount(record.iva_soportado); }),
                        backgroundColor: '#0284c7',
                        type: 'bar'
                    },
                    {
                        label: 'IVA a pagar',
                        data: items.map(function (record) {
                            var result = resultVatTotal(record);
                            return result > 0 ? result : null;
                        }),
                        borderColor: '#dc2626',
                        backgroundColor: '#dc2626',
                        pointBackgroundColor: '#dc2626',
                        pointRadius: 4,
                        tension: 0.25,
                        type: 'line'
                    },
                    {
                        label: 'IVA a compensar',
                        data: items.map(function (record) {
                            var result = resultVatTotal(record);
                            return result < 0 ? result : null;
                        }),
                        borderColor: '#059669',
                        backgroundColor: '#059669',
                        pointBackgroundColor: '#059669',
                        pointRadius: 4,
                        tension: 0.25,
                        type: 'line'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { labels: { filter: function (item, chartData) {
                        var datasets = chartData.datasets || (chartData.data && chartData.data.datasets) || [];
                        var dataset = datasets[item.datasetIndex] || {};
                        return dataset.type !== 'line' || dataset.data.some(function (value) { return value !== null; });
                    } } },
                    tooltip: { callbacks: { label: function (context) {
                        var value = context.parsed.y;
                        return context.dataset.label + ': ' + formatCurrency(context.dataset.type === 'line' ? Math.abs(value) : value);
                    } } }
                },
                scales: { y: { ticks: { callback: currencyTick } } }
            }
        });
    }

    function renderSelected() {
        filterMessage.classList.add('hidden');
        try {
            var items = selectedRecords();
            if (!items.length) throw new Error('Selecciona al menos un periodo disponible.');
            var months = selectedMonthCount();
            displayedRecords = items.slice();
            displayedMonths = months;
            displayedPeriodDescription = modeSelector.value === 'compare'
                ? 'Trimestres seleccionados: ' + items.map(periodLabel).join(', ')
                : 'Periodo: ' + fromSelector.value + ' — ' + toSelector.value;
            updateTotals(items);
            renderRatioCards(items);
            renderCharts(items);
            renderMonthlyAverages(items, months);
            renderTable(items);
        } catch (error) {
            filterMessage.textContent = error.message;
            filterMessage.classList.remove('hidden');
        }
    }

    function reportClientUsername() {
        return fetch('/api/cliente/me', { credentials: 'same-origin', cache: 'no-store' })
            .then(function (response) {
                if (!response.ok) throw new Error('No se pudo comprobar el usuario de la sesión.');
                return response.json();
            })
            .then(function (payload) { return String(payload.username || 'Cliente'); });
    }

    function generateReport() {
        var JsPDF = window.jspdf && window.jspdf.jsPDF;
        if (typeof JsPDF !== 'function') {
            window.alert('No se pudo cargar el generador de PDF. Comprueba tu conexión e inténtalo de nuevo.');
            return;
        }

        var items = displayedRecords;
        if (!items.length) {
            window.alert('Selecciona al menos un periodo y aplica el filtro antes de generar el informe.');
            return;
        }

        var months = displayedMonths;
        var metrics = aggregateMetrics(items);
        reportButton.disabled = true;
        var reportButtonText = reportButton.querySelector('span');
        var originalButtonText = reportButtonText.textContent;
        reportButtonText.textContent = 'Generando informe…';

        reportClientUsername().then(function (username) {
            var doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            var pageWidth = doc.internal.pageSize.getWidth();
            var pageHeight = doc.internal.pageSize.getHeight();
            var margin = 14;
            var contentWidth = pageWidth - margin * 2;
            var cursorY = 0;
            var navy = [15, 23, 42];
            var teal = [13, 148, 136];
            var slate = [100, 116, 139];
            var border = [226, 232, 240];
            var generatedAt = new Date();
            var generatedLabel = new Intl.DateTimeFormat('es-ES', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid'
            }).format(generatedAt);
            var periodDescription = displayedPeriodDescription;

            function drawPageHeader() {
                doc.setFillColor.apply(doc, navy);
                doc.rect(0, 0, pageWidth, 23, 'F');
                doc.setFillColor.apply(doc, teal);
                doc.rect(0, 22, pageWidth, 1, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(13);
                doc.text('Informe de resultados por periodos', margin, 9);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.5);
                doc.text('FJ Gestiones · Área PRO', margin, 15);
                doc.text(doc.splitTextToSize('Cliente: ' + username, 80), pageWidth - margin, 9, { align: 'right' });
                doc.text('Generado: ' + generatedLabel, pageWidth - margin, 15, { align: 'right' });
                cursorY = 29;
            }

            function addPage() {
                doc.addPage();
                drawPageHeader();
            }

            function ensureSpace(height) {
                if (cursorY + height > pageHeight - 14) addPage();
            }

            function drawSectionTitle(title) {
                ensureSpace(13);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9.5);
                doc.setTextColor.apply(doc, navy);
                doc.text(title, margin, cursorY + 4);
                cursorY += 7;
            }

            function drawCards(cards, columns) {
                var gap = 3;
                var cardWidth = (contentWidth - gap * (columns - 1)) / columns;
                var cardHeight = 19;
                for (var start = 0; start < cards.length; start += columns) {
                    ensureSpace(cardHeight + 3);
                    var rowCards = cards.slice(start, start + columns);
                    rowCards.forEach(function (card, index) {
                        var x = margin + index * (cardWidth + gap);
                        doc.setFillColor(248, 250, 252);
                        doc.setDrawColor.apply(doc, border);
                        doc.roundedRect(x, cursorY, cardWidth, cardHeight, 1.5, 1.5, 'FD');
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(6.3);
                        doc.setTextColor.apply(doc, slate);
                        doc.text(doc.splitTextToSize(card.label.toUpperCase(), cardWidth - 5), x + 2.5, cursorY + 4);
                        doc.setFontSize(9);
                        doc.setTextColor.apply(doc, navy);
                        doc.text(doc.splitTextToSize(String(card.value), cardWidth - 5), x + 2.5, cursorY + 13);
                    });
                    cursorY += cardHeight + 3;
                }
            }

            function drawExpenseAverages() {
                var columns = 2;
                var gap = 8;
                var columnWidth = (contentWidth - gap) / columns;
                var rows = Math.ceil(EXPENSE_FIELDS.length / columns);
                ensureSpace(rows * 5 + 6);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(7.5);
                doc.setTextColor.apply(doc, slate);
                doc.text('MEDIA MENSUAL POR PARTIDA DE GASTO', margin, cursorY + 3);
                cursorY += 6;
                EXPENSE_FIELDS.forEach(function (field, index) {
                    var column = Math.floor(index / rows);
                    var row = index % rows;
                    var x = margin + column * (columnWidth + gap);
                    var y = cursorY + row * 5;
                    var average = items.reduce(function (total, record) {
                        return total + amount(record[field.field]);
                    }, 0) / months;
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(7);
                    doc.setTextColor(51, 65, 85);
                    doc.text(doc.splitTextToSize(field.label, columnWidth * 0.65), x, y);
                    doc.text(formatCurrency(average), x + columnWidth, y, { align: 'right' });
                });
                cursorY += rows * 5 + 3;
            }

            function drawChart(title, canvasId) {
                var canvas = document.getElementById(canvasId);
                if (!canvas) return;
                var image = canvas.toDataURL('image/png', 1);
                var imageWidth = contentWidth;
                var imageHeight = Math.min(105, imageWidth * canvas.height / canvas.width);
                ensureSpace(imageHeight + 15);
                drawSectionTitle(title);
                doc.addImage(image, 'PNG', margin, cursorY, imageWidth, imageHeight);
                cursorY += imageHeight + 5;
            }

            drawPageHeader();
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor.apply(doc, slate);
            var periodLines = doc.splitTextToSize(periodDescription, contentWidth);
            doc.text(periodLines, margin, cursorY);
            cursorY += periodLines.length * 4 + 3;

            drawSectionTitle('Resumen económico (sin IVA)');
            drawCards([
                { label: 'Ingresos', value: formatCurrency(metrics.income) },
                { label: 'Gastos', value: formatCurrency(metrics.expenses) },
                { label: 'Resultado', value: formatCurrency(metrics.economicResult) }
            ], 3);

            drawSectionTitle('Indicadores económicos agregados');
            drawCards([
                { label: 'Margen bruto', value: metrics.grossMargin === null ? '—' : formatPercent(metrics.grossMargin) },
                { label: 'EBITDA', value: formatCurrency(metrics.ebitda) },
                { label: 'Margen EBITDA', value: metrics.ebitdaMargin === null ? '—' : formatPercent(metrics.ebitdaMargin) },
                { label: 'Margen operativo', value: metrics.operatingMargin === null ? '—' : formatPercent(metrics.operatingMargin) },
                { label: 'Peso de amortizaciones', value: metrics.depreciationWeight === null ? '—' : formatPercent(metrics.depreciationWeight) },
                { label: 'Peso de gastos de personal', value: metrics.personnelWeight === null ? '—' : formatPercent(metrics.personnelWeight) }
            ], 3);

            drawSectionTitle('Resumen de IVA');
            drawCards([
                { label: 'IVA repercutido', value: formatCurrency(metrics.chargedVat) },
                { label: 'IVA soportado', value: formatCurrency(metrics.supportedVat) },
                { label: vatOutcomeTitle(metrics.vatResult), value: formatVatAmount(metrics.vatResult) }
            ], 3);

            drawSectionTitle('Medias mensuales');
            drawCards([
                { label: 'Ingresos', value: formatCurrency(metrics.income / months) },
                { label: 'IVA repercutido', value: formatCurrency(metrics.chargedVat / months) },
                { label: 'Ingresos + IVA repercutido', value: formatCurrency((metrics.income + metrics.chargedVat) / months) }
            ], 3);
            drawCards([
                { label: 'Gastos sin IVA', value: formatCurrency(metrics.expenses / months) },
                { label: 'IVA soportado', value: formatCurrency(metrics.supportedVat / months) },
                { label: 'Gastos + IVA soportado', value: formatCurrency((metrics.expenses + metrics.supportedVat) / months) }
            ], 3);
            drawExpenseAverages();
            var monthlyEconomicResult = metrics.economicResult / months;
            var monthlyVatResult = metrics.vatResult / months;
            drawCards([
                { label: 'Resultado económico medio (sin IVA)', value: formatCurrency(monthlyEconomicResult) },
                { label: vatOutcomeTitle(monthlyVatResult) + ' · media mensual', value: formatVatAmount(monthlyVatResult) }
            ], 2);

            drawChart('Evolución de ingresos, gastos y resultado', 'summary-chart');
            drawChart('Distribución de gastos (sin IVA)', 'expenses-chart');
            drawChart('IVA repercutido, soportado y resultado', 'vat-chart');

            var pageCount = doc.internal.getNumberOfPages();
            for (var page = 1; page <= pageCount; page += 1) {
                doc.setPage(page);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7);
                doc.setTextColor.apply(doc, slate);
                doc.text(username + ' · Generado ' + generatedLabel + ' · Página ' + page + ' de ' + pageCount, pageWidth / 2, pageHeight - 5, { align: 'center' });
            }

            var dateForFilename = generatedAt.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
            var safeUsername = username.replace(/[^\w-]+/g, '_');
            doc.save('Informe_Resultados_' + safeUsername + '_' + dateForFilename + '.pdf');
        }).catch(function (error) {
            window.alert(error.message || 'No se pudo generar el informe PDF.');
        }).finally(function () {
            reportButton.disabled = false;
            reportButtonText.textContent = originalButtonText;
        });
    }

    async function loadResults() {
        try {
            var response = await fetch('/api/pro/resultados-periodos', {
                method: 'GET',
                credentials: 'same-origin',
                cache: 'no-store',
                headers: { Accept: 'application/json' }
            });
            var payload = await response.json().catch(function () { return {}; });
            if (response.status === 401) {
                window.location.replace('../Area-cliente-login.html');
                return;
            }
            if (!response.ok) throw new Error(payload.error || 'No se pudieron cargar los resultados.');
            records = Array.isArray(payload.records) ? payload.records : [];
            loadingPanel.classList.add('hidden');
            if (!records.length) {
                emptyPanel.classList.remove('hidden');
                return;
            }
            records.sort(function (left, right) { return periodKey(left) - periodKey(right); });
            document.getElementById('client-caption').textContent = 'Consulta privada de tus ingresos y gastos por trimestre.';
            fillPeriodSelectors();
            dashboard.classList.remove('hidden');
            dashboard.classList.add('flex');
            renderSelected();
        } catch (error) {
            setError(error.message || 'No se pudo cargar la información de resultados.');
        }
    }

    modeSelector.addEventListener('change', updateMode);
    document.getElementById('apply-filters').addEventListener('click', renderSelected);
    reportButton.addEventListener('click', generateReport);
    logoutButton.addEventListener('click', async function () {
        logoutButton.disabled = true;
        try {
            await fetch('/api/cliente/logout', { method: 'POST', credentials: 'same-origin' });
        } finally {
            window.location.replace('../Area-cliente-login.html');
        }
    });

    loadResults();
})();
