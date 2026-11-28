# Circuito contable e impositivo por empresa

Entrega del 28/11/2026 conforme al orden definido por la usuaria. Alcance inicial: empresas de Tucumán, IIBB local y TEM con municipio definido por empresa. No se asumen alícuotas, exenciones ni fechas fiscales.

## Configuración permanente

**Configuración de empresa** (`/datos`) no muestra selector de mes. Reúne acceso al plan de cuentas existente, impuestos aplicables y municipio, y directorio de clientes/proveedores por CUIT. Un CUIT puede tener ambos roles, editar su nombre o inactivarse. No se crean cuentas genéricas del plan. El directorio es configuración y no un saldo contable; aperturas, comprobantes y cancelaciones siguen formando las cuentas corrientes del libro.

Importación normalizada de directorio XLS/XLSX/CSV: CUIT, Nombre, Cliente, Proveedor; los roles admiten Sí/Si/No. El modelo se descarga desde el apartado. Se agregan CUIT nuevos; no se sobreescriben existentes al importar. La compatibilidad con otros diseños de exportación de contactos de Xubio requiere una muestra; no se afirma soportar todo archivo de Xubio.

El directorio se ofrece como sugerencia de CUIT/nombre en cobros, pagos y aperturas. Seleccionar un comprobante completa contraparte, dirección y flujo; deben revisarse la fecha, la cuenta de control, la cuenta financiera y el importe efectivo. Los nombres históricos de operaciones previas no se reescriben.

## Trabajo del mes

1. **Cargar el mes:** compras/ventas ARCA, altas manuales, declaración explícita sin compras o sin ventas y resúmenes Comafi. Se conservan importaciones, originales, revisión y recuperación existentes.
2. **Papel impositivo** (`/fiscal`): recupera comprobantes y originales bancarios, conserva saldos/ajustes, discrimina tributos y permite guardar un borrador o una revisión profesional y descargar el resumen para las DDJJ.
3. **Registrar y exportar:** comprobantes, cobros/pagos y demás movimientos del libro operativo, con asientos balanceados y exportador XLS de Xubio existente. La condición contado/crédito no acredita un pago. El papel fiscal no registra otro gasto ni otro asiento por sí solo.
4. **Devengar y pagar:** obligación y pago son eventos distintos. «Devengar IVA/IIBB/TEM desde papel» requiere un papel guardado, revisado y con fuentes actuales, recupera importe neto a pagar y respaldo; deben elegirse cuentas y vencimiento. Un saldo a favor no genera deuda. La liquidación completa de cuentas fiscales debe revisarse; no se presume que el IVA sea un gasto. «Pagar» propone la deuda pendiente y su cuenta, permite pago parcial y requiere fecha/cuenta de salida. El importe pagado se descuenta una sola vez de la obligación.
5. **Conciliar y cerrar:** conserva vinculación individual por cuenta, moneda e importe, pendientes y checklist. Saldos del libro se calculan desde sus asientos disponibles; se elimina la suposición anterior de usar automáticamente la apertura del extracto como apertura del libro. Se muestran apertura/final de banco, apertura/final de libro y diferencia. Si falta apertura contable, debe registrarse con respaldo. No se hacen ajustes para forzar igualdad. No incorpora conciliación agrupada ni modifica automáticamente períodos cerrados.

**Bienes de uso** y **Resultados y rentabilidad** tienen accesos separados. Alta y cuota mensual/anual conservan el motor existente. Incorporación por compra usa el contabilizador de comprobantes, con su clave de origen para impedir duplicación. Registrar una ficha no repite su compra. Resultados distingue ingresos, costos, gastos y resultado devengado de ingresos/egresos de fondos, con barras, torta, detalle y acumulado desde enero (año calendario, sin presentarlo como ejercicio estatutario). Advierte comprobantes sin asiento y amortizaciones pendientes. No certifica integridad porque el total sea cero.

Auditoría Xubio continúa disponible como control posterior, conservando sus límites y exportador. No se unen automáticamente sus registros con el nuevo Diario relacional, ni se suman dos libros duplicando movimientos.

## Papel impositivo: reglas verificables

- Importes exactos en centavos enteros; alícuota de hasta cuatro decimales, base × porcentaje y redondeo a centavo.
- IVA usa comprobantes ARS aprobados y crédito computable explícito de compras. Débito menos crédito y ajustes, menos saldo técnico anterior, determina impuesto técnico o saldo técnico a favor. Solo el impuesto determinado se compensa con libre disponibilidad anterior y retenciones/percepciones. El saldo técnico y el de libre disponibilidad se conservan separados.
- IIBB/TEM permiten base/alícuota revisadas o ingreso de impuesto determinado para regímenes con mínimos, exenciones, múltiples actividades u otras particularidades. No se implementan esas reglas locales automáticamente. Exigen confirmación del criterio profesional; los pagos a cuenta y saldos anteriores requieren referencias.
- Se verifica cada PDF Comafi y su SHA-256, y se recupera únicamente un papel bancario compatible. PDFs duplicados idénticos no se suman otra vez; versiones diferentes de una misma cuenta quedan observadas. Un extracto sin lector compatible o de otro mes bloquea la revisión completa.
- Cada cargo relevante queda pendiente hasta elegir tratamiento. Computar exige respaldo e importe con el mismo signo y hasta el importe original. IVA bancario no se presume deducible; permite cómputo parcial explícito. IVA/percepciones/retenciones se aplican exclusivamente a su impuesto. Sellos, comisiones e impuestos a los débitos/créditos se discriminan sin descontarlos automáticamente de IVA/IIBB.
- «Ya incluido en compra» exige una compra ARS aprobada del mes y excluye el cargo del cómputo separado. La identidad y el alcance de esa factura requieren revisión; no se inventa una coincidencia por importe.
- Otros tributos de comprobantes y certificados deben discriminarse en campos de pagos a cuenta/ajustes con respaldo y confirmación de integridad. No se presume que «otros tributos» sea percepción de IVA o IIBB. Las monedas extranjeras requieren conversión fiscal revisada; no se suman directamente a ARS.
- Las fuentes deben estar completas, las compras/ventas ausentes declaradas, los comprobantes aprobados y el IVA definido. Confirmar documentación no oculta una contradicción automática. No se puede aprobar un papel con observaciones sin resolver.
- La huella de fuentes incluye versión de reglas, empresa/mes, comprobantes, declaraciones sin actividad, configuración fiscal y evidencia bancaria. Al cambiar las fuentes se retira la aprobación recuperada. Antes de guardar se vuelven a consultar respaldos/configuración.
- El traslado desde el mes anterior es una propuesta explícita desde una revisión guardada. Debe contrastarse con la DDJJ efectivamente presentada y posibles rectificativas; el botón no certifica que esa declaración haya sido presentada ni que el papel histórico continúe vigente.

