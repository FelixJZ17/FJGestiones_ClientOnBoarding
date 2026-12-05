(function () {
    'use strict';

    var loadingPanel = document.getElementById('loading-panel');
    var errorPanel = document.getElementById('error-panel');
    var emptyPanel = document.getElementById('empty-panel');
    var dashboard = document.getElementById('receipts-dashboard');
    var logoutButton = document.getElementById('logout-button');
    var reportButton = document.getElementById('generate-report-button');
    var statusFilter = document.getElementById('receipt-status-filter');
    var receiptYearFilter = document.getElementById('receipt-year-filter');
    var ledgerYearFilter = document.getElementById('ledger-year-filter');
    var movementRows = [];
    var receiptRows = [];
    var allocations = [];
    var balanceByReceipt = new Map();
    var receiptById = new Map();
    var allocationsByPayment = new Map();

    function amount(value) {
        var parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount(value));
    }

    function formatDate(value) {
        if (!value) return '—';
        var text = String(value).slice(0, 10);
        var parts = text.split('-');
        return parts.length === 3 ? parts[2] + '/' + parts[1] + '/' + parts[0] : text;
    }

    function movementYear(value) {
        var year = String(value || '').slice(0, 4);
        return /^\d{4}$/.test(year) ? year : '';
    }

    function populateYearFilter(select, rows) {
        var years = Array.from(new Set(rows.map(function (row) { return movementYear(row.fecha); }).filter(Boolean)))
            .sort(function (a, b) { return Number(b) - Number(a); });
        select.replaceChildren();
        var allYearsOption = document.createElement('option');
        allYearsOption.value = 'Todos';
        allYearsOption.textContent = 'Todos los años';
        select.appendChild(allYearsOption);
        years.forEach(function (year) {
            var option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            select.appendChild(option);
        });
        select.value = 'Todos';
    }

    function setError(message) {
        loadingPanel.classList.add('hidden');
        emptyPanel.classList.add('hidden');
        dashboard.classList.add('hidden');
        errorPanel.textContent = message;
        errorPanel.classList.remove('hidden');
    }

    function receiptPaid(receiptId) {
        return balanceByReceipt.get(String(receiptId)) || 0;
    }

    function receiptStatus(receipt, paid) {
        var remaining = amount(receipt.importe) - paid;
        if (remaining < -0.005) return 'Saldo a favor';
        if (remaining <= 0.005) return 'Pagado';
        if (paid > 0.005) {
            if (receipt.fecha_vencimiento && String(receipt.fecha_vencimiento).slice(0, 10) < new Date().toISOString().slice(0, 10)) return 'Vencido';
            return 'Parcial';
        }
        if (receipt.fecha_vencimiento && String(receipt.fecha_vencimiento).slice(0, 10) < new Date().toISOString().slice(0, 10)) return 'Vencido';
        return 'Pendiente';
    }

    function statusClass(status) {
        if (status === 'Pagado') return 'bg-emerald-50 text-emerald-800';
        if (status === 'Parcial') return 'bg-blue-50 text-blue-800';
        if (status === 'Vencido') return 'bg-rose-50 text-rose-800';
        if (status === 'Saldo a favor') return 'bg-violet-50 text-violet-800';
        return 'bg-amber-50 text-amber-800';
    }

    function appendTextCell(row, value, className) {
        var cell = document.createElement('td');
        cell.className = className || 'px-3 py-3 text-slate-700';
        cell.textContent = value;
        row.appendChild(cell);
        return cell;
    }

    function renderSummary() {
        var pendingReceipts = receiptRows.reduce(function (sum, receipt) {
            return sum + Math.max(amount(receipt.importe) - receiptPaid(receipt.id_movimiento), 0);
        }, 0);

        document.getElementById('total-pending').textContent = formatCurrency(pendingReceipts);
    }

    function getFilteredReceipts() {
        var filter = statusFilter.value;
        var yearFilter = receiptYearFilter.value;
        var sorted = receiptRows.slice().sort(function (a, b) {
            var dueA = a.fecha_vencimiento || '9999-12-31';
            var dueB = b.fecha_vencimiento || '9999-12-31';
            return dueA.localeCompare(dueB) || String(a.fecha).localeCompare(String(b.fecha));
        });
        var rows = sorted.filter(function (receipt) {
            var paid = receiptPaid(receipt.id_movimiento);
            var status = receiptStatus(receipt, paid);
            var yearMatches = yearFilter === 'Todos' || movementYear(receipt.fecha) === yearFilter;
            var statusMatches = filter === 'Todos'
                || (filter === 'PendientesPago' && amount(receipt.importe) - paid > 0.005)
                || status === filter;
            return yearMatches && statusMatches;
        });
        return rows;
    }

    function renderReceipts() {
        var today = new Date().toISOString().slice(0, 10);
        var rows = getFilteredReceipts();
        var body = document.getElementById('receipts-body');
        body.replaceChildren();
        if (!rows.length) {
            var emptyRow = document.createElement('tr');
            var emptyCell = document.createElement('td');
            emptyCell.colSpan = 8;
            emptyCell.className = 'px-3 py-8 text-center text-slate-400';
            emptyCell.textContent = receiptRows.length ? 'No hay recibos que coincidan con el filtro.' : 'No hay recibos registrados.';
            emptyRow.appendChild(emptyCell);
            body.appendChild(emptyRow);
            return;
        }

        rows.forEach(function (receipt) {
            var paid = receiptPaid(receipt.id_movimiento);
            var remaining = amount(receipt.importe) - paid;
            var status = receiptStatus(receipt, paid);
            var row = document.createElement('tr');
            appendTextCell(row, receipt.num_fra || '—');
            appendTextCell(row, receipt.concepto || '—');
            appendTextCell(row, formatDate(receipt.fecha));
            var dueDate = String(receipt.fecha_vencimiento || '').slice(0, 10);
            appendTextCell(row, formatDate(dueDate), 'px-3 py-3 text-slate-700' + (dueDate && dueDate < today && remaining > 0.005 ? ' font-semibold text-rose-700' : ''));
            appendTextCell(row, formatCurrency(receipt.importe), 'px-3 py-3 text-right font-mono text-slate-700');
            appendTextCell(row, formatCurrency(paid), 'px-3 py-3 text-right font-mono text-slate-700');
            appendTextCell(row, remaining < -0.005 ? formatCurrency(remaining) + ' a favor' : formatCurrency(Math.max(remaining, 0)), 'px-3 py-3 text-right font-mono text-slate-700');
            var statusCell = document.createElement('td');
            statusCell.className = 'px-3 py-3';
            var badge = document.createElement('span');
            badge.className = 'inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ' + statusClass(status);
            badge.textContent = status;
            statusCell.appendChild(badge);
            row.appendChild(statusCell);
            body.appendChild(row);
        });
    }

    function paymentReceiptLabels(paymentId) {
        var rows = allocationsByPayment.get(String(paymentId)) || [];
        return rows.map(function (allocation) {
            var receipt = receiptById.get(String(allocation.id_recibo));
            return (receipt ? receipt.num_fra : 'Recibo') + ' (' + formatCurrency(allocation.importe_asignado) + ')';
        }).join(', ') || 'Saldo no asignado';
    }

    function getFilteredLedgerRows() {
        var sorted = movementRows.slice().sort(function (a, b) {
            var dateSort = String(a.fecha).localeCompare(String(b.fecha));
            if (dateSort) return dateSort;
            if (a.tipo !== b.tipo) return a.tipo === 'recibo' ? -1 : 1;
            return String(a.created_at || '').localeCompare(String(b.created_at || ''));
        });
        var yearFilter = ledgerYearFilter.value;
        var openingBalance = 0;
        var visibleMovements = sorted;
        if (yearFilter !== 'Todos') {
            visibleMovements = sorted.filter(function (movement) { return movementYear(movement.fecha) === yearFilter; });
            openingBalance = sorted.filter(function (movement) {
                var year = movementYear(movement.fecha);
                return year && year < yearFilter;
            })
                .reduce(function (balance, movement) {
                    return balance + (movement.tipo === 'recibo' ? amount(movement.importe) : -amount(movement.importe));
                }, 0);
        }
        var runningBalance = openingBalance;
        var ledgerRows = visibleMovements.map(function (movement) {
            var isReceipt = movement.tipo === 'recibo';
            var value = amount(movement.importe);
            runningBalance += isReceipt ? value : -value;
            return { movement: movement, isReceipt: isReceipt, balance: runningBalance };
        });
        if (yearFilter !== 'Todos' && Math.abs(openingBalance) > 0.005) {
            ledgerRows.unshift({ isOpening: true, balance: openingBalance, year: yearFilter });
        }
        return ledgerRows;
    }

    function renderLedger() {
        var ledgerRows = getFilteredLedgerRows();
        var body = document.getElementById('ledger-body');
        body.replaceChildren();
        if (!ledgerRows.length) {
            var emptyRow = document.createElement('tr');
            var emptyCell = document.createElement('td');
            emptyCell.colSpan = 7;
            emptyCell.className = 'px-3 py-8 text-center text-slate-400';
            emptyCell.textContent = movementRows.length ? 'No hay movimientos que coincidan con el año seleccionado.' : 'No hay movimientos registrados.';
            emptyRow.appendChild(emptyCell);
            body.appendChild(emptyRow);
            return;
        }

        ledgerRows.forEach(function (entry) {
            var row = document.createElement('tr');
            row.className = 'hover:bg-slate-50';
            if (entry.isOpening) {
                appendTextCell(row, '01/01/' + entry.year);
                appendTextCell(row, 'Saldo inicial', 'px-3 py-3 font-semibold text-violet-700');
                appendTextCell(row, 'Saldo arrastrado de años anteriores');
                appendTextCell(row, '—');
                appendTextCell(row, '—', 'px-3 py-3 text-right font-mono text-slate-700');
                appendTextCell(row, '—', 'px-3 py-3 text-right font-mono text-slate-700');
                appendTextCell(row, formatCurrency(entry.balance), 'px-3 py-3 text-right font-mono font-semibold text-navy-900');
                body.appendChild(row);
                return;
            }
            var movement = entry.movement;
            appendTextCell(row, formatDate(movement.fecha));
            var typeCell = appendTextCell(row, entry.isReceipt ? 'Recibo · Importe' : 'Pago · Pagos');
            typeCell.classList.add('font-semibold', entry.isReceipt ? 'text-blue-700' : 'text-emerald-700');
            appendTextCell(row, movement.concepto || '—');
            appendTextCell(row, entry.isReceipt ? (movement.num_fra || '—') : paymentReceiptLabels(movement.id_movimiento));
            appendTextCell(row, entry.isReceipt ? formatCurrency(movement.importe) : '—', 'px-3 py-3 text-right font-mono text-slate-700');
            appendTextCell(row, entry.isReceipt ? '—' : formatCurrency(movement.importe), 'px-3 py-3 text-right font-mono text-slate-700');
            appendTextCell(row, formatCurrency(entry.balance), 'px-3 py-3 text-right font-mono font-semibold text-navy-900');
            body.appendChild(row);
        });
    }

    function reportClientUsername() {
        var statusUsername = document.getElementById('client-session-username');
        if (statusUsername && statusUsername.textContent.trim()) return Promise.resolve(statusUsername.textContent.trim());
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

        reportButton.disabled = true;
        reportClientUsername().then(function (username) {
            var generatedAt = new Date();
            var generatedLabel = new Intl.DateTimeFormat('es-ES', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid'
            }).format(generatedAt);
            var selectedReceipts = getFilteredReceipts();
            var selectedLedger = getFilteredLedgerRows();
            var pendingReceipts = selectedReceipts.filter(function (receipt) {
                return amount(receipt.importe) - receiptPaid(receipt.id_movimiento) > 0.005;
            });
            var pendingTotal = pendingReceipts.reduce(function (sum, receipt) {
                return sum + Math.max(amount(receipt.importe) - receiptPaid(receipt.id_movimiento), 0);
            }, 0);

            var doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            var pageWidth = doc.internal.pageSize.getWidth();
            var pageHeight = doc.internal.pageSize.getHeight();
            var margin = 14;
            var contentWidth = pageWidth - margin * 2;
            var cursorY = 0;
            var navy = [15, 23, 42];
            var teal = [13, 148, 136];
            var slate = [100, 116, 139];
            var light = [241, 245, 249];
            var border = [226, 232, 240];

            function receiptStatusPalette(status) {
                if (status === 'Pagado') return { background: [220, 252, 231], text: [22, 101, 52] };
                if (status === 'Parcial') return { background: [219, 234, 254], text: [30, 64, 175] };
                if (status === 'Vencido') return { background: [255, 228, 230], text: [159, 18, 57] };
                if (status === 'Saldo a favor') return { background: [237, 233, 254], text: [109, 40, 217] };
                return { background: [254, 243, 199], text: [146, 64, 14] };
            }

            function drawPageHeader() {
                doc.setFillColor.apply(doc, navy);
                doc.rect(0, 0, pageWidth, 22, 'F');
                doc.setFillColor.apply(doc, teal);
                doc.rect(0, 21, pageWidth, 1, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(13);
                doc.text('Informe de recibos y pagos', margin, 9);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.5);
                doc.text('FJ Gestiones · Área PRO', margin, 15);
                doc.setFontSize(7);
                doc.text(doc.splitTextToSize('Cliente: ' + username, 85), pageWidth - margin, 9, { align: 'right' });
                doc.text('Generado: ' + generatedLabel, pageWidth - margin, 15, { align: 'right' });
                cursorY = 28;
            }

            function addPage() {
                doc.addPage();
                drawPageHeader();
            }

            function ensureSpace(height) {
                if (cursorY + height > pageHeight - 13) addPage();
            }

            function drawTableHeader(columns) {
                var headerHeight = 9;
                doc.setFillColor.apply(doc, navy);
                doc.rect(margin, cursorY, contentWidth, headerHeight, 'F');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.5);
                doc.setTextColor(255, 255, 255);
                var x = margin;
                columns.forEach(function (column) {
                    var lines = doc.splitTextToSize(column.label, column.width - 4);
                    var align = column.align || 'left';
                    var textX = align === 'right' ? x + column.width - 2 : (align === 'center' ? x + column.width / 2 : x + 2);
                    doc.text(lines, textX, cursorY + 3.2, { align: align });
                    x += column.width;
                });
                cursorY += headerHeight;
            }

            function drawReportSection(title, columns, rows, emptyMessage) {
                ensureSpace(rows.length ? 18 : 26);
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9);
                doc.setTextColor.apply(doc, navy);
                doc.text(title, margin, cursorY + 4);
                cursorY += 7;
                drawTableHeader(columns);

                if (!rows.length) {
                    ensureSpace(8);
                    doc.setFont('helvetica', 'normal');
                    doc.setFontSize(8);
                    doc.setTextColor.apply(doc, slate);
                    doc.text(emptyMessage, margin + 2, cursorY + 5);
                    cursorY += 9;
                    return;
                }

                rows.forEach(function (row, rowIndex) {
                    var cells = row.map(function (value, index) {
                        var text = String(value == null || value === '' ? '—' : value);
                        return doc.splitTextToSize(text, columns[index].width - 4);
                    });
                    var lineCount = cells.reduce(function (max, lines) { return Math.max(max, lines.length); }, 1);
                    var rowHeight = Math.max(7, lineCount * 3.2 + 3);
                    if (cursorY + rowHeight > pageHeight - 13) {
                        addPage();
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(8);
                        doc.setTextColor.apply(doc, navy);
                        doc.text(title + ' · continuación', margin, cursorY + 4);
                        cursorY += 7;
                        drawTableHeader(columns);
                    }

                    if (rowIndex % 2 === 0) {
                        doc.setFillColor.apply(doc, light);
                        doc.rect(margin, cursorY, contentWidth, rowHeight, 'F');
                    }
                    doc.setDrawColor.apply(doc, border);
                    doc.line(margin, cursorY + rowHeight, margin + contentWidth, cursorY + rowHeight);
                    var x = margin;
                    cells.forEach(function (lines, index) {
                        var column = columns[index];
                        var align = column.align || 'left';
                        var textX = align === 'right' ? x + column.width - 2 : (align === 'center' ? x + column.width / 2 : x + 2);
                        doc.setFontSize(7);
                        if (title === 'Estado de cada recibo' && column.label === 'ESTADO') {
                            var palette = receiptStatusPalette(row[index]);
                            var badgeHeight = Math.min(rowHeight - 1, 6);
                            doc.setFillColor.apply(doc, palette.background);
                            doc.roundedRect(x + 1, cursorY + (rowHeight - badgeHeight) / 2, column.width - 2, badgeHeight, 1.5, 1.5, 'F');
                            doc.setFont('helvetica', 'bold');
                            doc.setTextColor.apply(doc, palette.text);
                        } else {
                            doc.setFont('helvetica', 'normal');
                            doc.setTextColor(51, 65, 85);
                        }
                        doc.text(lines, textX, cursorY + 3.4, { align: align });
                        x += columns[index].width;
                    });
                    cursorY += rowHeight;
                });
                cursorY += 5;
            }

            drawPageHeader();
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor.apply(doc, slate);
            var receiptStatusLabel = statusFilter.options[statusFilter.selectedIndex].textContent;
            var receiptYearLabel = receiptYearFilter.value === 'Todos' ? 'Todos los años' : receiptYearFilter.value;
            var ledgerYearLabel = ledgerYearFilter.value === 'Todos' ? 'Todos los años' : ledgerYearFilter.value;
                doc.text('Estado de cada recibo · Estado: ' + receiptStatusLabel + ' · Año: ' + receiptYearLabel, margin, cursorY);
                doc.text('Todos los movimientos · Año: ' + ledgerYearLabel, margin, cursorY + 5);
            cursorY += 10;

            if (pendingReceipts.length) {
                var instructions = 'Realiza una transferencia bancaria a la cuenta habitual de la gestoría. En el concepto, indica el número de factura y el concepto que aparecen en el detalle de recibos. Si tienes dudas sobre la cuenta, el importe o la referencia, contacta con tu gestor antes de hacer el pago.';
                var instructionLines = doc.splitTextToSize(instructions, contentWidth - 8);
                var calloutHeight = 9 + instructionLines.length * 3.3;
                ensureSpace(calloutHeight + 30);
                doc.setFillColor(240, 253, 250);
                doc.setDrawColor(153, 246, 228);
                doc.roundedRect(margin, cursorY, contentWidth, calloutHeight, 2, 2, 'FD');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8);
                doc.setTextColor(15, 118, 110);
                doc.text('Instrucciones para pagar los recibos pendientes', margin + 4, cursorY + 5);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.2);
                doc.setTextColor(51, 65, 85);
                doc.text(instructionLines, margin + 4, cursorY + 8.5);
                cursorY += calloutHeight + 5;

                var amountCardHeight = 18;
                doc.setFillColor(255, 251, 235);
                doc.setDrawColor(253, 230, 138);
                doc.roundedRect(margin, cursorY, contentWidth, amountCardHeight, 2, 2, 'FD');
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(8);
                doc.setTextColor(146, 64, 14);
                doc.text('Importe pendiente incluido en este reporte', margin + 4, cursorY + 7);
                doc.setFontSize(15);
                doc.setTextColor(120, 53, 15);
                doc.text(formatCurrency(pendingTotal), margin + contentWidth - 4, cursorY + 14, { align: 'right' });
                cursorY += amountCardHeight + 7;
            }

            var receiptColumns = [
                { label: 'FACTURA', width: 21 },
                { label: 'CONCEPTO', width: 44 },
                { label: 'FECHA', width: 17 },
                { label: 'VENCIMIENTO', width: 17 },
                { label: 'IMPORTE', width: 19, align: 'right' },
                { label: 'PAGADO', width: 19, align: 'right' },
                { label: 'PENDIENTE', width: 24, align: 'right' },
                { label: 'ESTADO', width: 21, align: 'center' }
            ];
            var receiptReportRows = selectedReceipts.map(function (receipt) {
                var paid = receiptPaid(receipt.id_movimiento);
                var remaining = amount(receipt.importe) - paid;
                var status = receiptStatus(receipt, paid);
                var pendingLabel = remaining < -0.005
                    ? formatCurrency(remaining) + ' a favor'
                    : formatCurrency(Math.max(remaining, 0));
                return [
                    receipt.num_fra || '—', receipt.concepto || '—', formatDate(receipt.fecha),
                    formatDate(receipt.fecha_vencimiento), formatCurrency(receipt.importe),
                    formatCurrency(paid), pendingLabel, status
                ];
            });
            drawReportSection('Estado de cada recibo', receiptColumns, receiptReportRows, 'No hay recibos que coincidan con los filtros seleccionados.');

            var ledgerColumns = [
                { label: 'FECHA', width: 18 },
                { label: 'MOVIMIENTO', width: 24 },
                { label: 'CONCEPTO / REFERENCIA', width: 42 },
                { label: 'RECIBO ASOCIADO', width: 30 },
                { label: 'IMPORTE', width: 19, align: 'right' },
                { label: 'PAGOS', width: 19, align: 'right' },
                { label: 'HISTÓRICO', width: 30, align: 'right' }
            ];
            var ledgerReportRows = selectedLedger.map(function (entry) {
                if (entry.isOpening) {
                    return [
                        '01/01/' + entry.year, 'Saldo inicial', 'Saldo arrastrado de años anteriores', '—',
                        '—', '—', formatCurrency(entry.balance)
                    ];
                }
                var movement = entry.movement;
                return [
                    formatDate(movement.fecha), entry.isReceipt ? 'Recibo · Importe' : 'Pago · Pagos',
                    movement.concepto || '—',
                    entry.isReceipt ? (movement.num_fra || '—') : paymentReceiptLabels(movement.id_movimiento),
                    entry.isReceipt ? formatCurrency(movement.importe) : '—',
                    entry.isReceipt ? '—' : formatCurrency(movement.importe),
                    formatCurrency(entry.balance)
                ];
            });
            drawReportSection('Todos los movimientos', ledgerColumns, ledgerReportRows, 'No hay movimientos que coincidan con el año seleccionado.');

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
            doc.save('Informe_Recibos_' + safeUsername + '_' + dateForFilename + '.pdf');
        }).catch(function (error) {
            window.alert(error.message || 'No se pudo generar el reporte PDF.');
        }).finally(function () {
            reportButton.disabled = false;
        });
    }

    function prepareData(payload) {
        movementRows = Array.isArray(payload.movimientos) ? payload.movimientos : [];
        allocations = Array.isArray(payload.asignaciones) ? payload.asignaciones : [];
        receiptRows = movementRows.filter(function (movement) { return movement.tipo === 'recibo'; });
        receiptById = new Map(receiptRows.map(function (receipt) { return [String(receipt.id_movimiento), receipt]; }));
        balanceByReceipt = new Map();
        allocationsByPayment = new Map();

        allocations.forEach(function (allocation) {
            var receiptId = String(allocation.id_recibo);
            balanceByReceipt.set(receiptId, (balanceByReceipt.get(receiptId) || 0) + amount(allocation.importe_asignado));
            var paymentId = String(allocation.id_pago);
            if (!allocationsByPayment.has(paymentId)) allocationsByPayment.set(paymentId, []);
            allocationsByPayment.get(paymentId).push(allocation);
        });
        populateYearFilter(receiptYearFilter, receiptRows);
        populateYearFilter(ledgerYearFilter, movementRows);
    }

    async function loadReceipts() {
        try {
            var response = await fetch('/api/pro/gestoria-receipts', {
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
            if (!response.ok) throw new Error(payload.error || 'No se pudieron cargar los recibos.');

            prepareData(payload);
            loadingPanel.classList.add('hidden');
            if (!movementRows.length) {
                emptyPanel.classList.remove('hidden');
                return;
            }
            document.getElementById('client-caption').textContent = 'Consulta de recibos y pagos aplicados.';
            dashboard.classList.remove('hidden');
            dashboard.classList.add('flex');
            renderSummary();
            renderReceipts();
            renderLedger();
        } catch (error) {
            loadingPanel.classList.add('hidden');
            errorPanel.textContent = error.message || 'No se pudo cargar la información de recibos.';
            errorPanel.classList.remove('hidden');
        }
    }

    statusFilter.addEventListener('change', renderReceipts);
    receiptYearFilter.addEventListener('change', renderReceipts);
    ledgerYearFilter.addEventListener('change', renderLedger);
    reportButton.addEventListener('click', generateReport);
    logoutButton.addEventListener('click', async function () {
        logoutButton.disabled = true;
        try {
            await fetch('/api/cliente/logout', { method: 'POST', credentials: 'same-origin' });
        } finally {
            window.location.replace('../Area-cliente-login.html');
        }
    });

    loadReceipts();
})();
