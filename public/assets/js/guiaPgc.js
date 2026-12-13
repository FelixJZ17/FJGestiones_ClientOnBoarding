(function () {
    'use strict';

    var examplesByCode = {
        '100': { use: 'Al inscribir una ampliación de capital dineraria efectivamente suscrita por los socios.', avoid: 'No la uses para préstamos temporales de socios: son financiación ajena y requieren la cuenta de deuda que corresponda.', entry: 'Debe: (572) Bancos 10.000,00 €\nHaber: (100) Capital social 10.000,00 €' },
        '102': { use: 'Aportación permanente del titular para financiar su empresa individual o actividad como autónomo.', avoid: 'No registres aquí ventas ni préstamos que deban reconocerse como deuda; tampoco es la cuenta para capital de una sociedad.', entry: 'Debe: (572) Bancos 2.000,00 €\nHaber: (102) Capital 2.000,00 €' },
        '112': { use: 'Aplicación a reserva legal de la parte del beneficio aprobada por la junta y exigida por la normativa societaria.', avoid: 'No la uses para reservas voluntarias ni para registrar un gasto del ejercicio.', entry: 'Debe: (129) Resultado del ejercicio 1.000,00 €\nHaber: (112) Reserva legal 1.000,00 €' },
        '113': { use: 'Dotación de reservas voluntarias con cargo al beneficio, una vez acordada su aplicación.', avoid: 'No la uses en lugar de la reserva legal (112) ni para ocultar gastos o pérdidas corrientes.', entry: 'Debe: (129) Resultado del ejercicio 3.000,00 €\nHaber: (113) Reservas voluntarias 3.000,00 €' },
        '121': { use: 'Traspaso a resultados negativos de una pérdida de un ejercicio anterior, según el acuerdo de aplicación del resultado.', avoid: 'No contabilices aquí los gastos ordinarios del año actual; se registran en las cuentas del grupo 6.', entry: 'Debe: (121) Resultados negativos de ejercicios anteriores 2.500,00 €\nHaber: (129) Resultado del ejercicio 2.500,00 €' },
        '129': { use: 'Recoge el resultado contable del ejercicio después de regularizar las cuentas de ingresos y gastos y hasta su aplicación.', avoid: 'No la uses para registrar directamente una venta, compra o pago habitual; utiliza primero la cuenta de ingreso o gasto correspondiente.', entry: 'Debe: (129) Resultado del ejercicio 3.000,00 €\nHaber: (113) Reservas voluntarias 3.000,00 €' },
        '170': { use: 'Principal pendiente de un préstamo bancario cuyo vencimiento, en la fecha de cierre, es superior a un año.', avoid: 'No mantengas aquí la parte que vence en los próximos doce meses: reclasifícala a corto plazo (520). Los intereses van separados.', entry: 'Debe: (572) Bancos 20.000,00 €\nHaber: (170) Deudas a largo plazo con entidades de crédito 20.000,00 €' },
        '173': { use: 'Deuda con el proveedor por la compra de maquinaria u otro inmovilizado, con vencimiento a más de un año.', avoid: 'No la uses para facturas de servicios ni para compras ordinarias; tampoco para la parte que ya vence a corto plazo (523).', entry: 'Debe: (213) Maquinaria 10.000,00 €\nDebe: (472) IVA soportado deducible 2.100,00 €\nHaber: (173) Proveedores de inmovilizado a largo plazo 12.100,00 €' },

        '206': { use: 'Licencia o aplicación informática adquirida que cumple los criterios de reconocimiento como inmovilizado intangible.', avoid: 'No capitalices automáticamente cuotas de acceso a software en la nube o suscripciones: normalmente se contabilizan como servicio según su devengo.', entry: 'Debe: (206) Aplicaciones informáticas 2.000,00 €\nDebe: (472) IVA soportado deducible 420,00 €\nHaber: (523) Proveedores de inmovilizado a corto plazo 2.420,00 €' },
        '210': { use: 'Compra de un terreno que la empresa controla y mantiene para su actividad; el suelo, por regla general, no se amortiza.', avoid: 'No registres aquí un edificio (211) ni obras de reparación. Separa el valor del terreno del de la construcción cuando proceda.', entry: 'Debe: (210) Terrenos y bienes naturales 80.000,00 €\nHaber: (572) Bancos 80.000,00 €' },
        '211': { use: 'Edificio adquirido o construido para uso de la empresa y reconocido como inmovilizado material.', avoid: 'No uses esta cuenta para el terreno (210) ni para reparaciones que solo mantienen el inmueble (622).', entry: 'Debe: (211) Construcciones 120.000,00 €\nHaber: (572) Bancos 120.000,00 €' },
        '213': { use: 'Máquina productiva adquirida para utilizarse de forma duradera en la actividad.', avoid: 'No registres aquí mantenimiento ordinario (622) ni mercancía comprada para revender (300/600).', entry: 'Debe: (213) Maquinaria 5.000,00 €\nDebe: (472) IVA soportado deducible 1.050,00 €\nHaber: (572) Bancos 6.050,00 €' },
        '216': { use: 'Mobiliario de oficina o de establecimiento que cumple los requisitos para reconocerse como activo.', avoid: 'No incluyas material fungible de oficina ni reparaciones del mobiliario como si fueran una adquisición de inmovilizado.', entry: 'Debe: (216) Mobiliario 1.000,00 €\nDebe: (472) IVA soportado deducible 210,00 €\nHaber: (572) Bancos 1.210,00 €' },
        '217': { use: 'Ordenadores, servidores y equipos informáticos duraderos controlados por la empresa.', avoid: 'No capitalices automáticamente una suscripción de almacenamiento o un servicio digital; tampoco consumibles de escaso valor sin vida útil plurianual.', entry: 'Debe: (217) Equipos para procesos de información 1.200,00 €\nDebe: (472) IVA soportado deducible 252,00 €\nHaber: (572) Bancos 1.452,00 €' },
        '218': { use: 'Vehículo de transporte adquirido para la actividad y controlado por la empresa, de acuerdo con su naturaleza y uso.', avoid: 'No registres aquí combustible, seguro, reparaciones ni cuotas de un arrendamiento como si fueran el precio de compra. El IVA y la afectación del vehículo se analizan aparte.', entry: 'Debe: (218) Elementos de transporte 18.000,00 €\nDebe: (472) IVA soportado deducible, si procede 3.780,00 €\nHaber: (572) Bancos 21.780,00 €' },
        '280': { use: 'Amortización acumulada del software u otro inmovilizado intangible durante su vida útil.', avoid: 'No uses 280 como gasto del periodo ni para registrar la compra del activo; el gasto periódico es 680 y la adquisición va a la cuenta del activo.', entry: 'Debe: (680) Amortización del inmovilizado intangible 400,00 €\nHaber: (280) Amortización acumulada del inmovilizado intangible 400,00 €' },
        '281': { use: 'Amortización acumulada de maquinaria, mobiliario, equipos u otro inmovilizado material.', avoid: 'No la uses para reparaciones (622) ni como sustituto de la cuenta de gasto por amortización (681).', entry: 'Debe: (681) Amortización del inmovilizado material 1.000,00 €\nHaber: (281) Amortización acumulada del inmovilizado material 1.000,00 €' },

        '300': { use: 'Existencias de bienes adquiridos para venderlos sin transformación, valoradas al cierre conforme a las normas aplicables.', avoid: 'No registres aquí cada factura de compra como gasto: las compras se anotan en 600 y el inventario se ajusta al cierre.', entry: 'Debe: (300) Mercaderías 2.000,00 €\nHaber: (610) Variación de existencias de mercaderías 2.000,00 €' },
        '310': { use: 'Existencias de materias primas almacenadas para incorporarlas a un proceso productivo.', avoid: 'No la uses para productos terminados para la venta (350) ni para contabilizar la factura de compra del material (601).', entry: 'Debe: (310) Materias primas 1.500,00 €\nHaber: (611) Variación de existencias de materias primas 1.500,00 €' },
        '326': { use: 'Existencias de cubiertas o envolturas, normalmente no recuperables, destinadas a proteger productos durante el transporte.', avoid: 'No la uses para envases vendidos junto con el producto (327), material de oficina (328) o embalajes que por su uso y duración sean inmovilizado.', entry: 'Debe: (326) Embalajes 300,00 €\nHaber: (612) Variación de existencias de otros aprovisionamientos 300,00 €' },
        '327': { use: 'Existencias de recipientes o vasijas que normalmente se venden junto con el producto que contienen, como botellas de producto.', avoid: 'No la uses para envolturas de transporte (326) ni para envases retornables adeudados al proveedor, que requieren el tratamiento de la cuenta correspondiente.', entry: 'Debe: (327) Envases 250,00 €\nHaber: (612) Variación de existencias de otros aprovisionamientos 250,00 €' },
        '328': { use: 'Material de oficina almacenado al cierre si la empresa aplica el criterio de reconocerlo como existencia.', avoid: 'No la uses si, conforme al criterio aplicado por la empresa, el material adquirido se consume y se lleva directamente a gasto (por ejemplo, 629).', entry: 'Debe: (328) Material de oficina 150,00 €\nHaber: (612) Variación de existencias de otros aprovisionamientos 150,00 €' },

        '400': { use: 'Deuda pendiente con un proveedor por mercancías, materias primas u otras compras ordinarias.', avoid: 'No uses 400 para servicios profesionales o suministros facturados como servicios (410), ni para inmovilizado (523/173).', entry: 'Debe: (600) Compras de mercaderías 1.000,00 €\nDebe: (472) IVA soportado deducible 210,00 €\nHaber: (400) Proveedores 1.210,00 €' },
        '407': { use: 'Pago a un proveedor antes de recibir las mercancías o el servicio; el anticipo es un derecho frente al proveedor.', avoid: 'No la uses para facturas de bienes ya recibidos (400), ni para anticipos pagados a trabajadores (460).', entry: 'Debe: (407) Anticipos a proveedores 500,00 €\nDebe: (472) IVA soportado del anticipo, si procede 105,00 €\nHaber: (572) Bancos 605,00 €' },
        '410': { use: 'Deuda pendiente por servicios recibidos, como una factura de asesoría, alquiler o suministro.', avoid: 'No la uses para compras ordinarias de mercancías (400) ni para el precio aplazado de un inmovilizado (523/173).', entry: 'Debe: (623) Servicios de profesionales independientes 1.000,00 €\nDebe: (472) IVA soportado deducible 210,00 €\nHaber: (410) Acreedores por prestaciones de servicios 1.210,00 €' },
        '430': { use: 'Derecho de cobro por ventas de bienes o prestaciones de servicios propias de la actividad.', avoid: 'No la uses para dinero ya cobrado (572/570), anticipos antes de prestar el servicio (438) o créditos que no procedan de clientes.', entry: 'Debe: (430) Clientes 1.210,00 €\nHaber: (700) Ventas de mercaderías 1.000,00 €\nHaber: (477) IVA repercutido 210,00 €' },
        '436': { use: 'Reclasificación de un saldo de cliente cuando existan indicios objetivos de que puede resultar incobrable.', avoid: 'No la uses solo porque una factura esté vencida unos días ni como sustituto automático de la evaluación y registro del deterioro.', entry: 'Debe: (436) Clientes de dudoso cobro 1.210,00 €\nHaber: (430) Clientes 1.210,00 €' },
        '438': { use: 'Importe cobrado de un cliente antes de entregar el bien o prestar el servicio; registra también el IVA del anticipo si se devenga.', avoid: 'No la uses para una factura ya devengada y pendiente de cobro (430) ni para anticipos pagados a proveedores (407).', entry: 'Debe: (572) Bancos 605,00 €\nHaber: (438) Anticipos de clientes 500,00 €\nHaber: (477) IVA repercutido del anticipo 105,00 €' },
        '440': { use: 'Crédito a corto plazo frente a un tercero que no nace de la venta habitual a clientes; por ejemplo, una indemnización reconocida pendiente de cobro.', avoid: 'No la uses para ventas habituales (430) ni para importes cuya existencia o derecho de cobro aún no esté acreditado.', entry: 'Debe: (440) Deudores 1.000,00 €\nHaber: (778) Ingresos excepcionales 1.000,00 €' },
        '460': { use: 'Anticipo de nómina entregado a una persona trabajadora y pendiente de descontar en su liquidación.', avoid: 'No la uses para registrar el salario devengado (640) ni un préstamo a largo plazo al trabajador.', entry: 'Debe: (460) Anticipos de remuneraciones 300,00 €\nHaber: (572) Bancos 300,00 €' },
        '465': { use: 'Salario neto ya devengado por el personal y pendiente de pago a la fecha del asiento.', avoid: 'No la uses para cotizaciones pendientes (476) ni para retenciones de IRPF pendientes de ingresar (4751).', entry: 'Debe: (640) Sueldos y salarios 2.000,00 €\nHaber: (465) Remuneraciones pendientes de pago 1.700,00 €\nHaber: (4751) Retenciones practicadas 300,00 €' },
        '4700': { use: 'Saldo de IVA a favor de la empresa tras la liquidación, pendiente de compensación o devolución según corresponda.', avoid: 'No la uses para cada factura de IVA soportado (472) ni para la deuda por IVA a ingresar (4750).', entry: 'Debe: (477) IVA repercutido 1.000,00 €\nDebe: (4700) Hacienda Pública, deudora por IVA 500,00 €\nHaber: (472) IVA soportado 1.500,00 €' },
        '472': { use: 'Cuota de IVA soportada en una compra o servicio con derecho a deducción, cumpliendo los requisitos legales y documentales.', avoid: 'No deduzcas automáticamente IVA no deducible, no afecto o sin justificante válido; esa cuota puede formar parte del coste o gasto.', entry: 'Debe: (600) Compras de mercaderías 1.000,00 €\nDebe: (472) IVA soportado deducible 210,00 €\nHaber: (400) Proveedores 1.210,00 €' },
        '473': { use: 'Retenciones soportadas o pagos a cuenta del impuesto que se compensarán en la liquidación correspondiente.', avoid: 'No la uses para el IVA soportado (472) ni para retenciones practicadas a trabajadores o profesionales, que son deuda (4751).', entry: 'Debe: (572) Bancos 81,00 €\nDebe: (473) Retenciones y pagos a cuenta 19,00 €\nHaber: (769) Otros ingresos financieros 100,00 €' },
        '474': { use: 'Activo por impuesto diferido cuando exista una diferencia temporaria deducible o crédito fiscal y sea probable su aprovechamiento, conforme al PGC.', avoid: 'No la uses para pedir una devolución inmediata ni para registrar cualquier pérdida fiscal sin analizar la probabilidad de beneficios futuros.', entry: 'Debe: (4745) Crédito por pérdidas a compensar 2.500,00 €\nHaber: (6301) Impuesto diferido 2.500,00 €' },
        '4750': { use: 'Deuda por IVA resultante de la liquidación periódica, pendiente de ingreso en Hacienda.', avoid: 'No la uses para la deuda de retenciones (4751), el Impuesto sobre Sociedades (4752) o la cuota de IVA de una factura concreta (477).', entry: 'Debe: (472) IVA soportado 1.000,00 €\nHaber: (477) IVA repercutido 1.500,00 €\nHaber: (4750) Hacienda Pública, acreedora por IVA 500,00 €' },
        '4751': { use: 'Importes retenidos a trabajadores o profesionales y pendientes de ingresar a Hacienda.', avoid: 'No la uses para la cuota propia de Impuesto sobre Sociedades (4752) ni para cotizaciones sociales (476).', entry: 'Debe: (640) Sueldos y salarios 2.000,00 €\nHaber: (465) Remuneración neta pendiente 1.700,00 €\nHaber: (4751) Retenciones practicadas 300,00 €' },
        '4752': { use: 'Cuota corriente del Impuesto sobre Sociedades devengada y pendiente de pago, después de calcular la liquidación.', avoid: 'No la uses para IVA, retenciones ni para impuestos personales del empresario individual.', entry: 'Debe: (6300) Impuesto corriente 2.000,00 €\nHaber: (4752) Hacienda Pública, acreedora por Impuesto sobre Sociedades 2.000,00 €' },
        '476': { use: 'Cotizaciones sociales devengadas pendientes de ingreso, tanto la parte empresarial como la retenida al trabajador.', avoid: 'No la uses para retenciones de IRPF (4751) ni para registrar como gasto empresarial la parte del trabajador: se descuenta de su salario bruto.', entry: 'Debe: (642) Seguridad Social a cargo de la empresa 600,00 €\nHaber: (476) Organismos de la Seguridad Social, acreedores 600,00 €' },
        '477': { use: 'IVA repercutido al cliente en una operación sujeta y no exenta, incluido el IVA devengado por anticipos cuando proceda.', avoid: 'No la uses para IVA soportado de compras (472) ni para contabilizar ingresos que no estén sujetos a IVA.', entry: 'Debe: (430) Clientes 1.210,00 €\nHaber: (705) Prestaciones de servicios 1.000,00 €\nHaber: (477) IVA repercutido 210,00 €' },
        '480': { use: 'Parte de un gasto ya pagado o contabilizado que corresponde a un periodo futuro, como la prima anual de seguro no consumida al cierre.', avoid: 'No la uses para facturas pendientes de pago ni para gastos ya devengados en el ejercicio.', entry: 'Debe: (480) Gastos anticipados 900,00 €\nHaber: (625) Primas de seguros 900,00 €' },
        '485': { use: 'Ingreso cobrado o registrado en este ejercicio que corresponde a servicios o periodos futuros, por aplicación del devengo.', avoid: 'No la uses para una factura ya ganada en el ejercicio ni para un anticipo que todavía no cumpla el criterio de ingreso.', entry: 'Debe: (752) Ingresos por arrendamientos 900,00 €\nHaber: (485) Ingresos anticipados 900,00 €' },

        '520': { use: 'Deuda bancaria cuyo vencimiento es a corto plazo, incluido un préstamo nuevo que vence dentro de los próximos doce meses.', avoid: 'No la uses para la parte del préstamo que vence a largo plazo (170) ni para los intereses devengados (662).', entry: 'Debe: (572) Bancos 5.000,00 €\nHaber: (520) Deudas a corto plazo con entidades de crédito 5.000,00 €' },
        '523': { use: 'Deuda por compra de inmovilizado cuyo vencimiento es a corto plazo.', avoid: 'No la uses para compras de mercancías (400), servicios (410) ni la parte a largo plazo de la deuda (173).', entry: 'Debe: (213) Maquinaria 2.000,00 €\nDebe: (472) IVA soportado deducible 420,00 €\nHaber: (523) Proveedores de inmovilizado a corto plazo 2.420,00 €' },
        '551': { use: 'Saldo corriente documentado entre la sociedad y sus socios o administradores por pagos o cobros por cuenta de la sociedad.', avoid: 'No la uses para sustituir una ampliación de capital ni para mantener sin análisis un préstamo estable o a largo plazo.', entry: 'Debe: (629) Otros servicios pagados por el administrador 200,00 €\nHaber: (551) Cuenta corriente con socios y administradores 200,00 €' },
        '555': { use: 'Registro provisional de un ingreso bancario cuyo origen todavía no se ha podido identificar, mientras se investiga.', avoid: 'No la dejes como cuenta permanente ni la uses para ocultar un saldo conocido: reclasifícala tan pronto se identifique.', entry: 'Debe: (572) Bancos 250,00 €\nHaber: (555) Partidas pendientes de aplicación 250,00 €' },
        '570': { use: 'Efectivo en euros que realmente está en caja, incluido un cobro en metálico de una venta.', avoid: 'No la uses para cobros ingresados directamente en una cuenta bancaria (572) ni para efectivo en moneda extranjera.', entry: 'Debe: (570) Caja, euros 121,00 €\nHaber: (700) Ventas de mercaderías 100,00 €\nHaber: (477) IVA repercutido 21,00 €' },
        '572': { use: 'Saldo disponible en una cuenta bancaria a la vista denominada en euros.', avoid: 'No la uses para efectivo físico (570), depósitos a plazo o cuentas en divisas que requieran otras cuentas.', entry: 'Debe: (572) Bancos 1.210,00 €\nHaber: (430) Clientes 1.210,00 €' },

        '600': { use: 'Compra de mercaderías que la empresa adquiere para revender sin transformación.', avoid: 'No la uses para materias primas destinadas a fabricar (601), servicios (grupo 62) o activos duraderos (grupo 2).', entry: 'Debe: (600) Compras de mercaderías 1.000,00 €\nDebe: (472) IVA soportado deducible 210,00 €\nHaber: (400) Proveedores 1.210,00 €' },
        '601': { use: 'Compra de materiales que se incorporarán al proceso de fabricación o elaboración del producto.', avoid: 'No la uses para artículos comprados para su reventa directa (600) ni para suministros generales (628).', entry: 'Debe: (601) Compras de materias primas 2.000,00 €\nDebe: (472) IVA soportado deducible 420,00 €\nHaber: (400) Proveedores 2.420,00 €' },
        '606': { use: 'Descuento concedido por el proveedor específicamente por pagar antes o en condiciones de pronto pago, fuera de factura inicial.', avoid: 'No la uses para descuentos comerciales incluidos en la factura inicial (reducen la compra) ni para rappels por volumen (609).', entry: 'Debe: (400) Proveedores 121,00 €\nHaber: (606) Descuentos sobre compras por pronto pago 100,00 €\nHaber: (472) Rectificación del IVA soportado 21,00 €' },
        '608': { use: 'Devolución de mercancía comprada o ajuste similar formalizado mediante factura rectificativa.', avoid: 'No la uses para una bonificación por pagar pronto (606) ni para un descuento por volumen (609).', entry: 'Debe: (400) Proveedores 121,00 €\nHaber: (608) Devoluciones de compras 100,00 €\nHaber: (472) Rectificación del IVA soportado 21,00 €' },
        '609': { use: 'Rappel o bonificación del proveedor ligada al volumen de compras alcanzado y documentada correctamente.', avoid: 'No la uses para devoluciones de mercancía (608) ni para descuentos por pronto pago (606).', entry: 'Debe: (400) Proveedores 121,00 €\nHaber: (609) Rappels por compras 100,00 €\nHaber: (472) Rectificación del IVA soportado 21,00 €' },
        '610': { use: 'Ajuste al cierre por la variación de existencias de mercaderías entre el inventario inicial y el final.', avoid: 'No la uses para registrar la factura de compra (600) ni para variaciones de materias primas u otros aprovisionamientos (611/612).', entry: 'Debe: (610) Variación de existencias de mercaderías 500,00 €\nHaber: (300) Mercaderías 500,00 €' },
        '621': { use: 'Alquiler devengado por el uso de una oficina, local, vehículo u otro bien, de acuerdo con la naturaleza del contrato.', avoid: 'No la uses para comprar el bien ni sin analizar un arrendamiento que, por sus condiciones, deba contabilizarse como financiero.', entry: 'Debe: (621) Arrendamientos y cánones 1.000,00 €\nDebe: (472) IVA soportado deducible, si procede 210,00 €\nHaber: (410) Acreedores por prestaciones de servicios 1.210,00 €' },
        '622': { use: 'Reparación que conserva el activo en condiciones normales de funcionamiento, sin añadir capacidad o vida útil significativa.', avoid: 'No la uses para una mejora que incremente capacidad o beneficios futuros y deba incorporarse al coste del activo.', entry: 'Debe: (622) Reparaciones y conservación 500,00 €\nDebe: (472) IVA soportado deducible 105,00 €\nHaber: (410) Acreedores por prestaciones de servicios 605,00 €' },
        '623': { use: 'Factura de un abogado, asesor independiente, notario u otro profesional externo por un servicio profesional.', avoid: 'No la uses para salarios de personal contratado (640) ni para servicios que tengan una cuenta específica distinta.', entry: 'Debe: (623) Servicios de profesionales independientes 1.000,00 €\nDebe: (472) IVA soportado deducible 210,00 €\nHaber: (410) Acreedores por prestaciones de servicios 1.210,00 €' },
        '624': { use: 'Servicio de transporte contratado a un tercero, por ejemplo, el envío de productos vendidos al cliente.', avoid: 'No registres aquí transporte directamente atribuible a la adquisición de existencias o de un inmovilizado cuando deba formar parte de su coste.', entry: 'Debe: (624) Transportes 200,00 €\nDebe: (472) IVA soportado deducible 42,00 €\nHaber: (410) Acreedores por prestaciones de servicios 242,00 €' },
        '625': { use: 'Prima de seguro devengada que cubre riesgos de la actividad, como responsabilidad civil o seguro del local.', avoid: 'No la uses para servicios de reparación (622) ni para la parte de una póliza que cubra periodos futuros (480).', entry: 'Debe: (625) Primas de seguros 600,00 €\nHaber: (572) Bancos 600,00 €' },
        '626': { use: 'Comisión bancaria por mantenimiento de cuenta, cobro de recibos u otro servicio financiero bancario.', avoid: 'No la uses para los intereses de un préstamo (662) ni para registrar el principal de una deuda.', entry: 'Debe: (626) Servicios bancarios y similares 15,00 €\nHaber: (572) Bancos 15,00 €' },
        '627': { use: 'Campaña de publicidad, anuncio o acción de relaciones públicas encargada a un proveedor.', avoid: 'No la uses para comisiones bancarias (626), honorarios profesionales de otra naturaleza (623) o liberalidades sin relación acreditada con la actividad.', entry: 'Debe: (627) Publicidad, propaganda y relaciones públicas 300,00 €\nDebe: (472) IVA soportado deducible 63,00 €\nHaber: (410) Acreedores por prestaciones de servicios 363,00 €' },
        '628': { use: 'Consumo de electricidad, agua, gas u otros suministros necesarios para el funcionamiento de la actividad.', avoid: 'No la uses para mercancías o materias primas almacenables ni para servicios que tengan cuenta propia, como una reparación.', entry: 'Debe: (628) Suministros 100,00 €\nDebe: (472) IVA soportado deducible 21,00 €\nHaber: (410) Acreedores por prestaciones de servicios 121,00 €' },
        '629': { use: 'Servicios diversos necesarios para la actividad que no tienen una cuenta más específica, como una suscripción de software en la nube.', avoid: 'No la uses como cuenta genérica si la operación encaja en alquileres, reparación, profesionales, transporte, seguros o suministros.', entry: 'Debe: (629) Otros servicios 100,00 €\nDebe: (472) IVA soportado deducible 21,00 €\nHaber: (410) Acreedores por prestaciones de servicios 121,00 €' },
        '630': { use: 'Gasto corriente por Impuesto sobre Sociedades; el uso de subcuentas 6300/6301 depende de si es impuesto corriente o diferido.', avoid: 'No la uses para el IVA, retenciones o tributos locales; tampoco confundas el gasto contable con su deducibilidad fiscal.', entry: 'Debe: (6300) Impuesto corriente 2.000,00 €\nHaber: (4752) Hacienda Pública, acreedora por Impuesto sobre Sociedades 2.000,00 €' },
        '631': { use: 'Tributo distinto del Impuesto sobre Sociedades e IVA, como el IBI de un inmueble afecto a la actividad.', avoid: 'No la uses para multas o sanciones, que tienen un tratamiento contable y fiscal distinto, ni para impuestos de otras cuentas específicas.', entry: 'Debe: (631) Otros tributos 600,00 €\nHaber: (410) Acreedores por prestaciones de servicios 600,00 €' },
        '640': { use: 'Retribución bruta devengada por el trabajo del personal contratado, antes de descontar retenciones y cuota obrera.', avoid: 'No la uses para la cotización empresarial (642), honorarios de autónomos profesionales (623) ni indemnizaciones (641).', entry: 'Debe: (640) Sueldos y salarios 2.000,00 €\nHaber: (465) Remuneración neta pendiente 1.700,00 €\nHaber: (4751) Retenciones practicadas 300,00 €' },
        '641': { use: 'Indemnización devengada a favor de una persona trabajadora por extinción u otra causa laboral que corresponda.', avoid: 'No la uses para el salario ordinario (640) ni para compensaciones comerciales pagadas a clientes.', entry: 'Debe: (641) Indemnizaciones 2.000,00 €\nHaber: (465) Remuneraciones pendientes de pago 2.000,00 €' },
        '642': { use: 'Cuota de Seguridad Social que corresponde asumir a la empresa por su plantilla.', avoid: 'No la uses para la parte de cotización descontada al trabajador ni automáticamente para la cuota RETA del titular autónomo.', entry: 'Debe: (642) Seguridad Social a cargo de la empresa 600,00 €\nHaber: (476) Organismos de la Seguridad Social, acreedores 600,00 €' },
        '662': { use: 'Intereses devengados por financiación recibida, como los de un préstamo bancario.', avoid: 'No registres aquí la devolución del principal (170/520) ni comisiones por servicios bancarios (626).', entry: 'Debe: (662) Intereses de deudas 100,00 €\nHaber: (572) Bancos 100,00 €' },
        '678': { use: 'Gasto o pérdida excepcional que, por su naturaleza, no corresponde a una cuenta más específica; por ejemplo, una sanción administrativa firme.', avoid: 'No la uses para gastos corrientes ni para cambiar la naturaleza de un gasto ordinario. Las sanciones contabilizadas aquí no son fiscalmente deducibles en el Impuesto sobre Sociedades.', entry: 'Debe: (678) Gastos excepcionales 300,00 €\nHaber: (572) Bancos 300,00 €' },
        '680': { use: 'Gasto periódico por amortización de una aplicación informática o activo intangible durante su vida útil estimada.', avoid: 'No la uses para comprar software (206) ni para amortizar inmovilizado material (681).', entry: 'Debe: (680) Amortización del inmovilizado intangible 400,00 €\nHaber: (280) Amortización acumulada del inmovilizado intangible 400,00 €' },
        '681': { use: 'Gasto periódico por depreciación sistemática de maquinaria, mobiliario, equipos u otro inmovilizado material.', avoid: 'No la uses para una reparación corriente (622) ni para el precio de compra del activo.', entry: 'Debe: (681) Amortización del inmovilizado material 1.000,00 €\nHaber: (281) Amortización acumulada del inmovilizado material 1.000,00 €' },

        '700': { use: 'Venta de mercancías compradas para su reventa, cuando se devenga la operación.', avoid: 'No la uses para la venta de servicios (705), descuentos concedidos (706/709) o venta de inmovilizado.', entry: 'Debe: (430) Clientes 1.210,00 €\nHaber: (700) Ventas de mercaderías 1.000,00 €\nHaber: (477) IVA repercutido 210,00 €' },
        '705': { use: 'Ingreso devengado por un servicio que forma parte de la actividad ordinaria, como una reparación prestada a un cliente.', avoid: 'No la uses para ventas de bienes (700), alquileres (752) o servicios accesorios que deban clasificarse en otra cuenta.', entry: 'Debe: (430) Clientes 1.210,00 €\nHaber: (705) Prestaciones de servicios 1.000,00 €\nHaber: (477) IVA repercutido 210,00 €' },
        '706': { use: 'Descuento concedido al cliente por pagar antes o en condiciones de pronto pago, fuera de la factura inicial.', avoid: 'No la uses para devoluciones (708) ni bonificaciones por volumen de ventas (709).', entry: 'Debe: (706) Descuentos sobre ventas por pronto pago 100,00 €\nDebe: (477) Rectificación del IVA repercutido 21,00 €\nHaber: (430) Clientes 121,00 €' },
        '708': { use: 'Devolución de bienes vendidos o rectificación similar acordada con el cliente y documentada cuando corresponda.', avoid: 'No la uses para descuentos por pronto pago (706) ni para rappels de ventas (709).', entry: 'Debe: (708) Devoluciones de ventas 100,00 €\nDebe: (477) Rectificación del IVA repercutido 21,00 €\nHaber: (430) Clientes 121,00 €' },
        '709': { use: 'Rappel o descuento concedido al cliente al alcanzar un volumen de compras o ventas pactado.', avoid: 'No la uses para devolución de producto (708) ni descuento concedido por pronto pago (706).', entry: 'Debe: (709) Rappels sobre ventas 100,00 €\nDebe: (477) Rectificación del IVA repercutido 21,00 €\nHaber: (430) Clientes 121,00 €' },
        '740': { use: 'Subvención no reintegrable vinculada a la explotación, reconocida cuando se cumplen las condiciones contables para ello.', avoid: 'No lleves automáticamente a ingreso una ayuda solo por haber recibido el dinero; si es reintegrable o financia un activo, puede requerir otro tratamiento.', entry: 'Debe: (4708) Hacienda Pública, deudora por subvenciones concedidas 2.000,00 €\nHaber: (740) Subvenciones a la explotación 2.000,00 €' },
        '752': { use: 'Ingreso devengado por el alquiler de un bien cuando su naturaleza no exige clasificarlo como prestación principal de servicios.', avoid: 'No la uses para una actividad principal de servicios (705), rentas cobradas por periodos futuros (485) o fianzas reembolsables.', entry: 'Debe: (572) Bancos 1.020,00 €\nDebe: (473) Retención soportada, si procede 190,00 €\nHaber: (752) Ingresos por arrendamientos 1.000,00 €\nHaber: (477) IVA repercutido, si procede 210,00 €' },
        '759': { use: 'Ingreso por un servicio accesorio y diverso prestado a terceros que no encaja en la prestación principal de la empresa.', avoid: 'No la uses para la actividad ordinaria principal (705), ventas de mercancías (700) ni subvenciones (740).', entry: 'Debe: (430) Clientes 121,00 €\nHaber: (759) Ingresos por servicios diversos 100,00 €\nHaber: (477) IVA repercutido, si procede 21,00 €' },
        '769': { use: 'Ingreso financiero de naturaleza diversa para el que no exista una cuenta más específica, según el origen y condiciones.', avoid: 'No la uses para ventas o servicios ordinarios ni para intereses que deban reconocerse en una cuenta financiera específica.', entry: 'Debe: (572) Bancos 81,00 €\nDebe: (473) Retención soportada 19,00 €\nHaber: (769) Otros ingresos financieros 100,00 €' },
        '778': { use: 'Ingreso excepcional y no recurrente, como una indemnización de seguro reconocida cuando el derecho de cobro está suficientemente acreditado.', avoid: 'No la uses para ventas habituales, subvenciones de explotación o ingresos recurrentes de servicios.', entry: 'Debe: (572) Bancos 1.000,00 €\nHaber: (778) Ingresos excepcionales 1.000,00 €' }
    };

    var search = document.getElementById('pgc-search');
    var clear = document.getElementById('pgc-clear');
    var count = document.getElementById('pgc-results-count');
    var noResults = document.getElementById('pgc-no-results');
    var groups = Array.from(document.querySelectorAll('.pgc-group'));
    var rows = Array.from(document.querySelectorAll('.pgc-row'));
    var total = rows.length;

    function normalize(value) {
        return value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function parseJournalLine(line) {
        var match = line.match(/^(Debe|Haber):\s*(.*?)\s+([\d.]+,\d{2})\s*€$/);
        if (!match) {
            return { side: line.indexOf('Haber:') === 0 ? 'haber' : 'debe', account: line.replace(/^(Debe|Haber):\s*/, ''), amount: '' };
        }

        return {
            side: match[1] === 'Debe' ? 'debe' : 'haber',
            account: match[2],
            amount: match[3] + ' €'
        };
    }

    function createJournalTable(code, name, entry) {
        var lines = entry.split('\n').map(parseJournalLine);
        var wrapper = document.createElement('div');
        wrapper.className = 'mt-2 overflow-x-auto rounded-lg border border-slate-200';

        var table = document.createElement('table');
        table.className = 'w-full min-w-[34rem] border-collapse text-left text-xs';
        var caption = document.createElement('caption');
        caption.className = 'sr-only';
        caption.textContent = 'Asiento contable de ejemplo para la cuenta ' + code + ' ' + name;
        table.appendChild(caption);

        var head = document.createElement('thead');
        var headingRow = document.createElement('tr');
        headingRow.className = 'bg-navy-900 text-white';
        [
            { text: 'Registro contable · ' + code + ' ' + name, align: 'text-left' },
            { text: 'Debe', align: 'text-right' },
            { text: 'Haber', align: 'text-right' }
        ].forEach(function (item, index) {
            var th = document.createElement('th');
            th.scope = 'col';
            th.className = 'border-r border-white/15 px-3 py-2.5 font-bold last:border-r-0 ' + item.align + (index === 0 ? ' w-[58%]' : '');
            th.textContent = item.text;
            headingRow.appendChild(th);
        });
        head.appendChild(headingRow);
        table.appendChild(head);

        var body = document.createElement('tbody');
        lines.forEach(function (line) {
            var row = document.createElement('tr');
            row.className = 'border-t border-slate-200 odd:bg-white even:bg-teal-50';
            var account = document.createElement('td');
            account.className = 'border-r border-slate-200 px-3 py-2.5 font-medium text-slate-700';
            account.textContent = line.side === 'haber' ? 'a ' + line.account : line.account;
            row.appendChild(account);

            [line.side === 'debe' ? line.amount : '', line.side === 'haber' ? line.amount : ''].forEach(function (amount) {
                var cell = document.createElement('td');
                cell.className = 'whitespace-nowrap border-r border-slate-200 px-3 py-2.5 text-right font-mono text-slate-700 last:border-r-0';
                cell.textContent = amount;
                row.appendChild(cell);
            });

            body.appendChild(row);
        });
        table.appendChild(body);
        wrapper.appendChild(table);
        return wrapper;
    }

    function addExampleBlock(row) {
        var cells = row.querySelectorAll('td');
        var code = cells[0].textContent.trim();
        var name = cells[1].textContent.trim();
        var example = examplesByCode[code];

        if (!example) {
            console.error('Faltan ejemplos contables para la cuenta ' + code);
            return;
        }

        var details = document.createElement('details');
        details.className = 'mt-3 rounded-xl border border-slate-200 bg-slate-50';

        var summary = document.createElement('summary');
        summary.className = 'cursor-pointer px-3 py-2 text-xs font-bold text-teal-800 hover:text-teal-950';
        summary.textContent = 'Ver ejemplos de uso y asiento';
        details.appendChild(summary);

        var panel = document.createElement('div');
        panel.className = 'grid gap-3 border-t border-slate-200 p-3 sm:grid-cols-2';

        [
            {
                title: 'Ejemplo de uso', text: example.use,
                blockClass: 'rounded-lg border border-emerald-200 bg-emerald-50 p-3',
                iconClass: 'fa-solid fa-circle-check text-emerald-600',
                titleClass: 'text-xs font-bold text-emerald-800'
            },
            {
                title: 'Ejemplo de no uso', text: example.avoid,
                blockClass: 'rounded-lg border border-rose-200 bg-rose-50 p-3',
                iconClass: 'fa-solid fa-circle-xmark text-rose-600',
                titleClass: 'text-xs font-bold text-rose-800'
            }
        ].forEach(function (item) {
            var block = document.createElement('div');
            var heading = document.createElement('div');
            var icon = document.createElement('i');
            var title = document.createElement('h3');
            var text = document.createElement('p');
            block.className = item.blockClass;
            heading.className = 'flex items-center gap-2';
            icon.className = item.iconClass;
            icon.setAttribute('aria-hidden', 'true');
            title.className = item.titleClass;
            title.textContent = item.title;
            text.className = 'mt-1.5 text-xs leading-relaxed text-slate-700';
            text.textContent = item.text;
            heading.appendChild(icon);
            heading.appendChild(title);
            block.appendChild(heading);
            block.appendChild(text);
            panel.appendChild(block);
        });

        var journal = document.createElement('div');
        journal.className = 'rounded-lg border border-teal-200 bg-white p-3 sm:col-span-2';
        var journalTitle = document.createElement('h3');
        var journalIcon = document.createElement('i');
        var journalHeading = document.createElement('div');
        journalTitle.className = 'text-xs font-bold text-navy-900';
        journalHeading.className = 'flex items-center gap-2';
        journalIcon.className = 'fa-solid fa-book-open text-teal-700';
        journalIcon.setAttribute('aria-hidden', 'true');
        journalTitle.textContent = 'Asiento de ejemplo';
        journalHeading.appendChild(journalIcon);
        journalHeading.appendChild(journalTitle);
        journal.appendChild(journalHeading);
        journal.appendChild(createJournalTable(code, name, example.entry));
        panel.appendChild(journal);
        details.appendChild(panel);
        cells[1].appendChild(details);

        row.dataset.pgcSearch = normalize(code + ' ' + name + ' ' + example.use + ' ' + example.avoid + ' ' + example.entry);
    }

    rows.forEach(addExampleBlock);

    function filterAccounts() {
        var query = normalize(search.value.trim());
        var visible = 0;

        groups.forEach(function (group) {
            var heading = group.querySelector('h2').textContent;
            var groupRows = group.querySelectorAll('.pgc-row');
            var groupVisible = 0;

            groupRows.forEach(function (row) {
                var matches = (row.dataset.pgcSearch + ' ' + normalize(heading)).includes(query);
                row.hidden = !matches;
                if (matches) groupVisible += 1;
            });

            group.hidden = groupVisible === 0;
            visible += groupVisible;
        });

        count.textContent = 'Se muestran ' + visible + ' de ' + total + ' cuentas.';
        noResults.classList.toggle('hidden', visible !== 0);
    }

    search.addEventListener('input', filterAccounts);
    clear.addEventListener('click', function () {
        search.value = '';
        filterAccounts();
        search.focus();
    });
    filterAccounts();
}());
