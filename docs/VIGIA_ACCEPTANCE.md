# Vig.IA · octubre 2026 · entrega del circuito

## Diagnóstico previo

Revisados AGENTS.md, TASKS.md, arquitectura, esquema, activación, formatos, motor, circuito fiscal, importación/archivo y auditoría Xubio. Next.js 16 / React / TypeScript; Supabase PostgreSQL + Auth + Storage privado. Nueve migraciones versionadas antes de esta entrega. El commit ac62eb3 está desplegado con estado Vercel exitoso. El escenario real (tres compras pendientes, ventas sin actividad, extracto pendiente) proviene de la observación de la usuaria; no se leyó una sesión autenticada de producción.

El bloqueo operativo depende de `20261126000100_operating_book.sql`; la frecuencia de amortización depende de `20261126000200_asset_frequency.sql`. El núcleo relacional independiente usa `20261127000100_accounting_core.sql`. El centavo de importación depende de `20261128000200_voucher_rounding_tolerance.sql`. No hay herramientas Supabase ni conexión administrativa disponible en esta sesión. Publicar en GitHub/Vercel no aplica SQL.

Ya existen: plan permanente, directorio CUIT, recibidos/emitidos/manuales y exclusiones, ausencia explícita de actividad, PDF Comafi con recuperación de clasificaciones, papel fiscal con saldos/decisiones, cuentas corrientes/cobros/pagos, devengamiento/pago separado, activos, reportes, importadores Diario/Mayor/Saldos y XLS manual Xubio con archivo e idempotencia en auditoría. No equivalen a aceptación autenticada en servicios externos.

Brechas: asiento de factura sin vista previa ni acceso individual; centavo obliga a asiento manual sin vínculo fiscal claro; dos libros sin integración automática; activación operativa sin descarga/verificación accesible; exportación directa operativa puede saltarse auditoría/historial; estados de lote descargado y confirmado no separados; no hay salida Portal IVA verificada; conciliación solo individual; parámetros fiscales locales no tienen vigencia permanente detallada. No se debe anunciar cero pendientes a partir de un Diario vacío.

## Plan

1. Diagnóstico de activación accionable y migraciones verificables, sin modificar datos reales.
2. Propuestas de factura vinculadas, vista previa y redondeo explícito con preservación de importes, controles exactos en servidor/SQL.
3. Mantener una fuente explícita de libros por circuito; pendientes por empresa/mes y accesos a resolverlos.
4. Control de lotes Xubio, conciliación y salidas fiscales con alcances verificados y estados honestos; contrastar diseños oficiales vigentes.
5. Pruebas sintéticas equivalentes a octubre, PostgreSQL para SQL, navegador/iPad, lint/tipos/build, despliegue. Registrar exactamente límites pendientes.

## Activación exacta: no volver a cargar datos

En Vercel, identificar el proyecto mediante `NEXT_PUBLIC_SUPABASE_URL`; ingresar con quien administra ese proyecto a Supabase. No enviar claves al chat. Consultar primero [verificar-activacion.sql](../public/verificar-activacion.sql). La descarga es solo lectura y muestra tabla, RPC, definición del control de centavo, frecuencia anual y control de origen exacto.

Aplicar **solo lo que falte** de esta secuencia, sobre la base original de las cuatro migraciones 20261124 ya existentes:

| Paso | Migración versionada | Descarga en la app | Verificación |
| --- | --- | --- | --- |
| 1 | `20261126000100_operating_book.sql` | `/activar-libro-operativo.sql` | `book_records`, `save_book_record` y `save_book_batch` existen |
| 2 | `20261126000200_asset_frequency.sql` | `/activar-frecuencia-bienes.sql` | La definición de `save_book_record` incluye `annual_month` |
| 3 | `20261128000200_voucher_rounding_tolerance.sql` | `/activar-tolerancia-centavo.sql` | Restricción `vouchers_total_matches_components` usa diferencia absoluta ≤0,01 |
| 4 | `20261128000300_source_proposals.sql` | `/activar-propuestas-contables.sql` | `save_book_record` usa `voucher_proposal_lines`; existe `accounting_capabilities(uuid)` |

