# Pruebas

- `npm run lint` verifica el código y falla ante advertencias.
- `npm run typecheck` genera tipos de rutas y valida TypeScript estricto.
- `npm test` ejecuta Vitest. Cubre exactitud monetaria, período local, indicadores, firmas de recuperación y permisos de demo, lectura de planillas, fechas, mapeo y notas de crédito.
- `npx playwright install chromium` instala el navegador de pruebas. `npm run test:e2e` arranca o reutiliza el servidor local de demo en el puerto 3107. Usá un puerto libre y evitá que otro proyecto ocupe ese puerto. Los archivos de prueba son sintéticos.
- `supabase/tests/run-postgres.sh` inicia un PostgreSQL aislado y aplica las migraciones sobre esquemas simulados de Auth y Storage. Prueba identidades, separación entre organizaciones, roles, integridad, bitácora, cierre, importación y reglas de imputación. Requiere las herramientas de PostgreSQL en el PATH.
- Los recorridos del onboarding prueban reanudación, avance real de una tarea, apertura de un comprobante y descarga e importación de un CSV. Uno genera un HTML portable independiente y completa el circuito con las solicitudes de red deshabilitadas.
- Para repetir los recorridos en WebKit, ejecutá `npx playwright install webkit` y `npm run test:e2e -- --browser=webkit`. La cobertura responsive usa tamaños de tablet y móvil.
- `npm run build` compila el proyecto con el flujo de producción de Next.js.

## Validación del entorno conectado

Creá dos organizaciones de prueba y miembros con diferentes roles. Comprobá acceso propio, rechazo de operaciones cruzadas, ingreso desde HTTPS, cookies renovadas, cierre de sesión, entrega del correo de recuperación y vencimiento del enlace firmado de Storage. Subí un documento sintético, verificá descarga autorizada y confirmá que otro estudio carece de acceso. Registrá el resultado en el tracker.

Para admitir archivos de ARCA, Comafi y Xubio, repetí con muestras no sensibles, contrastá totales y saldos con el sistema de origen y documentá la versión del formato. En iPad físico comprobá navegación, fecha/período, carga desde Archivos, lectura y descarga.

## Control mensual e IVA preliminar

Se agregaron cuatro pruebas unitarias de aislamiento por estudio/empresa/período, crédito indefinido frente a cero, notas de crédito, exclusión de otras monedas, centavos grandes y CSV con fórmulas neutralizadas. La suite completa pasa 42 pruebas. Dos recorridos nuevos en Chromium verifican agregado/persistencia de TEM, descarga IVA, consulta móvil, período cerrado y período sin iniciar; pasan junto con cuatro recorridos existentes del workspace. Builds Next.js y portable aprobados; revisión visual del portable en escritorio y 390 px. Integraciones ARCA/Xubio y entorno Supabase real quedan fuera de esta validación.

## Libro operativo (26/11/2026)

54 pruebas unitarias aprobadas, incluyendo saldos con notas de crédito y pagos parciales, sobrepagos, alcance, signos conciliatorios, transferencias entre dos cuentas, amortización y residual, flujo frente a devengado, IVA no computable, modelo Xubio BIFF8, aperturas importadas y saldos por cuenta bancaria. Se ejecutaron las migraciones y las pruebas anteriores de RLS más `operating-book.sql` en un PostgreSQL local embebido con Auth/Storage simulados. Se verificaron rechazo de cuentas cruzadas, duplicados, fechas fuera del mes, sobrepagos, escritura viewer, lectura de terceros, asientos desbalanceados, cuotas repetidas y cambios en meses cerrados.

Pasaron 10 recorridos únicos en Chromium: cuatro del libro (alta manual, TEM/pago parcial/conciliación/exportación, amortización en iPad e importación de apertura con original) más seis de regresión del workspace y calendario. Revisión visual de demo a 820 px. ESLint, TypeScript, Next.js y demo portable se verifican antes de publicar. Supabase real y aceptación del XLS dentro de Xubio requieren comprobación posterior.

## Inicio por empresas

Dos recorridos nuevos comprueban el inicio sin indicadores ni herramientas globales, la entrada por empresa, el enlace directo a una pestaña contable, el cambio de empresa, la recarga y las pantallas de 820/390 px. Los recorridos del workspace y del tutorial se adaptaron a la portada de Empresas. Al persistir pestañas en la URL, los tests esperan la pestaña seleccionada y el paso visible antes de continuar. Se verificaron los 21 recorridos únicos en Chromium (los nueve de navegación/libro/tutorial pasaron en la repetición posterior a esos ajustes), junto con 54 pruebas unitarias, tipos, lint y builds. Esta entrega modifica navegación y presentación; no cambia el esquema de Supabase.

## Adaptadores nativos y PDF Comafi

63 pruebas unitarias aprobadas. Se agregaron casos sintéticos de Xubio con códigos ausentes y subtipo bancario, ARCA con título/CUIT/IVA, y Comafi sin movimientos, saldos incoherentes, duplicados, movimientos y avisos rechazados. Siete recorridos únicos de navegador aprobados: preparación, dos importadores existentes, importación nativa con rechazo de CUIT ajeno y confirmación válida, PDF en tablet, PDF portable sin red y tutorial portable. Se corrigió un selector de alert ambiguo en el test de tablet; los dos recorridos PDF pasaron tras el ajuste. Se verificaron lint, tipos, build de producción y demo portable; el empaquetado IIFE informa advertencias import.meta de la dependencia PDF en rutas opcionales, y el PDF de texto fue probado sin conexión.

