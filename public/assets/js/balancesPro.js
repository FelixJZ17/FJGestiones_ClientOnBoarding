(function () {
    'use strict';

    var sessionName = document.getElementById('client-caption');
    var loadingPanel = document.getElementById('loading-panel');
    var errorPanel = document.getElementById('error-panel');
    var emptyPanel = document.getElementById('empty-panel');
    var dashboard = document.getElementById('balance-dashboard');
    var selectorWrap = document.getElementById('period-selector-wrap');
    var periodSelector = document.getElementById('period-selector');
    var logoutButton = document.getElementById('logout-button');
    var records = [];

    var COLORS = {
        activoNoCorriente: '#2563eb',
        tesoreria: '#0f9f6e',
        deudaClientes: '#06b6d4',
        otrosActivos: '#8b5cf6',
        patrimonio: '#7c3aed',
        resultado: '#d97706',
        pasivoNoCorriente: '#e11d48',
        impuestos: '#f97316',
        socios: '#db2777',
        salarios: '#64748b',
        otrosPasivos: '#a855f7',
        proveedores: '#b45309'
    };

    function toAmount(value) {
        var amount = Number(value);
        return Number.isFinite(amount) ? amount : 0;
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(toAmount(value));
    }

    function formatRatio(value) {
        return new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + 'x';
    }

    function formatPercent(value) {
        return new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value) + '%';
    }

    function setRatioGuide(id, text) {
        document.getElementById(id).textContent = text;
    }

    function setError(message) {
        loadingPanel.classList.add('hidden');
        selectorWrap.classList.add('hidden');
        dashboard.classList.add('hidden');
        emptyPanel.classList.add('hidden');
        errorPanel.textContent = message;
        errorPanel.classList.remove('hidden');
    }

    function totalsFor(record) {
        var assets = toAmount(record.activo_no_corriente)
            + toAmount(record.tesoreria)
            + toAmount(record.deuda_clientes)
            + toAmount(record.otros_activos_corrientes);
        var currentAssets = toAmount(record.tesoreria)
            + toAmount(record.deuda_clientes)
            + toAmount(record.otros_activos_corrientes);
        var equity = toAmount(record.capital_social) + toAmount(record.resultado_ejercicio);
        var currentLiabilities = toAmount(record.deudas_impuestos)
            + toAmount(record.deudas_socios)
            + toAmount(record.salarios_pendientes)
            + toAmount(record.otros_pasivos_corto_plazo)
            + toAmount(record.deudas_proveedores);
        var liabilities = toAmount(record.pasivo_no_corriente) + currentLiabilities;
        var difference = assets - equity - liabilities;

        return {
            assets: assets,
            currentAssets: currentAssets,
            equity: equity,
            currentLiabilities: currentLiabilities,
            liabilities: liabilities,
            rightSide: equity + liabilities,
            difference: difference
        };
    }

    function addBarSegment(container, label, value, color, scale) {
        value = toAmount(value);
        if (value <= 0 || scale <= 0) return;
        var segment = document.createElement('div');
        var height = Math.max(0, Math.min(100, value / scale * 100));
        segment.style.height = height + '%';
        segment.style.width = '100%';
        segment.style.backgroundColor = color;
        segment.className = 'flex w-full shrink-0 items-center justify-center overflow-hidden whitespace-nowrap px-2 text-ellipsis text-[10px] font-bold text-white transition-all';
        segment.title = label + ': ' + formatCurrency(value);
        segment.setAttribute('aria-label', label + ': ' + formatCurrency(value));
        if (height >= 12) segment.textContent = label;
        container.appendChild(segment);
    }

    function addLegendItem(container, label, value, color) {
        var item = document.createElement('div');
        item.className = 'flex min-w-0 items-start gap-2';
        var swatch = document.createElement('span');
        swatch.className = 'mt-1 h-3 w-3 shrink-0 rounded-sm';
        swatch.style.backgroundColor = color;
        var textWrap = document.createElement('span');
        textWrap.className = 'min-w-0';
        var labelNode = document.createElement('span');
        labelNode.className = 'block text-[11px] leading-snug text-slate-500';
        labelNode.textContent = label;
        var valueNode = document.createElement('strong');
        valueNode.className = 'mt-0.5 block text-xs text-slate-800';
        valueNode.textContent = formatCurrency(value);
        textWrap.append(labelNode, valueNode);
        item.append(swatch, textWrap);
        container.appendChild(item);
    }

    function renderRecord(record) {
        var totals = totalsFor(record);
        var scale = Math.max(totals.assets, totals.rightSide, 1);
        var assetBar = document.getElementById('asset-bar');
        var liabilitiesBar = document.getElementById('equity-liabilities-bar');
        var legend = document.getElementById('balance-legend');
        assetBar.replaceChildren();
        liabilitiesBar.replaceChildren();
        legend.replaceChildren();

        addBarSegment(assetBar, 'Activo no corriente', record.activo_no_corriente, COLORS.activoNoCorriente, scale);
        addBarSegment(assetBar, 'Tesorería', record.tesoreria, COLORS.tesoreria, scale);
        addBarSegment(assetBar, 'Deuda clientes', record.deuda_clientes, COLORS.deudaClientes, scale);
        addBarSegment(assetBar, 'Otros activos corrientes', record.otros_activos_corrientes, COLORS.otrosActivos, scale);

        // El patrimonio neto se representa por su importe neto (capital + resultado).
        // Si fuese negativo, se muestra en el desglose y en la comprobación de cuadre.
        addBarSegment(liabilitiesBar, 'Patrimonio neto', totals.equity, COLORS.patrimonio, scale);
        addBarSegment(liabilitiesBar, 'Pasivo no corriente', record.pasivo_no_corriente, COLORS.pasivoNoCorriente, scale);
        addBarSegment(liabilitiesBar, 'Deudas de impuestos', record.deudas_impuestos, COLORS.impuestos, scale);
        addBarSegment(liabilitiesBar, 'Deudas con socios', record.deudas_socios, COLORS.socios, scale);
        addBarSegment(liabilitiesBar, 'Salarios pendientes', record.salarios_pendientes, COLORS.salarios, scale);
        addBarSegment(liabilitiesBar, 'Otros pasivos a corto plazo', record.otros_pasivos_corto_plazo, COLORS.otrosPasivos, scale);
        addBarSegment(liabilitiesBar, 'Deudas con proveedores', record.deudas_proveedores, COLORS.proveedores, scale);

        addLegendItem(legend, 'Activo no corriente', record.activo_no_corriente, COLORS.activoNoCorriente);
        addLegendItem(legend, 'Tesorería', record.tesoreria, COLORS.tesoreria);
        addLegendItem(legend, 'Deuda de clientes', record.deuda_clientes, COLORS.deudaClientes);
        addLegendItem(legend, 'Otros activos corrientes', record.otros_activos_corrientes, COLORS.otrosActivos);
        addLegendItem(legend, 'Capital social', record.capital_social, COLORS.patrimonio);
        addLegendItem(legend, 'Resultado del ejercicio', record.resultado_ejercicio, COLORS.resultado);
        addLegendItem(legend, 'Pasivo no corriente', record.pasivo_no_corriente, COLORS.pasivoNoCorriente);
        addLegendItem(legend, 'Deudas de impuestos', record.deudas_impuestos, COLORS.impuestos);
        addLegendItem(legend, 'Deudas con socios', record.deudas_socios, COLORS.socios);
        addLegendItem(legend, 'Salarios pendientes de pago', record.salarios_pendientes, COLORS.salarios);
        addLegendItem(legend, 'Otros pasivos a corto plazo', record.otros_pasivos_corto_plazo, COLORS.otrosPasivos);
        addLegendItem(legend, 'Deudas con proveedores', record.deudas_proveedores, COLORS.proveedores);

        document.getElementById('asset-total').textContent = formatCurrency(totals.assets);
        document.getElementById('equity-liabilities-total').textContent = formatCurrency(totals.rightSide);
        document.getElementById('kpi-assets').textContent = formatCurrency(totals.assets);
        document.getElementById('kpi-equity').textContent = formatCurrency(totals.equity);
        document.getElementById('equity-detail').textContent = 'Capital ' + formatCurrency(record.capital_social) + ' + resultado ' + formatCurrency(record.resultado_ejercicio);
        document.getElementById('kpi-current-liabilities').textContent = formatCurrency(totals.currentLiabilities);
        document.getElementById('kpi-liabilities').textContent = formatCurrency(totals.liabilities);
        document.getElementById('ratio-current').textContent = totals.currentLiabilities > 0
            ? formatRatio(totals.currentAssets / totals.currentLiabilities)
            : 'Sin pasivo corriente';
        document.getElementById('ratio-cash').textContent = totals.currentLiabilities > 0
            ? formatRatio(toAmount(record.tesoreria) / totals.currentLiabilities)
            : 'Sin pasivo corriente';
        document.getElementById('ratio-debt').textContent = totals.assets > 0
            ? formatPercent(totals.liabilities / totals.assets * 100)
            : '—';
        document.getElementById('ratio-autonomy').textContent = totals.assets > 0
            ? formatPercent(totals.equity / totals.assets * 100)
            : '—';
        var workingCapital = totals.currentAssets - totals.currentLiabilities;
        document.getElementById('working-capital').textContent = formatCurrency(workingCapital);

        if (totals.currentLiabilities > 0) {
            var currentRatio = totals.currentAssets / totals.currentLiabilities;
            var cashRatio = toAmount(record.tesoreria) / totals.currentLiabilities;
            setRatioGuide('ratio-current-guide', currentRatio >= 1
                ? 'Un ratio de ' + formatRatio(currentRatio) + ' significa que hay ' + formatCurrency(currentRatio) + ' de activo corriente por cada 1 € de obligaciones a corto plazo. En principio existe cobertura contable, pero importan los plazos de cobro y la disponibilidad real. No hay un valor ideal universal.'
                : 'Un ratio de ' + formatRatio(currentRatio) + ' significa que hay ' + formatCurrency(currentRatio) + ' de activo corriente por cada 1 € de obligaciones a corto plazo. Si vencieran todas a la vez, el activo corriente registrado no alcanzaría para cubrirlas. Revisa vencimientos y cobros previstos; el umbral depende de la actividad.');
            setRatioGuide('ratio-cash-guide', cashRatio >= 1
                ? 'La tesorería registrada cubre ' + formatCurrency(cashRatio) + ' por cada 1 € de pasivo corriente. Es cobertura inmediata; valora también la caja necesaria para operar y las fechas reales de pago.'
                : 'La tesorería registrada cubre ' + formatCurrency(cashRatio) + ' por cada 1 € de pasivo corriente. La caja por sí sola no cubriría todo el pasivo a corto plazo; los cobros pendientes y su calendario también cuentan.');
        } else {
            setRatioGuide('ratio-current-guide', 'No se calcula porque no hay pasivo corriente registrado en este trimestre. Comprueba que las partidas estén completas.');
            setRatioGuide('ratio-cash-guide', 'No se calcula porque no hay pasivo corriente registrado en este trimestre. Comprueba que las partidas estén completas.');
        }

        if (totals.assets > 0) {
            var debtRatio = totals.liabilities / totals.assets * 100;
            var autonomyRatio = totals.equity / totals.assets * 100;
            setRatioGuide('ratio-debt-guide', 'El ' + formatPercent(debtRatio) + ' del activo equivale al pasivo registrado. Un porcentaje mayor indica más financiación ajena en relación con los activos; revisa también coste, vencimientos y estabilidad de ingresos. No existe un corte universal para todos los sectores.');
            setRatioGuide('ratio-autonomy-guide', 'El patrimonio neto representa el ' + formatPercent(autonomyRatio) + ' del activo según las partidas incluidas aquí (capital social + resultado del ejercicio). Un valor mayor suele indicar más financiación propia; si es negativo, revisa las pérdidas y el balance completo.');
        } else {
            setRatioGuide('ratio-debt-guide', 'No se calcula porque el activo total es cero. Comprueba que las partidas del activo estén completas.');
            setRatioGuide('ratio-autonomy-guide', 'No se calcula porque el activo total es cero. Comprueba que las partidas del activo estén completas.');
        }

        setRatioGuide('working-capital-guide', workingCapital > 0
            ? 'El activo corriente supera al pasivo corriente en ' + formatCurrency(workingCapital) + '. Es un margen contable para atender obligaciones a corto plazo, pero su suficiencia depende del ciclo de cobros y pagos. No se compara directamente con el capital social: miden cosas distintas.'
            : (workingCapital < 0
                ? 'El pasivo corriente supera al activo corriente en ' + formatCurrency(Math.abs(workingCapital)) + '. Puede señalar presión de liquidez a corto plazo; revisa vencimientos, cobros previstos y financiación. No se compara directamente con el capital social: miden cosas distintas.'
                : 'El activo corriente y el pasivo corriente coinciden. El margen para obligaciones a corto plazo es nulo en este balance; considera las fechas de cobro y pago. No se compara directamente con el capital social: miden cosas distintas.'));
        document.getElementById('balance-period-caption').textContent = 'Ejercicio ' + record.anio + ' · ' + record.trimestre + 'º trimestre';
        document.getElementById('record-id').textContent = record.id_registro || '—';

        var balanceCheck = document.getElementById('balance-check');
        balanceCheck.replaceChildren();
        var icon = document.createElement('i');
        var isBalanced = Math.abs(totals.difference) < 0.01;
        icon.className = isBalanced ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation';
        var checkText = document.createElement('span');
        checkText.textContent = isBalanced
            ? 'Balance cuadrado'
            : 'Diferencia: ' + formatCurrency(totals.difference);
        balanceCheck.append(icon, checkText);
        balanceCheck.className = isBalanced
            ? 'inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800'
            : 'inline-flex w-fit items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900';
    }

    function populatePeriodSelector() {
        periodSelector.replaceChildren();
        records.forEach(function (record, index) {
            var option = new Option(record.anio + ' · ' + record.trimestre + 'º trimestre', String(index));
            periodSelector.add(option);
        });
        periodSelector.value = '0';
        selectorWrap.classList.remove('hidden');
    }

    async function loadBalances() {
        try {
            var response = await fetch('/api/pro/balances', {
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
            if (!response.ok) throw new Error(payload.error || 'No se pudieron cargar los balances.');

            records = Array.isArray(payload.records) ? payload.records : [];
            loadingPanel.classList.add('hidden');
            if (!records.length) {
                emptyPanel.classList.remove('hidden');
                return;
            }

            sessionName.textContent = 'Consulta privada de tus balances trimestrales.';
            populatePeriodSelector();
            renderRecord(records[0]);
            dashboard.classList.remove('hidden');
            dashboard.classList.add('flex');
        } catch (error) {
            loadingPanel.classList.add('hidden');
            errorPanel.textContent = error.message || 'No se pudo cargar la información del balance.';
            errorPanel.classList.remove('hidden');
        }
    }

    periodSelector.addEventListener('change', function () {
        var index = Number(periodSelector.value);
        if (Number.isInteger(index) && records[index]) renderRecord(records[index]);
    });

    logoutButton.addEventListener('click', async function () {
        logoutButton.disabled = true;
        try {
            await fetch('/api/cliente/logout', { method: 'POST', credentials: 'same-origin' });
        } finally {
            window.location.replace('../Area-cliente-login.html');
        }
    });

    loadBalances();
})();