No repetir CREATE TABLE sobre una tabla existente ni ejecutar pruebas en producción. Revisar las definiciones y el historial del proyecto con la persona administradora. Las descargas de pasos 1/2 incluyen transacción y espera de bloqueo limitada; las migraciones históricas permanecen intactas. La nueva migración 4 transacciona reemplazos de funciones, no borra ni migra registros; es reaplicable. Recargar la app con sesión autorizada: `accounting_capabilities(empresa_id)` debe devolver `operating_version=2`. El aviso permanece si no puede verificarlo.

El Diario relacional separado necesita `20261127000100_accounting_core.sql` (`/activacion-nucleo.sql`), con la [guía previa](etapa-1/ACTIVACION.md). **No es un prerrequisito del circuito operativo**. No se trasladan ni suman asientos automáticamente entre ambos libros. Para el recorrido de esta entrega usar **Registración y conciliación → Diario, Mayor y balance**, rotulado como operativo. Su fuente son los registros confirmados y usa el mismo motor de informes del núcleo mediante una proyección de lectura. La posición de consulta no se presenta como correlativo legal del nuevo Diario.

## Cambios de esta entrega

- Desde **Compras y ventas cargadas → Revisar**, elegir cuenta/IVA/aprobación; **Preparar asiento** abre respaldo y vista previa Debe/Haber. Solo cuentas activas e imputables en la interfaz, y rechazo de agrupadoras en motor/SQL. Factura y pago son distintos. Cuenta y explicación del centavo se guardan en la propuesta; PostgreSQL reconstruye las líneas esperadas desde los importes originales y exige igualdad exacta. No modifica el IVA ni el total. Asientos de origen repetido no se duplican; una revisión posterior incompatible aparece como pendiente y bloquea reexportación.
- Conciliación individual o agrupada: registrar cada pago parcial con su comprobante y cuenta de proveedor; en el débito del extracto elegir varios movimientos. Misma cuenta, moneda y suma exacta. Se rechaza reutilizar un pago en otra conciliación de esa misma cuenta; la anulación conserva historia y respeta dependencias. Una transferencia propia puede conciliarse en cada lado bancario, sin duplicar ingreso/gasto.
- Transferencias de socios: requieren documento, elección explícita capital/préstamo/reintegro y cuenta consistente. No se presume ingreso ni aporte por su descripción. Capital requiere patrimonio; préstamo pasivo; reintegros cuenta respaldada de activo/pasivo.
- **Configuración de empresa → Parámetros de IIBB y TEM**: actividad, jurisdicción, vigencia inicial/final, alícuota explícita y respaldo. No admite superposición de la misma actividad/jurisdicción. El papel exige parámetros vigentes y municipio TEM; varias actividades requieren liquidación discriminada revisada. No se ingresaron alícuotas reales de Vig.IA ni se presumió municipio. Las tasas de los tests son ilustrativas.
- Comafi reutiliza PDF y papel idénticos por huella; renombrar el PDF no cambia el original canónico ni pierde la recuperación de la revisión.
- **Banco → Reglas permanentes por concepto**: concepto exacto, moneda, sentido, categoría, cuenta sugerida e importe anterior. Guardar solo conceptos elegidos tras revisar el PDF. En otro mes recuperar/aplicar sugerencias; cambia el estado a pendiente de revisión y observa cambios de importe. La cuenta es una sugerencia visible para registrar: no genera un asiento por aplicar una regla. Archivo por empresa con versiones y verificación del original anterior antes de guardar; no se promete exclusión atómica entre operadores.
- Papel IVA distingue crédito computable y no computable de compras revisadas; mantiene retenciones, percepciones, ajustes, saldo técnico/libre y decisiones bancarias con evidencia/vínculo a factura. Un cargo ya computado en la factura no se vuelve a sumar. Devengar y pagar siguen separados. Reapertura (`periods.updated_at`) y cambios relevantes retiran vigencia de revisiones; el arrastre exige verificar nuevamente las fuentes del papel anterior. Las versiones anteriores quedan archivadas.
- **Mes de trabajo / Checklist y cierre**: cantidades reales, revisión, asientos faltantes, activación, archivos Xubio faltantes, banco/saldos/conciliación y papel. Cada pendiente conduce al módulo correspondiente. Un PDF guardado sin movimientos no se toma como apertura del Mayor ni conciliación terminada.
- Salida operativa Xubio pasa por **Auditoría Xubio**. Se conserva XLS BIFF8, vista previa de cuentas/contrapartes/circuito/totales, archivo y huellas del lote. Coincidencias y comprobantes marcados registrados quedan fuera del lote de faltantes. Estados: generado, descargado al navegador (no certifica guardado físico ni importación), y **importación confirmada contra Diario**. Esta última exige reportes guardados, coincidencias únicas para todo el lote, y diferencia exacta de cantidad y Debe antes/después. Los lotes antiguos sin estas métricas conservan su archivo y requieren verificación manual; no se fabrican confirmaciones. Fuentes/reapertura cambiadas hacen visible el estado anterior. Repetir descarga no genera asientos.