Validación privada de muestras de noviembre de 2026: plan Xubio 155 filas/0 errores, ARCA recibidos tres filas de octubre/0 errores, Comafi tres cuentas sin movimientos con saldos iguales. Las muestras no se conservaron en el repositorio ni se cargaron en la base publicada. No se verificó aceptación de archivos dentro de Xubio ni extracción de renglones bancarios con cargos efectivos. No cambió SQL.

## Comafi con movimientos

66 pruebas unitarias y cuatro recorridos Chromium aprobados. Se cubren columnas geométricas, referencias/importes en segundo renglón, categorías, créditos/reversos, saldos intermedios y finales, fechas, ausencia de columnas/montos, CSV seguro, mes distinto, corrección de categoría que invalida revisión, hash del PDF, guardado del original y papel, contenido CSV conservado tras recarga y separación de empresas. La demo portable se recompila y lee PDF de texto sin red. El recorrido de preparación previo también pasa. Lint, tipos y build Next.js aprobados; sin cambios SQL.

Validación privada adicional: septiembre con 22 movimientos y octubre sin actividad. Un segundo lector (Poppler) recuperó los mismos 22 importes y totales de débitos/créditos. No hay documentos reales en fixtures, demos ni Git. Todavía no se probó guardado con una sesión Supabase de producción, PDF escaneado, compatibilidad universal con otras variantes Comafi, retenciones/IIBB reales o aceptación de asientos en Xubio. El papel no contabiliza ni determina crédito fiscal.

## Persistencia al regresar al inicio

71 pruebas unitarias y siete recorridos Chromium aprobados. Las acciones Supabase se prueban con dobles de acceso/Storage/RPC para verificar que una subida/importación/cambio exitoso invalida /[section] antes de devolver éxito y un fallo no lo hace. No reemplaza una prueba con sesión y datos de Supabase de producción. El recorrido de compras confirma, vuelve al inicio, reabre Preparación, recarga y verifica el comprobante y su original en el historial. El bancario guarda, sale al inicio, reabre el original privado, recupera la clasificación revisada, corrige, guarda otra revisión y la recupera tras recarga sin duplicar el PDF. También se verifican separación de empresas y descarga de papeles. Los tests de recuperación rechazan CUIT, hash o importes distintos del PDF.

Build Next.js, lint y tipos aprobados; la prueba portable recompila la demo y verifica lectura sin red. No cambió SQL. Los fixtures son sintéticos. No se consultaron registros reales de la persona usuaria ni se certificó su recuperación; se corrigieron la invalidación de vistas y la reanudación del trabajo guardado.

## Plan único por empresa

72 pruebas unitarias y diez recorridos únicos en Chromium aprobados. El caso nuevo de tablet importa el plan desde la sección propia con un mes no iniciado en la URL, consulta otro mes, modifica el nombre de una cuenta, recarga, abre el circuito mensual que empieza por compras, reintenta el mismo archivo y verifica que no duplica cuenta/original ni sobreescribe la edición. Comprueba aislamiento por empresa. El primer selector también encontraba la vista previa; se restringió a Plan permanente y el caso pasó. Los nueve de regresión de inicio, preparación, ARCA, Xubio y PDF también pasaron. El contrato de acción conectada comprueba deduplicación por company_id/SHA en lugar de period_id, sin otra subida o RPC si el archivo ya existe.

Tipos, lint, build Next.js y demo portable verificados. Sin cambios SQL; no se ejecutó un reinicio ni se inspeccionaron registros reales de VigIA. El plan existente no se borra y los nombres/códigos/referencias originales se conservan. Se documentó el requisito heredado de un período abierto para archivar originales de importaciones; la administración individual de cuentas es por empresa.

## Auditoría mensual de Xubio

82 pruebas unitarias aprobadas: listado manual incompleto, Mayor con saldo inicial y rango amplio, Sumas y Saldos con créditos negativos, aritmética y filtros inconsistentes, nombres/códigos ambiguos, Diario balanceado, coincidencias por fecha/vector, multiplicidad, agrupaciones bancarias/de comprobantes, otra imputación de una misma salida, propuestas de comprobante/IVA/proveedor con organización y restricciones fiscales, alcance de cuentas/moneda, exclusión de IDs exportados, revisiones con huella de fuentes, límites de filas, manifiesto/hash/XLS determinista y consulta de documentos de otra empresa rechazada. Se reutilizan fixtures sintéticos; no hay archivos reales en Git o demos.

Nueve recorridos únicos web pasaron en Chromium: dos de la auditoría, dos de portada por empresa, dos bancarios web, preparación mensual y dos importadores previos. La auditoría completa se repitió a 820 px con carga de tres XLSX, controles, revisión persistida, selección, generación y lectura del XLS según modelo, guardado de lote/control y reapertura sin proponer reenvío. El listado manual sin líneas no habilita exportación. ESLint, tipos y builds Next.js/portable aprobados.