## Persistencia y permisos

No se crea SQL nuevo. Se reutilizan documentos privados, RLS, control de empresa/período abierto, límites de 3 MiB y bitácora existentes. Configuración: CSV versionado por empresa, leído entre todos sus períodos. Papel fiscal: CSV versionado por empresa/mes, con parámetros, tratamientos, referencias, huella y resumen. El CSV interno de recuperación y el CSV legible de resumen cumplen funciones distintas.

Para archivar la configuración se utiliza el período abierto más reciente de esa empresa, con independencia del mes consultado. Si no existe, la app pide iniciar el primer período de respaldo; no abre/reabre meses al consultar ni exige recargar la configuración cada mes. Los archivos permanecen como historial; no se sobreescribe ni borra una revisión anterior. La consulta del archivo permanente verifica acceso a la empresa incluso cuando no hay período seleccionado.

Se comprueba el identificador de la revisión más reciente antes de escribir, y se conserva como base el recibo exacto de la escritura. No equivale a un bloqueo atómico entre múltiples operadores: deben coordinarse. Un cierre durante la operación se verifica en el servidor; no se anuncia guardado si falla la subida. Los permisos de consulta no permiten guardar.

Este directorio/documentación no modifica maestros ni asientos del núcleo relacional de la etapa 1. La activación previa del libro operativo y del núcleo en Supabase sigue siendo una condición para escribir en esos módulos cuando la base real no tenga sus migraciones. No hay conexión administrativa en esta sesión, no se ejecutó SQL remoto ni se alteraron datos reales. Configuración y papel fiscal usan el archivo existente y no requieren tablas nuevas.

## Presentaciones y alcance externo

Se prepara el papel y el resumen: no se descarga automáticamente de ARCA ni se presentan DDJJ. IVA corresponde a ARCA; IIBB local a Rentas Tucumán y TEM al municipio configurado. Conservar acuses y comprobantes. Tampoco se confirma importación en Xubio al descargar un XLS: importar y volver a comparar con reportes actualizados. No se afirma aceptación de una importación real ni auditoría de VIG.IA en producción.

## Área propia de clientes y proveedores (28/11/2026)

**Clientes y proveedores** (`/cartera`) tiene acceso visible desde la portada y el menú de la empresa. Reúne búsqueda por CUIT/nombre, filtro cliente/proveedor, apertura, comprobantes, cancelaciones y saldo hasta el período seleccionado. Utiliza `currentAccounts` y `partyLedger`, sin un motor de saldos independiente. El detalle muestra referencias, medio de pago y Debe/Haber según la naturaleza: cliente deudora y proveedor acreedora, con saldo positivo como importe por cobrar/pagar. Se exportan cartera y movimientos en CSV de trabajo.

Los CUIT ya presentes en movimientos se muestran aunque no estén en el directorio; pueden incorporarse expresamente y guardarse en el mismo archivo permanente de configuración. El área no duplica el maestro ni vuelve a pedirlo mensualmente. Un CUIT con ambos roles se presenta por separado, sin compensar su crédito/deuda. Inactivar un contacto conserva sus movimientos. «Administrar directorio permanente» permite alta, modificación e importación; sigue disponible desde Configuración para conservar el circuito previo. Los enlaces de aperturas y cobros/pagos utilizan los formularios contables existentes. Las operaciones en otras monedas quedan advertidas, sin sumarlas a saldos de la moneda de la empresa.

## Primera entrega de aceptación Vig.IA octubre

Ver [diagnóstico, activación y recorrido completo](VIGIA_ACCEPTANCE.md). La revisión individual ahora abre una propuesta con vista previa, respaldo y redondeo explícito, validada también en SQL. Se incorpora conciliación agrupada sobre pagos/cobros ya registrados, parámetros fiscales con actividad/jurisdicción/vigencia, reglas bancarias que exigen revisión, libros operativos mediante el motor compartido y pendientes con accesos directos. El XLS se genera por Auditoría Xubio y su descarga no equivale a importación confirmada. Portal IVA tiene comparación y generación de TXT para un subconjunto expresamente delimitado; permanece separado del papel fiscal. Las limitaciones de conciliación exclusivamente individual y redondeo exclusivamente manual descritas antes corresponden a la versión anterior y quedan reemplazadas cuando se activa 20261128000300.