## Portal IVA: papel separado de archivos oficiales

Documentación oficial consultada el 28/11/2026:

- [IVA Simple](https://www.arca.gob.ar/iva/iva-simple/default.asp).
- [Registración, importación y modalidades](https://www.arca.gob.ar/iva/iva-simple/especificaciones-especiales.asp).
- [Diseño de registros, compras páginas 4 y 6](https://www.arca.gob.ar/iva/documentos/libro-iva-digital-diseno-registros.pdf).
- [Tablas del sistema](https://www.arca.gob.ar/iva/documentos/Libro-IVA-Digital-Tablas-del-Sistema.pdf).
- [Modelo e instrucciones Xubio](https://ayuda.xubio.com/es-ar/como-importo-asientos-contables-manuales/) y modelo descargado de `filedownload/3043`: coinciden las nueve columnas y separación cabecera/ítems. No se probó una importación en una cuenta Xubio real.

**Papel impositivo → Comparar con Portal IVA** (`/portal`). La entrada es un relevamiento explícito en plantilla propia, transcripto/adaptado y revisado por la contadora desde el portal, con confirmación de CUIT/mes/integridad incluso cuando está vacío. Se guarda el original y la revisión. **No se presenta como un lector certificado de una descarga Portal IVA ni se equipara Mis Comprobantes con lo ya registrado en ese portal**. Comparación: coincide, falta, difiere, pendiente de revisión y operaciones del portal ausentes en Sofía.

Salida inicial verificada por estructura: **compras ordinarias Factura A 001, ARS/cotización 1, una alícuota informada, neto e IVA positivos, sin otros tributos/exentos/no gravados ni diferencias de redondeo**. Valida longitud 325/84, identidad, campos, IVA contra base/tasa, crédito fiscal, codificación ANSI (subconjunto Latin-1 imprimible), orden cabecera/alícuota y CRLF. Solo se seleccionan faltantes de un relevamiento confirmado/guardado vigente. Preparar conserva un archivo de control con los registros exactos y huella del lote; botones separados descargan cada TXT desde iPad. Repetir preparación de la misma selección recupera su identidad y no crea movimientos. No se envía ni presenta F.2051.

**Pendientes por tipo de operación**: correcciones de operaciones ya existentes requieren muestra y prueba de reemplazo/ajuste en el portal; notas y signos, ventas, comprobantes B/C, otros tributos desglosados, importaciones, TURIVA y operaciones especiales necesitan muestras/validaciones específicas. IVA mixto necesita las bases originales por alícuota (el importe de IVA agregado no permite inferirlas). Un comprobante con centavo se puede contabilizar, pero el exportador Portal lo señala para revisión del caso fiscal sin cambiarlo. Estos bloqueos se muestran antes de generar archivos. El papel fiscal puede conservar los importes aunque el tipo de archivo aún no esté habilitado.

## Repetir el caso de octubre desde Sofía

1. **Empresas → Vig.IA → octubre de 2026 → Mes de trabajo**. Revisar el aviso de activación; no reimportar plan/directorio. Quien administra aplica lo faltante y verifica la versión.
2. **Cargar el mes → Compras / Ventas**: usar las compras ya guardadas, conservar ventas sin actividad y completar lo faltante manualmente. En comprobantes aprobar cuenta/IVA y preparar cada asiento con sus cuentas reales; resolver el centavo con una cuenta elegida por la contadora. No usar las cuentas o importes ficticios de tests en Vig.IA.
3. **Cargar el mes → Banco**: subir/recuperar Comafi; revisar y guardar PDF/papel, incluso sin movimientos. Consultar saldos y cargar aperturas reales si faltan, con respaldo. Registrar pagos parciales por proveedor y luego vincular individualmente o en grupo al débito bancario. Confirmar naturaleza del socio antes de registrar.
4. **Papel impositivo**: definir parámetros vigentes, tratamiento de cargos, saldos anteriores y evidencia; guardar la revisión y consultar Portal IVA por separado. Devengamiento y pago, cuando correspondan, desde Registración y conciliación → Impuestos y sueldos.
5. **Registración y conciliación → Diario, Mayor y balance**: consultar los informes operativos de las mismas líneas. Cuentas corrientes, bienes/amortizaciones y resultados conservan sus accesos.
6. **Auditoría Xubio**: cargar Diario detallado/Mayor/Sumas y Saldos del mismo alcance, revisar faltantes, descargar el lote y probar primero en empresa de prueba. Después cargar reportes actualizados y verificar cantidad/totales del lote antes de confirmar importación. En el caso real estos tres reportes siguen pendientes hasta que se aporten.
7. **Checklist y cierre**: resolver cada acceso pendiente y conservar los respaldos. Reabrir exige motivo e invalida vigencias por versión de período; las exportaciones viejas permanecen en el historial. El cierre con motivo y controles profesionales existentes no se sustituyó por un cierre automático.

## Pruebas y resultados

Fixtures íntegramente sintéticos (`acceptance.fixture.ts`), sin documentos ni CUIT reales de la empresa. Octubre: tres compras (121,00; 120,99; 110,50), netos 100 cada una, IVA 21/21/10,50 y ventas declaradas sin actividad. Tres propuestas: Debe=Haber 352,50; deuda de proveedores 352,49; IVA computable 52,50; gasto neto 299,99 incluido redondeo explícito. Variante con pagos 40+20: proveedor acumulado 292,49; ingreso por préstamo revisado 100 y banco neto 40; ingresos devengados cero. Sin repetir gasto/IVA por pagar. Variante documental separada con Comafi sin movimientos, saldos originales conservados y necesidad de respaldo de apertura contable.

PostgreSQL 17.12: diez migraciones y pruebas completas de workflows/libro/núcleo/eliminación/redondeo/propuestas, roles, cierre, aislamiento, concurrencia y reversión. Archivos públicos de activación ejecutados literalmente sobre otra base desechable con cuatro migraciones originales, sin núcleo relacional; consulta de verificación y caso contable aprobados. Reaplicación de funciones sin DML. Independencia del núcleo respecto del operativo probada con `ACCOUNTING_TEST_CORE_ONLY=1`.

Verificación unitaria y web: ver [TESTING.md](TESTING.md). Los primeros intentos de dos pruebas nuevas usaban selección exacta por texto de etiqueta que incluía los textos de las opciones; se corrigieron a rol de combobox. Un test SQL corrigió el nombre ambiguo de la variable `vat` y la excepción esperada de período cerrado; las pruebas finales pasaron. No se alteraron importes para hacerlas pasar. Durante recarga de código en pruebas de desarrollo aparecieron avisos internos de React/Next; la comprobación del build compilado respeta el bloqueo de demo en producción y verifica el acceso privado y los recursos SQL. Los recorridos funcionales sintéticos se ejecutan en el servidor de desarrollo; no se debilitó la autenticación para ejecutarlos en producción. El portable conserva avisos import.meta/unpdf preexistentes.

## Límites de aceptación

Esta es la primera entrega del circuito, no una certificación de la contabilidad real. **No se aplicó SQL remoto ni se accedió a una sesión autenticada de Vig.IA, Xubio o ARCA**. Faltan activación y aceptación Auth/PostgREST/Storage en el proyecto Supabase real, documentos/reportes del caso real, prueba de importación XLS en empresa Xubio de prueba y prueba de los TXT en Portal IVA bajo revisión de la contadora. El F.2051 queda a su cargo. No se generaron DDJJ, saldos, asientos ni tasas reales por inferencia.

Las salidas operativas y el núcleo relacional conservan fuentes identificadas; no hay sincronización automática ni suma de ambos. Otras monedas en el extracto se muestran separadas y requieren tratamiento/conversión revisado; esta entrega contable/exportadores no certifica un circuito multimoneda completo. Estados contables formales, operaciones fiscales especiales y mínimos/exenciones locales automáticos no se simulan: requieren alcance y evidencia adicionales. La conservación de versiones en archivos privados verifica la versión previa al guardar pero no sustituye una transacción entre operadores para cada papel/configuración.