El décimo recorrido intentado (HTML portable offline) fue bloqueado por la política del navegador administrado al abrir file://, ERR_BLOCKED_BY_ADMINISTRATOR; la prueba no alcanzó el código de la app y no se evadió la restricción. Se admite PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH para usar el ejecutable disponible, conservando sus políticas. No se probó guardado con sesión Supabase de producción ni aceptación/importación dentro de Xubio; no se certificó una auditoría real con los archivos incompletos. Leer XUBIO_AUDIT.md para evidencia, alcance y límites.

## Diario nativo con múltiples meses

84 pruebas unitarias aprobadas, con dos casos nuevos de N°/Fecha/Documento/Concepto/Año/Mes: fechas Excel y cabeceras parciales conservadas; meses separados para el cruce; número repetido sin repetir concepto; detección de desbalance, cambio de fecha sin referencia y número con documento incompatible. El recorrido de exportación ahora usa un XLSX nativo sintético de tres meses y comprueba que el conteo y el cruce seleccionen solo un mes, con guardado/reapertura, XLS y exclusión del lote ya generado. Pasaron los dos recorridos de auditoría en Chromium (tablet a 820 px), lint y tipos/build. Se leyó el XLSX real en privado: ocho asientos, 32 líneas, cero errores, todos balanceados; cinco asientos y 23 líneas de septiembre. No hubo cruce integral con otras muestras ausentes del entorno ni exportación real de faltantes. Sin datos reales en Git/fixtures.

## Plan de trabajo mensual e identidad del estudio

92 pruebas unitarias aprobadas: ocho del diagnóstico cubren documentos ausentes frente a ausencia de actividad declarada, contradicciones, alcance estudio/empresa/mes, guardado de reportes, saldo inicial, comparación/proyección exacta sin confirmar importación, moneda extranjera separada, límites del libro operativo, cuota mensual/anual, personal y CSV. Cinco recorridos únicos de Chromium aprobados: portada con la nueva identidad y navegación, responsive 820/390 px, auditoría con persistencia/CSV/lote, rechazo del listado sin detalle y PDF Comafi → tabla bancaria con diferencia y USD separado a 820 px. Se revisó una captura de los controles/tablet; la tabla bancaria conserva desplazamiento horizontal. Lint, TypeScript, build Next.js y build portable aprobados; este último mantiene los avisos import.meta de unpdf. No se repitió el flujo offline bloqueado por la política del navegador, ni se afirma validación de producción/Supabase o importación en Xubio.

## Sin actividad y vencimientos habituales

98 pruebas unitarias: cinco nuevas sobre proyecciones de calendario (mes corto/bisiesto/cambio de año, fecha en mes siguiente, regla frente a excepción/baja, datos mensuales no heredados, aislamiento, historia/cierres, notas y límites) y una de servidor para validar comprobantes antes de aceptar ausencia. La prueba del servidor detectó y permitió corregir el rechazo incorrecto de una consulta vacía; pasó al repetir.

Siete recorridos únicos Chromium aprobados, incluidos dos nuevos para declaración/deshacer desde comprobantes y recurrencia completa con febrero, excepción, baja, pago histórico y aislamiento; regresiones de preparación, inicio/responsive y administración. La recurrencia pasó tras ajustar un selector de prueba que exigía una etiqueta exacta en el select de estado. Se inspeccionaron capturas del inicio rosa/lila y calendario a 820 px. No se modificó SQL ni se verificaron escrituras con una sesión de producción. Lint, tipos y builds Next.js/portable aprobados; los avisos de empaquetado PDF existentes permanecen.

## Etapa 1 del núcleo contable VIG.IA

107 pruebas unitarias aprobadas: nueve nuevas contrastan las cinco operaciones ficticias, numeración, Diario/Mayor/balance, bancos/clientes/proveedores/IVA, arrastre, naturaleza, rangos, aislamiento, cierres, agrupadoras, duplicados/idempotencia, reversión y detección de cabeceras incompletas. Los 98 casos anteriores continúan aprobados.

PostgreSQL nativo 17.12 en un clúster local descartable: aplicadas las siete migraciones desde cero, pruebas `workflows.sql`, `operating-book.sql` y `accounting-core.sql` aprobadas. La corrida verifica los cinco asientos/13 líneas y los importes publicados en la entrega. Prueba adicional con dos conexiones verifica una sola confirmación para la misma clave y números 1,2,3 para escrituras independientes concurrentes. Las restricciones de inmutabilidad/balance se prueban también con el rol de mantenimiento. Se corrigió en desarrollo la referencia al campo de un trigger compartido para cabecera/líneas; el SQL final pasó todas las comprobaciones.

Las comprobaciones adicionales verifican cierre/reapertura de ejercicio, reversión de un período cerrado, rollback de una equivalencia duplicada y snapshots de historial protegidos por permisos/RLS.

Se agregó `npm run test:db`, con pg como dependencia exclusiva de desarrollo. Requiere `ACCOUNTING_TEST_PGHOST` explícito local (socket /tmp o loopback), y opcionalmente `ACCOUNTING_TEST_PGUSER`/`ACCOUNTING_TEST_PGPORT`. Crea y elimina únicamente su base temporal propia; no admite un host remoto. El runner psql anterior también ejecuta el test nuevo. Auth/Storage administrados se sustituyen por los stubs locales existentes: falta aceptación con Supabase real.

Nueve recorridos únicos Chromium aprobados en las corridas de etapa: tres del núcleo (ejercicio, cinco altas/persistencia/reportes/CSV/reversión; propiedades del plan; base no activada sin simular disponibilidad), más seis de plan permanente/inicio/auditoría Xubio existentes. Se añadió etiqueta accesible explícita al selector de cuenta después de un fallo del primer recorrido; las tres pruebas nuevas pasaron al repetir. El recorrido del núcleo verifica también carga/vinculación de respaldo y ausencia de desbordamiento a 1440/820/390 px. Captura del balance revisada a 820 px; la grilla conserva scroll horizontal interno. Lint, tipos y builds se verifican al terminar. No se aplicó la migración a producción ni se cargaron pruebas en VIG.IA.

Se verificó además `ACCOUNTING_TEST_CORE_ONLY=1 npm run test:db`: base original de cuatro migraciones + núcleo nuevo, sin migraciones del libro operativo JSON. Pasaron las cinco operaciones, restricciones y concurrencia. La migración descargable coincide byte por byte con la versionada. La última suite completa pasa 107 pruebas; el recorrido de cinco operaciones con respaldo/reversión volvió a pasar después de indexar las líneas del motor de informes.

## Eliminación de empresas (28/11)

115 pruebas unitarias aprobadas. Ocho casos nuevos verifican ámbito y rol, huella, cargas cambiadas, protección de Diario/libro operativo, preservación de otras empresas, limpieza Storage API posterior a SQL y resultados parciales honestos. Native PostgreSQL 17.12 aplica ocho migraciones y pasa workflows, operating-book, accounting-core y company-deletion, más concurrencia del núcleo. `ACCOUNTING_TEST_DELETION_ONLY=1 npm run test:db` prueba las cuatro migraciones originales y la eliminación sin núcleo.

Siete recorridos únicos Chromium aprobados entre nueva suite y regresiones: tres de eliminación y cuatro de inicio/admin. El flujo de iPad verifica cancelar/CUIT ajeno, subir un archivo, borrado real y recarga, retiro de bytes de IndexedDB, nueva empresa con mismo CUIT y perfil Sofía Luján sin renombrar organización. Los demás prueban bloqueo con Diario/rol y reintento durable. Se ajustaron los selectores de archivo y el perfil dentro del menú móvil después de las primeras corridas. La comprobación de políticas SQL usa Storage simulado; no hubo eliminación de archivos reales ni acceso SQL de producción.

## Simplificación del trabajo mensual (28/11/2026)

115 pruebas unitarias aprobadas; ESLint y TypeScript aprobados. Se verifican 18 recorridos web Chromium únicos: company-home (2), company-accounts (1), monthly-workflow (2), native-import (1), preparation (1), xubio-audit (3), monthly-control (2), tour web (2) y workspace (4). Incluyen contador de reportes por empresa y mes, recarga, ausencia de falsos estados aprobados, cuatro accesos, despliegue del plan, exportador desde portada y navegación interna. Las suites existentes de importación, auditoría, lotes y cierre conservan sus controles.

La nueva prueba de selección de mes inicialmente recargaba antes de completarse la navegación; se agregó espera de URL y pasó junto a la nueva ruta de exportación. El test tour offline file:// continúa bloqueado por la política del navegador administrado (ERR_BLOCKED_BY_ADMINISTRATOR); no se declara verificado ni se cambió esa política. Build portable aprobado con advertencias preexistentes import.meta/unpdf. Portada y menú capturados e inspeccionados a 820 px; pruebas también a 390 px. Datos sintéticos exclusivamente, sin SQL ni aceptación con cuentas externas reales. Alcance funcional en SIMPLE_MONTHLY_WORKFLOW.md.

## Circuito impositivo y contable definido (28/11/2026)

127 pruebas unitarias en 18 archivos. Diez casos nuevos de cálculo/archivo/huella y resultados, más dos del acceso por empresa a documentos permanentes sin período: autorización previa y consulta sin filtro mensual. El cálculo independiente usa débito IVA 420, compras 210, IVA bancario 10, saldo técnico anterior 50 y créditos disponibles 80: determinado 150, a pagar 70. IIBB: base 10.000 × 3,5 % − 10 anterior − 25 retención = 315. TEM: base 10.000 × 1,25 % + ajuste 5 = 130. Sellos 8 no se computan como IVA/IIBB. Sin débito IVA conserva saldo técnico 270 y libre 80 separados. Redondeo de alícuota con cuatro decimales probado alrededor del medio centavo.

28 recorridos web Chromium únicos: book (4), party-ledger (1), fiscal-work (4), company-home (2), monthly-workflow (2), preparation (1), workspace (4), xubio-audit (3), native-import (1), company-accounts (1), monthly-usability (2), company-deletion (3). Los cuatro nuevos verifican directorio entre meses/empresas, papel revisado y propuesta de arrastre, devengo desde papel y pago parcial, cargos Comafi/vínculo sin doble IVA, y resultados/gráficos/acumulado. Se usaron únicamente datos sintéticos.

En el recorrido integrado: IVA determinado 160 con libre anterior 200 deja libre 40; IIBB 2.000 × 3,5 % determina 70. Devengar recupera 70 y su documento, el pago parcial 30 deja deuda 40. Se conservan fechas/cuentas y no se afirma presentación de DDJJ. Inicialmente el test esperaba habilitado Guardar configuración sin cambios, pero ese botón debe estar deshabilitado; se corrigió la espera al control editable. También se corrigió el acceso de TypeScript al resultado IVA opcional en una prueba. Las validaciones finales pasaron tras esas correcciones.

Capturas de papel y resultados a 820 px inspeccionadas; recorridos también a 390 px. ESLint, tipos, build Next.js y build portable aprobados (avisos import.meta/unpdf ya existentes). Sin cambios SQL, nuevas pruebas PostgreSQL ni operación con datos reales. La aceptación Auth/PostgREST/Storage reales y la activación administrativa previa del libro/núcleo no están verificadas. El circuito prepara documentos y exportaciones: no se probó una presentación real en ARCA/Rentas/municipio ni importación en Xubio. [Alcance y funcionamiento](ACCOUNTING_WORKFLOW.md).

## Cartera por CUIT y archivos con IVA 10,5 % (28/11/2026)

132 pruebas unitarias aprobadas en 19 archivos. Casos nuevos: IVA 21/10,5 en tres comprobantes sin total de IVA, varias alícuotas en una factura, bases gravadas por tasa, totales explícitos contradictorios, diferencia de un centavo, normalización compartida con el servidor y cartera centralizada por CUIT con apertura 50 + compra 100 − pago 30 = saldo 120. Un mismo CUIT cliente/proveedor mantiene dos roles; inactivar no oculta su deuda histórica ni mezcla empresas.

Trece recorridos web Chromium únicos aprobados entre ejecuciones: portfolio (1), arca-mixed-vat (2), native-import (1), company-home (2), import (2), fiscal-work (4), company-accounts (1). Se reproduce dos filas válidas de tres al asignar solo la base al 21 % y se recuperan las tres con «Usar totales de todas las alícuotas», con confirmación, recarga y compra al 10,5 % conservada. Una diferencia genuina de 0,01 sigue bloqueando casilla y botón. Cartera verifica búsqueda por CUIT con guiones, ficha/movimientos/descarga, incorporación/guardado/recarga y aislamiento. Captura sintética inspeccionada a 820 px.

El selector inicial de un test usaba getByLabel para un select con opciones; se cambió a getByRole combobox con el nombre observado. El recorrido de plan tuvo un fallo de navegación durante una ejecución; la repetición aislada con cartera pasó, sin modificación del flujo ni diagnóstico especulativo. Lint, tipos y builds aprobados. No hubo SQL ni acceso a documentos reales; el archivo concreto reportado no fue adjuntado en esta entrega. Se mantienen controles contables, y no se afirma resolver layouts no observados ni aceptar diferencias de importes.

## Tolerancia de suma final ±0,01 (28/11/2026)

136 pruebas unitarias/20 archivos aprobados; cubren ambos signos, compras/ventas/notas de crédito, conservación exacta de todos los componentes, rechazo >0,01, IVA discriminado sin tolerancia, mensaje ante restricción remota anterior y rechazo de asientos automáticos desbalanceados. Cinco recorridos web únicos aprobados entre ejecuciones: cuatro en arca-mixed-vat y nativo ARCA/CUIT. Comprueban confirmación, recarga, total original, marca de redondeo y lectura del campo IVA en el detalle. Se corrigió una expectativa que buscaba el IVA en una tabla que solo presenta el total; no se cambiaron datos para hacerla pasar.

PostgreSQL 17.12 local, nueve migraciones, todos los workflows/libro/núcleo/eliminación/concurrencia y voucher-rounding.sql aprobados. Base original + eliminación + tolerancia también aprobada. Importación RPC sintética: 121,01, 120,99, −121,01 y 121,00; neto/IVA originales conservados; reintento sin duplicados; lote con 121,02 rechazado y revertido; desglose IVA incoherente y viewer rechazados. Archivo público/migración idénticos, runner shell con sintaxis válida. Sin SQL remoto, claves administrativas ni datos reales. [Activación y alcance](ROUNDING_TOLERANCE.md).

## Exclusión de facturas · 28/11/2026

139 pruebas unitarias aprobadas (21 archivos). La exclusión usa números de fila originales y se valida en servidor y navegador; se probaron compras/ventas, errores restantes, filas inexistentes/repetidas, plan sin exclusiones, selección vacía, conservación literal del original y CSV de decisión. Identidad estable al reordenar las exclusiones y distinta para otra selección.

Siete recorridos Chromium únicos aprobados entre ejecuciones. El nuevo caso a 820 px excluye la fila inválida, la restaura, exige revisión nuevamente, confirma dos facturas, recarga y descarga el registro, repite la misma selección sin duplicar y carga manualmente la tercera. Otro caso bloquea todas excluidas y reinicia la selección al cambiar archivo. Se conservaron cuatro recorridos de IVA y el control de CUIT/ARCA. El primer intento no lanzó el navegador por caché ausente; se usó `/usr/bin/chromium`. Se corrigió el selector previo de proveedor por rol de celda visible porque el texto también existe en la tabla de selección cerrada; los casos finales pasaron. Lint/tipos/build Next.js/portable aprobados. Sin cambio SQL ni prueba contra Supabase real; los respaldos previos a una confirmación fallida pueden quedar archivados, sin anunciar éxito ni crear comprobantes parcialmente.

## Aceptación Vig.IA octubre — primera entrega

147 pruebas unitarias en 25 archivos aprobadas. Nuevas verificaciones de propuestas originales con cuenta/criterio de centavo, rechazo de alteración/agrupadoras, saldo de proveedores tras pagos, préstamos de socios, motor común Diario/Mayor/Balance, parámetros fiscales y vigencia/reapertura, relevamiento Portal/formatos 325 y 84/IVA/base/alcances, reglas bancarias y confirmación Xubio por coincidencias/cantidad/totales antes/después. Lint, TypeScript y builds Next.js/portable aprobados. Portable mantiene avisos import.meta/unpdf preexistentes.

24 recorridos funcionales Chromium únicos aprobados entre ejecuciones: 22 de importación ARCA/exclusiones/CUIT, libro, fiscal, auditoría Xubio y cuatro casos de aceptación; se agregan cierre/reapertura y deduplicación de PDF incluso renombrado. Caso octubre completo: carga tres compras y reintento, revisión de cuenta/IVA, tres asientos con centavo sin alterar fuente, recarga, libros balanceados, PDF sin movimientos, relevamiento del portal con dos coincidencias y una faltante, lote TXT archivado y descargas separadas para iPad. Variante: pagos 40+20 a proveedor, débito agrupado de 60, protección de socio sin respaldo. Reglas bancarias persisten por empresa y retiran aprobación al aplicar. Xubio genera XLS, conserva/reutiliza lote, carga reportes actualizados y verifica importación por cantidades/totales, con confirmación recuperada al recargar. Capturas de Mes de trabajo y Portal IVA a 820 px inspeccionadas.

Configuración de producción separada: `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e -- --config=playwright.production.config.ts`. Siete comprobaciones aprobadas sobre build compilado: seis rutas privadas conducen a ingresar, incluso con SOFIA_DEMO_MODE=1 local, y los cuatro SQL públicos coinciden con los archivos del repositorio. El primer intento de ejecutar fixtures de demo en producción fue bloqueado correctamente por el acceso privado; se corrigió la configuración de pruebas, sin cambiar la protección. La prueba de redirección se verificó por navegación real: Next puede responder HTML 200 con redirección en el stream, por lo que no se presupone HTTP 307 en todos los casos.

PostgreSQL 17.12: diez migraciones, workflows, libro, núcleo, eliminación, centavo y nuevas propuestas/conciliación/socio; concurrencia y protección de confirmados aprobadas. Archivos públicos de activación ejecutados literalmente y reaplicados en base desechable sin núcleo relacional. Núcleo aislado también aprobado. No se tocó Supabase real ni se probó importación autenticada en Xubio/ARCA. Los primeros fallos de pruebas fueron selectores exactos de etiqueta con opciones y dos expectativas SQL del fixture; se corrigieron y se repitieron los casos. Los escenarios finales funcionales y de privacidad se mantienen separados. Ver [VIGIA_ACCEPTANCE.md](VIGIA_ACCEPTANCE.md).

## Trabajo sin módulos opcionales · 29/11/2026

149 pruebas unitarias en 26 archivos aprobadas, incluyendo disponibilidad cerrada ante capacidades desconocidas y destinos de auditoría accesibles. Once recorridos Chromium únicos aprobados entre ejecuciones: cuatro casos fiscales, cinco casos Vig.IA (incluido el mes sin libro) y dos nuevos casos de disponibilidad. Se comprueban importación y recarga, revisión sin propuesta no soportada, papel fiscal guardado/recuperado, reporte Xubio guardado/recuperado, directorio con cuatro comprobantes del mismo CUIT sin saldos ficticios, ruta antigua al inicio y ausencia de acciones nuevas ante versión no verificada. Captura a 820 px inspeccionada, sin desbordamiento horizontal. Datos exclusivamente sintéticos.

Durante el desarrollo se corrigió el mensaje esperado de guardado fiscal y la etiqueta accesible del botón de comprobantes. Una expectativa inicial suponía un solo comprobante; se corrigió para verificar las cuatro filas reales del mismo CUIT. Las repeticiones finales pasaron. Sin cambios SQL; no corresponde repetir migraciones PostgreSQL. No se verificó una sesión administrativa de Supabase ni una importación real autenticada en Xubio o ARCA.

Lint, TypeScript y compilaciones Next.js/portable aprobadas para esta entrega. Portable conserva los avisos preexistentes de `import.meta` en `unpdf`.

## Datos permanentes y papel completo · 29/11/2026

153 unitarias / 27 archivos aprobados. Nuevos casos verifican propuestas balanceadas con IVA 10,5 y centavo original, separación de factura/pago, rechazo de cuentas inactivas y orígenes ajenos/registrados/sin aprobar, exigencia de respaldo bancario y desdoblamiento de computabilidad parcial, y lectura del Excel completo con originales, sin actividad y observaciones.

21 recorridos Chromium únicos aprobados entre ejecuciones: 13 de fiscal/disponibilidad/Vig.IA y ocho adicionales de plan permanente, preparación y ARCA mixto. Incluyen importación/carga manual/exclusiones, confirmación sin compras/ventas, banco, IVA sin duplicación, plan entre meses y edición sin período seleccionado, fechas guardadas y recargadas desde configuración, navegación iPad sin bloque superior, fuentes/alícuotas, descarga XLSX y recuperación de propuestas sin libro opcional. Captura del papel a 820 px inspeccionada; se retiraron identificadores internos visibles de los campos nuevos para usar etiquetas de la operación.

Una ejecución del recorrido anterior de importación no completó la navegación a comprobantes en el servidor de desarrollo. Se agregó la espera explícita por URL y se repitió junto al papel y las pruebas fiscales; los ocho recorridos finales de esa ejecución pasaron. No se presume resuelta una causa de producción no observada. El resto de recorridos pasó en sus ejecuciones finales. Sin SQL, por lo que no hubo cambios que verificar con PostgreSQL; tampoco hubo conexión administrativa a Supabase ni presentación/importación real autenticada en ARCA/Xubio. Las propuestas son documentos de trabajo, no asientos confirmados.

Lint, TypeScript y builds de producción Next.js/portable aprobados. Portable conserva avisos preexistentes de import.meta/unpdf.

## Exportación directa desde Sofía · 30/11/2026

155 pruebas unitarias en 28 archivos aprobadas. Nuevas pruebas de selección exclusiva de confirmados, balance/centavo, XLS determinista, manifiesto con alcance por empresa/mes, huellas e identidad, exclusión de lotes anteriores, rechazo de origen cambiado y agrupadoras. La salida conserva el formato BIFF8 y las columnas del exportador existente.

Diez recorridos funcionales Chromium únicos aprobados entre ejecuciones: cinco de disponibilidad/papel/salida directa y cinco de Vig.IA. El nuevo recorrido a 820 px confirma una compra desde el papel, genera y guarda XLS sin cargar reportes externos, descarga, declara importación expresamente, recarga estados y verifica que no se duplique el asiento ni vuelva a ofrecerlo. Captura de exportación iPad inspeccionada. Los recorridos previos conservan ARCA/centavo, pagos parciales, conciliación agrupada, reglas, deduplicación de PDF, plan/fechas y propuestas sin libro. Se actualizó una expectativa anterior que todavía buscaba el título de comparación en la portada; el nuevo destino es la preparación de DDJJ.

Sin SQL nuevo ni aplicación remota. No se repitieron migraciones PostgreSQL al no modificarlas. La confirmación usa el RPC previamente existente; falta verificar/habilitar sus dependencias en el Supabase real. No hay prueba de importación autenticada en Xubio ni presentación en ARCA. Los manifiestos guardados en documentos no garantizan exclusión transaccional entre exportadores concurrentes; la generación debe coordinarse. No se confunde la confirmación manual de importación con una comprobación del sistema externo.

Lint, TypeScript y builds Next.js/portable aprobados (avisos import.meta/unpdf preexistentes). Ocho comprobaciones de producción aprobadas: siete rutas privadas, incluida /exportar, y SQL públicos sin exposición de registros. Se mantiene separado el escenario funcional sintético del control de acceso de producción.

## Paso 1: auxiliar comercial desde confirmados · 30/11/2026

162 unitarias en 29 archivos aprobadas. Siete casos nuevos comprueban importación sin saldo contable, factura confirmada con centavo, pagos parciales, concordancia con Mayor y ficha, asiento manual sin CUIT y diferencia explícita, cambio posterior sin reescribir historia, retiro de asiento anulado, apertura sin ocultar movimientos anteriores, aislamiento por organización/empresa/período/moneda, anticipo antes de registrar la factura y un CUIT con ambos roles sin compensación automática. Los fixtures antiguos que esperaban deuda a partir de una importación incluyen ahora sus asientos; se conservan los resultados económicos esperados.

Nueve recorridos Chromium únicos aprobados entre ejecuciones: cinco de Vig.IA, dos de disponibilidad, cartera/directorio y el nuevo circuito completo a 820 px. Este último confirma tres compras con centavo original, registra un pago de 40, concilia su débito, comprueba saldo proveedor/Mayor de 312,49, recarga y genera/descarga un XLS de cuatro asientos; el movimiento de extracto no se exporta como otro gasto. La prueba de pagos previos a la contabilización ahora verifica anticipo de −60 y tres documentos pendientes por 352,49. La cartera sin libro conserva cuatro documentos importados al recargar.

La prueba anterior de navegación tras recargar una importación se adelantaba a la recuperación del estado local. Se agregó una espera por los cuatro comprobantes persistidos antes de pulsar el enlace; en la repetición pasó junto al circuito completo. No se afirma una corrección del navegador de producción a partir de esa observación del entorno de desarrollo. Captura iPad del flujo inspeccionada. Sin SQL ni cambios Supabase; no se ejecutaron migraciones. La validación externa autenticada en Xubio/ARCA sigue pendiente.

Lint, TypeScript, build Next.js y portable aprobados (avisos import.meta/unpdf preexistentes). Ocho controles de producción aprobados, incluyendo rutas privadas y SQL públicos sin registros. Supabase no se modificó; los asientos sintéticos se guardaron en el entorno de pruebas local, no en la empresa real.

## Paso 2: vínculos de extracto con facturas y pagos

170 unitarias/30 archivos aprobadas. Ocho casos nuevos cubren guardar propuesta sin factura contabilizada, alcance empresa/mes/PDF, pago parcial sin repetir gasto/IVA, cobro de cliente sin repetir ingreso/IVA, identidad estable, detección de reintento, moneda/fecha/sentido/saldo, sobrepago, cierre, cuenta ajena, contrapartida errónea y ambigüedad de una fila bancaria preexistente.

Seis recorridos funcionales Chromium aprobados: dos nuevos de vínculos a 820 px (guardar/recuperar sin libro; pago parcial/conciliación con una sola cancelación), dos Comafi web existentes y regresiones de IVA bancario sin duplicación y circuito contable completo/Mayor/XLS. Caso nuevo: factura 363, pago 200, saldo de proveedor 163, un asiento de factura, un pago y una fila de conciliación, con recarga verificada. Captura iPad inspeccionada. Los primeros selectores de test usaban getByLabel exacto sobre selects envueltos en etiquetas; se corrigieron a rol combobox sin cambiar la operación.

La prueba portable offline fue bloqueada por ERR_BLOCKED_BY_ADMINISTRATOR al navegar file:// en este entorno; no se deshabilitó esa política ni se afirma que pasó. Las verificaciones web se ejecutaron separadamente. La primera instalación npm no pudo usar su caché predeterminada; se completó con caché de tarea en /tmp, sin cambiar versiones ni el lockfile. Sin SQL ni cambios remotos Supabase. No se probó nueva importación autenticada en Xubio ni presentación ARCA.

Se repitieron los dos casos nuevos después de agregar el rechazo de un cobro/pago compatible preexistente de la misma contraparte, aunque su referencia sea distinta: ambos pasaron. La última ejecución unitaria mantiene 170 casos aprobados; lint y tipos aprobados.

Builds Next.js/portable aprobados; se conservan avisos preexistentes import.meta/unpdf. Ocho comprobaciones de acceso/privacidad en producción aprobadas. No hubo migraciones modificadas, por lo que no correspondió ejecutar PostgreSQL. Los permisos reales de la aplicación y la activación del libro no se modificaron.

## Ejemplo privado de IVA: Cliente A, octubre de 2026

176 pruebas unitarias en 31 archivos aprobadas, incluyendo seis nuevas: cálculo exacto con el motor existente (a pagar 28.799,99), signos de notas y totales por alícuota, copia duplicada excluida, centavo original conservado, aislamiento de estado y contenido del Excel de siete hojas. Modificar el saldo anterior en la prueba cambia el resultado calculado; no hay un total final simulado en la interfaz.

Cuatro recorridos Playwright web aprobados: dos nuevos del ejemplo (iPad 820 px, originales y duplicado, descarga, recarga, retorno y almacenamiento de la empresa sin cambios; selección de otro mes sin confundir el período fijo), y dos regresiones de datos permanentes/papel impositivo. Captura iPad inspeccionada, sin desborde horizontal. Nueve controles sobre build de producción aprobados, incluido rechazo de acceso anónimo al ejemplo. Lint, TypeScript, build Next.js y build portable aprobados; avisos import.meta/unpdf preexistentes en portable. No se repitió la navegación offline file:// bloqueada por la política del entorno.

Sin migraciones SQL, por lo que no aplica verificación PostgreSQL. Sin cambios administrativos Supabase ni uso de datos de contribuyentes reales. El ejemplo no comprueba una presentación ARCA ni una importación Xubio; no se ejecutaron esos servicios autenticados. La verificación funcional se hizo con fixtures locales y la barrera privada con la compilación de producción.

## Módulo Impuestos por empresa

176 unitarias/31 archivos aprobadas; la verificación de disponibilidad contempla el módulo real /impuestos sin libro operativo y mantiene ocultas las herramientas SQL ausentes. Lint, TypeScript y builds Next.js/portable aprobados. Diez controles de privacidad sobre build de producción aprobados, incluido /impuestos y el ejemplo privado. No hubo cambios SQL ni corresponde probar migraciones PostgreSQL.

Diez recorridos funcionales únicos aprobados entre ejecuciones: cuatro fiscales existentes (configuración permanente, cálculo/guardado/arrastre de saldos/devengamiento y pago, Comafi sin IVA duplicado y reportes), dos del ejemplo ficticio, dos del nuevo módulo y dos de navegación mensual/aislamiento. El recorrido nuevo en iPad verifica empresa → Impuestos → IVA, crédito no computable informativo sin restarlo dos veces, guardado y recuperación de saldos con respaldo, detección de fuente cambiada, otra empresa, otro mes y ausencia de empresa seleccionada. Se inspeccionaron capturas del módulo y del papel a 820 px; sin desborde horizontal.

Se corrigieron esperas de fixtures para actuar después de la recuperación/hidratación: sin ellas un clic podía coincidir con el cambio de posición de los enlaces al reemplazarse la muestra inicial. La regresión antigua de navegación esperaba cinco accesos y un plan de cuentas oculto en herramientas, y todavía exigía la comparación histórica como paso obligatorio. Se actualizó al flujo vigente de seis accesos, datos permanentes en la izquierda y exportación directa, conservando las comprobaciones de aislamiento; no se cambió la lógica de auditoría para adecuarla a esa prueba.

El papel mensual compartido conserva formato y controles existentes. En la vista individual de IVA se muestra una sola determinación; la vista completa conserva su tabla de resultados. Configuración de IIBB/TEM, prorrateos, operaciones especiales, presentación en organismos y aceptación autenticada externa siguen sujetos a revisión/validación específica. Sin datos reales ni acciones administrativas Supabase. Persisten los avisos import.meta/unpdf del portable; no se afirma navegación offline file:// ni prueba de presentación ARCA o importación Xubio.
