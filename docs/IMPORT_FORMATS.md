# Formatos de importación

Sofía importa comprobantes de compras, comprobantes de ventas y planes de cuentas mediante plantillas y asignación de columnas. Las plantillas CSV están disponibles en **Documentación → Importar datos**.

## Flujo

1. Seleccioná la empresa. Para compras y ventas, elegí además el período abierto. El plan se administra aparte, en **Plan de cuentas**, y se reutiliza en todos los meses.
2. Elegí el tipo de importación y cargá el archivo. Para comprobantes, elegí el separador decimal cuando el formato sea ambiguo.
3. Verificá la correspondencia entre encabezados y campos. Sofía sugiere asignaciones cuando reconoce un encabezado único. Las columnas con el mismo nombre se pueden distinguir por su posición.
4. Revisá la vista previa paginada. Los errores identifican el campo y la fila del archivo. Para corregir un valor, editá el archivo y volvé a cargarlo.
5. Confirmá la asignación y los importes. En el modo conectado, el servidor vuelve a leer el original, verifica el período y registra la importación con el archivo en almacenamiento privado.

## Archivos admitidos

| Formato | Preparación |
| --- | --- |
| CSV | UTF-8, UTF-16 con BOM o Windows-1252. Se admiten comas, punto y coma y tabulaciones como separadores. Un encabezado `sep=` de Excel puede indicar el separador. |
| XLS y XLSX | Libro con una hoja. La primera fila con datos contiene los encabezados, salvo el título reconocido de Mis Comprobantes de ARCA, cuya fila siguiente es el encabezado. Las columnas importadas requieren valores verificados, por lo que las fórmulas deben convertirse a valores antes de cargar el archivo. |
| PDF Comafi | Diseño de texto verificado con movimientos y cuentas SIN MOVIMIENTOS. Lectura por coordenadas de columnas, control de saldos, clasificación sugerida editable y papel bancario CSV. PDF escaneado y diseños distintos requieren validación adicional. |

La importación estructurada admite hasta 3 MiB, 5.000 filas de datos, 80 columnas y 2.000 caracteres por celda. El lector XLSX comprueba el tamaño de los componentes ZIP y limita el total descomprimido a 24 MiB. Para archivos XLSX comprimidos se requiere un navegador con soporte de descompresión DEFLATE, disponible en Safari para iPad desde iPadOS 16.4. Para las hojas de Excel se usa SheetJS Community Edition 0.20.3. [Opciones de lectura de SheetJS](https://docs.sheetjs.com/docs/api/parse-options/) · [Compatibilidad de descompresión de MDN](https://github.com/mdn/browser-compat-data/blob/main/api/DecompressionStream.json)

## Comprobantes

| Campo de plantilla | Contenido |
| --- | --- |
| `date` | Fecha de emisión en el mes activo. La plantilla acepta `AAAA-MM-DD`, `DD/MM/AAAA` y `AAAAMMDD`. También admite fechas reconocidas en celdas de Excel. |
| `receipt_type`, `point_of_sale`, `receipt_number` | Descripción o código de tipo con el que se identifica el comprobante, punto de venta de hasta cinco dígitos y número de hasta ocho. Usá una codificación de tipo consistente en todos los archivos. |
| `receipt_number_to` | Columna opcional para exportaciones con número desde y hasta. Si tiene un valor, debe coincidir con el número de comprobante. Se importa una fila por comprobante. |
| `counterparty_cuit`, `counterparty_name` | CUIT de 11 dígitos y denominación. En compras se exige el CUIT del emisor para distinguir proveedores. En ventas el CUIT del receptor es opcional. |
| `currency`, `exchange_rate` | Código de moneda de tres letras y cotización positiva de hasta seis decimales. Sofía reconoce `PES` como `ARS` y `DOL` como `USD`. La cotización en ARS es 1. [Códigos de moneda de ARCA](https://arca.gob.ar/libro-iva-digital/documentos/Libro-IVA-Digital-Tablas-del-Sistema.pdf) |
| `taxable`, `untaxed`, `exempt`, `vat`, `other_taxes`, `total` | Neto gravado, neto no gravado, exento, IVA total, otros tributos e importe total. Cargá cero explícito cuando el concepto corresponda a cero. Cada importe admite hasta dos decimales. |
| `vat_rate_0`, `vat_rate_2_5`, `vat_rate_5`, `vat_rate_10_5`, `vat_rate_21`, `vat_rate_27` | Desglose opcional del importe informado por alícuota. Si cargás un desglose, su suma debe coincidir con el IVA total. |

La suma de netos, exento, IVA y otros tributos admite hasta ±0,01 de diferencia con el total original, con advertencia y sin alterar importes. Requiere la [actualización de tolerancia en Supabase](ROUNDING_TOLERANCE.md). Los importes se conservan como decimales y la validación de sumas usa unidades enteras. En Excel conviene guardar como texto los importes con más dígitos significativos de los que admite la hoja. La elección del separador se aplica a celdas de texto. Las celdas numéricas se leen según su valor almacenado.

Ingresá las notas de crédito con importes negativos y las notas de débito con importes positivos. Los conceptos que correspondan a cero se cargan como cero. La validación usa la descripción explícita de la nota con o sin «de» y los códigos de notas de la tabla de tipos de comprobantes del Libro IVA Digital. Cuando el tipo consiste solamente en uno a tres dígitos, Sofía lo guarda con tres dígitos para que entradas como `3` y `003` tengan la misma identidad. Los signos se guardan tal como se informan en el archivo. [Tabla de tipos de comprobantes de ARCA](https://arca.gob.ar/libro-iva-digital/documentos/Libro-IVA-Digital-Tablas-del-Sistema.pdf)

Los importadores del navegador y del servidor usan el mismo lector y las mismas reglas de signo. Los importes de texto conservan sus dígitos, incluyendo signos negativos expresados con paréntesis. Para abreviaturas que la aplicación no identifica y códigos fuera de la tabla de notas, revisá el tipo y los signos durante la preparación del archivo.

## Plan de cuentas

| Campo de plantilla | Contenido |
| --- | --- |
| `code`, `name` | Código y nombre obligatorios. Usá texto en Excel para preservar ceros iniciales y la escritura exacta de códigos. |
| `kind` | Activo (`asset`), pasivo (`liability`), patrimonio neto (`equity`), ingresos (`revenue`), costos (`cost`) o gastos (`expense`). |
| `parent_code` | Código opcional de la cuenta padre. Puede corresponder a otra fila del archivo o a una cuenta existente de la misma empresa. |
| `category` | Categoría interna opcional para informes. |
| `status` | `active` o `inactive`. También admite las variantes activo, activa, inactivo e inactiva. |

## Identidad e historial

- Compras. La clave de una empresa combina tipo, punto de venta, número y CUIT del emisor.
- Ventas. La clave de una empresa combina tipo, punto de venta y número.
- Plan de cuentas. La clave de una empresa es el código textual. Un mismo archivo del plan se reconoce por empresa y SHA-256, aunque se haya archivado en otro mes; no se vuelve a incorporar por cambiar de período.
- Archivo. SHA-256 identifica el contenido ya confirmado dentro del mismo período y tipo.

El tipo de comprobante admite diferencias de mayúsculas y espacios externos. Otras variaciones de descripción o código requieren un criterio consistente al preparar los archivos. La vista previa omite réplicas idénticas y detiene la confirmación cuando encuentra la misma clave con valores distintos dentro del archivo. La persistencia omite claves ya registradas y conserva la fila anterior.

## Adaptadores: evidencia y límites

| Origen | Evidencia pendiente |
| --- | --- |
| Mis Comprobantes de ARCA | Validado un XLSX real de recibidos de octubre de 2026 (tres filas), con título/CUIT, tipos numéricos, moneda `$` e IVA por alícuota. El CUIT propietario se verifica contra la empresa al confirmar. Faltan muestras de emitidos, notas y moneda extranjera; se mantienen controles de signo y total. |
| Plan de cuentas de Xubio | Validado un XLSX real de 155 cuentas con Código/Nombre/Rama/Categoría/Activo y columnas bancarias. El rubro contable se deriva de Categoría, nunca de Tipo de Cuenta (subtipo bancario); Si/No se normaliza a activo/inactivo. Para las 66 filas sin código se asigna un identificador estable SIN-CODIGO basado en el nombre, con advertencia visible. Se conservan nombres exactos para exportar a Xubio. No se infiere jerarquía de cuentas desde Rama. |
| Banco Comafi | Verificados los PDF de septiembre/octubre de 2026: tres cuentas ARS/ARS/USD; septiembre trae 22 movimientos en la primera y las otras sin actividad, octubre ninguna. La lectura separa columnas por coordenadas y une continuaciones de referencias/importes. Verifica cada saldo informado y saldo inicial + créditos − débitos = final, sin mezclar monedas. Rechazos, adhesiones y avisos fuera del detalle se excluyen. Diseños ambiguos, duplicados, fechas inválidas y diferencias de saldo detienen la lectura. |
| Xubio, asientos | Plantilla oficial y muestra de importación verificada para implementar el exportador específico. |
| Balances y libros mayores | Ejemplos del origen y definición de sus claves, importes y controles. |

## Exportaciones de Control mensual

Checklist, detalle y resumen de IVA se descargan como CSV propios de Sofía (UTF-8 con BOM, punto y coma, importes decimales con punto). El detalle identifica comprobantes pendientes y excluidos de los subtotales. No son archivos de importación Xubio: el adaptador sigue pendiente de plantilla y prueba verificadas. Ver [Circuito mensual](MONTHLY_WORKFLOW.md).

## Libro operativo: aperturas y extractos

En **Contabilidad operativa** se importan saldos de apertura o movimientos de extracto desde CSV/XLS/XLSX con asignación de columnas y vista previa. Un lote admite hasta 500 filas, se valida íntegramente y se confirma en una sola transacción. Una referencia repetida impide duplicar el movimiento. Primero se conserva el original en Documentación; el lote exige elegir ese respaldo. La persona responsable verifica que el archivo analizado corresponda al original seleccionado.

Aperturas: `date`, `reference`, `description`, `role` (`cliente`/`proveedor`), `cuit`, `name`, `amount` con signo, `control_account_code`, `offset_account_code`. Solo una apertura por tipo y CUIT en cada empresa; usar el saldo anterior al inicio del historial importado, no volver a cargar el cierre de cada mes.

Extractos: `date`, `reference`, `description`, `amount` (+ crédito, − débito), `cash_account_code`. Fechas ISO o DD/MM/AAAA. Seleccionar el separador decimal de texto; los números de Excel usan su valor almacenado. Los códigos se vinculan a cuentas activas de la empresa. Las notas de archivo y correspondencias de Xubio se revisan en la vista previa; no se afirma compatibilidad universal con sus exportaciones.

## Asientos XLS para Xubio

El exportador usa el [instructivo oficial argentino](https://ayuda.xubio.com/es-ar/como-importo-asientos-contables-manuales/) y su [modelo descargable](https://ayuda.xubio.com/es-ar/filedownload/3043/), consultados el 26/11/2026. El modelo publicado es un libro XLSX; el instructivo exige el archivo de salida **XLS (Excel 97-2003)**, por lo que Sofía escribe BIFF8.

Las columnas exactas del modelo son `FECHA`, `CONCEPTO`, `CIRCUITOCONTABLE`, `CUENTA`, `DEBE`, `HABER`, `ORGANIZACION`, `CENTRODECOSTO`, `DESCRIPCION`. Cada asiento tiene una fila cabecera con fecha numérica de Excel y formato DD/MM/AAAA, concepto y circuito; luego sus líneas por **nombre exacto** de cuenta. Los importes se escriben como texto decimal para conservar centavos, conforme a la recomendación del instructivo. Las contrapartes comerciales se informan cuando están identificadas; los nombres deben existir en Xubio. No se exporta un centro de costo que no haya sido definido.

Se bloquean otras monedas porque el modelo verificado no contiene columnas de moneda/cotización. El CSV alternativo conserva códigos y valores exactos para revisión. La descarga no equivale a una importación aceptada y no marca registros como enviados. Se requiere confirmar cuentas/organizaciones/circuito y ausencia de registración previa, probar primero en una empresa de Xubio y comparar saldos. La aceptación real en Xubio continúa pendiente.

La lectura PDF usa unpdf 2.2.3 en el navegador, hasta 3 MiB/50 páginas, sin enviar el contenido a servicios externos. La lectura se revisa en pantalla. Tras confirmar empresa, mes e importes, Guardar PDF y papel bancario conserva el PDF como Extracto y el CSV como Papel de trabajo mediante el almacenamiento privado existente. Se bloquea ese guardado si el mes no coincide o el período está cerrado. Las muestras reales utilizadas no forman parte del repositorio ni de las pruebas: se agregaron casos sintéticos equivalentes. La compatibilidad verificada se limita a esos diseños. No se importaron datos reales a producción durante esta validación.


## Papel bancario Comafi

Se proponen comisiones, intereses, IVA general/reducido, percepción/retención IVA, IIBB/SIRCREB, impuesto a los débitos, impuesto a los créditos y sellos, además de transferencias por identificar y otros. Septiembre permitió verificar comisiones, intereses, IVA general/reducido, percepción IVA, débitos/créditos y sellos Tucumán; las reglas IIBB y retenciones tienen cobertura sintética y necesitan muestras reales. La clasificación se puede corregir y se invalida la confirmación de revisión al cambiarla. Se muestran débitos, créditos/reversos y neto por cuenta/moneda. No se presume que una transferencia sea una venta, cancelación comercial o transferencia propia.

El CSV contiene CUIT de empresa seleccionada, mes, nombre y SHA-256 del PDF, cuenta/moneda, saldos inicial/final y fechas, identificador determinista de extracción por cuenta/fecha/orden (no identificador bancario universal), referencia bancaria, concepto, categoría, débito, crédito, importe con signo, saldo intermedio, página y renglón extraído. Las cuentas sin actividad tienen un registro `sin_movimientos` con importes de movimiento vacíos. La revisión distingue sugerido/revisado. Todos los textos se escapan para hojas de cálculo. Es un papel de revisión, no el archivo de asientos Xubio. La página/renglón se refiere al texto extraído del PDF; el original permanece como evidencia.

La lectura no registra movimientos de libro, conciliaciones ni asientos, ni suma automáticamente IVA/percepciones al papel fiscal. Antes de contabilizar hay que revisar factura bancaria/ARCA para evitar duplicar IVA, imputación al plan Xubio, contraparte y tratamiento fiscal de sellos y débitos/créditos. Las dos subidas (PDF/CSV) son independientes: si falla la segunda, el original se conserva y el reintento en la misma vista continúa con el papel. La base operativa sigue requiriendo su activación aparte.


## Reanudar archivos guardados

Preparar mes muestra Cargas confirmadas y guardadas en Plan/Compras/Ventas. Los originales y las filas confirmadas se consultan sin volver a importarlos. Banco ofrece Abrir análisis guardado para cada extracto: lee el original privado y aplica la última revisión CSV compatible. Se comprueban empresa/CUIT, período, nombre y SHA del PDF, cuentas, saldos, importes, cantidad, orden e identidad de filas antes de restaurar categorías. No se toman importes contables desde el CSV. Si no existe una revisión compatible, se abre el original con clasificación sugerida pendiente de revisión; los respaldos siguen disponibles para descargar. El formato anterior o un papel modificado manualmente puede requerir una revisión nueva. Una corrección guarda otra versión del papel, conservando el original.

Elegir o analizar un archivo solamente muestra la vista previa. Para guardar filas se confirma la importación; para conservar categorías se guarda el papel revisado. Las escrituras confirmadas invalidan las pantallas previamente visitadas para que regresar al inicio no vuelva a mostrar una versión anterior. Se conservan permisos y alcance por organización, empresa y mes; períodos cerrados admiten consulta y reapertura de respaldos, sin escritura.


## Plan permanente de empresa

El recorrido mensual empieza con Compras y continúa con Ventas, Banco y Papel impositivo. El plan queda en una sección propia y en Datos permanentes de la portada de empresa; esa sección no muestra selector mensual. Las cuentas se consultan/crean/editan por empresa, incluso cuando el mes de la URL no existe o está cerrado. El historial de originales del plan incluye todos los meses de esa empresa.

La importación se abre expresamente desde Plan de cuentas. Agrega códigos nuevos y conserva las cuentas existentes; cambiar una cuenta se hace con Editar y retirar su uso con Inactiva. No se sobreescriben referencias históricas ni se crean planes separados por mes. La validación de cuentas usadas en períodos cerrados sigue vigente.

Compatibilidad con el archivo existente: documentos/imports aún exigen un período para el respaldo. Al importar cuentas se utiliza el período abierto más reciente de la misma empresa, independientemente del mes consultado; si no existe ninguno, se informa esa condición y se mantiene disponible la edición individual. No se abre ni reabre un mes automáticamente. Esto solo afecta el original y su historial; accounts sigue siendo una tabla por empresa sin period_id. Sin cambios de esquema.


## Auditoría mensual de Xubio

Nuevo apartado por empresa/mes para Diario detallado o listado manual, Mayor y Sumas y Saldos, cruce de fuentes y generación controlada de XLS. El listado manual sin líneas no habilita exportación. Ver formatos, créditos firmados, alcance, persistencia y limitaciones en [Auditoría de Xubio](XUBIO_AUDIT.md).

## IVA 10,5 %, 21 % y bases por alícuota (28/11/2026)

El importador utiliza importes informados, sin calcular un IVA fijo del 21 %. Reconoce columnas de importes de IVA y neto gravado por alícuota (0; 2,5; 5; 10,5; 21; 27), con variantes decimales y «IVA al …». Se agregan alias de IVA total como «Imp. IVA». Si no hay una columna de total reconocida y sí hay componentes por alícuota, propone su suma exacta en centavos. Cada importe conserva el signo informado y las notas siguen requiriendo signos coherentes.

En la asignación de IVA total y Neto gravado puede elegirse «Sumar importes informados por alícuota». «Usar totales de todas las alícuotas» recupera las columnas reconocidas de bases/IVA y vuelve a calcular su suma; requiere revisar nuevamente la vista previa. Permite corregir el caso de haber seleccionado únicamente la base o el IVA correspondiente al 21 %, cuando también hay comprobantes al 10,5 %. El original no se modifica, se mantiene el desglose de IVA y el servidor repite el cálculo antes de confirmar.

La suma requiere columnas asignadas y valores verificables. Los totales explícitos reconocidos en el original se contrastan con los componentes incluso al elegir suma: no se ignora un total informado contradictorio. Se mantienen controles de fecha, CUIT propietario, dirección, duplicados, fórmulas, signos y exactitud del total del comprobante. La condición inicial de igualdad exacta fue reemplazada por la tolerancia autorizada de ±0,01; diferencias mayores siguen bloqueadas. No se reparte ni altera un importe para forzar igualdad. Ver [activación y alcance](ROUNDING_TOLERANCE.md). La observación muestra suma leída, total y diferencia. Junto a la confirmación se explica por qué la casilla/botón están bloqueados.

Pruebas sintéticas de tres comprobantes, dos al 21 % y uno al 10,5 %; total combinado de una factura con ambas tasas; suma de bases; contradicción con total declarado y diferencia real de un centavo. No se recibió en esta entrega el Excel concreto del fallo reportado: se comprobó el escenario con el mensaje y la alícuota indicados por la usuaria, sin afirmar una inspección del original ni compatibilidad con otros encabezados no verificados.

## Excluir facturas antes de confirmar

En compras o ventas, abrí **Elegir facturas para importar** y usá **Excluir fila N**. También hay un acceso junto a las observaciones de cada fila inválida. Las filas excluidas dejan de participar en la validación y en el lote; las restantes conservan todos sus controles. **Restaurar fila N** vuelve a incluirla. Cada cambio exige marcar nuevamente la revisión. No se permite confirmar una selección vacía ni excluir cuentas del plan.

Después de confirmar, usá **Cargar comprobante manual** para incorporar la factura con sus datos revisados. Excluir no borra facturas ya guardadas. Cambiar de archivo o de tipo limpia la selección. La selección previa sin confirmar no queda guardada.

El servidor relee el archivo original y comprueba los números de fila; rechaza números inexistentes/repetidos y conserva el control de CUIT/empresa/período. El original permanece intacto. Antes del RPC se archiva un CSV de selección en Respaldos con SHA-256 original, huella de selección y filas excluidas; **Cargas confirmadas → Ver filas excluidas** permite descargarlo. El CSV registra una decisión de revisión, no prueba por sí solo una importación exitosa: si la confirmación falla pueden quedar respaldos archivados sin comprobantes nuevos.

Con exclusiones, la identidad del lote es SHA-256 del JSON canónico `{source_sha256,excluded_rows}` (filas ordenadas). Sin exclusiones conserva la identidad original. Reintentar la misma selección reutiliza el lote; otra selección permite incorporar filas pendientes y el control de identidad del comprobante impide duplicar las ya existentes. No se modifica el esquema de Supabase ni se requiere SQL adicional para esta opción. La tolerancia de redondeo sigue requiriendo su activación si se decide incluir una fila con diferencia.

## Portal IVA

El relevamiento del portal usa una plantilla propia explícita; no se atribuye al formato de Mis Comprobantes ni a un export oficial todavía no recibido. La comparación y los TXT oficiales de compras ordinarias tienen alcance y validaciones en [VIGIA_ACCEPTANCE.md](VIGIA_ACCEPTANCE.md). Botones separados descargan cabecera/alícuotas ANSI para trabajar desde iPad. Los tipos no verificados se bloquean con su causa, sin convertir el CSV de papel de trabajo en un archivo de presentación.

## Control Libro IVA frente a emitidos/recibidos

Ruta privada: Empresa → Impuestos → **Cruzar Libro IVA y comprobantes** (`/impuestos?tipo=control-iva`). Cuatro fuentes independientes: Libro compras, Libro ventas, recibidos y emitidos. Cada fuente admite un CSV/Excel tabular de hasta 1.000 filas, con asignación revisable de columnas y formato decimal. Para no cargar una fuente vacía como ausencia de documentación, se usa **Declarar este listado sin registros** y se confirma su integridad. No es una importación de comprobantes: conserva copias de comparación, sin crear ni borrar facturas/asientos.

Usar copias anonimizadas y el mismo código de contraparte en ambas fuentes. Se rechazan identificadores numéricos de longitud compatible con documentos personales y CUIT en títulos reconocidos de ARCA. El código del cliente se ingresa aparte; los informes usan ese código y códigos de contraparte. El control no anonimiza automáticamente documentos originales ni puede reconocer nombres personales escritos como supuestos códigos.

Plantilla: `date;period;type;point;number;party;currency;fx;net;vat;total;rates;rateVat;deductible;status`. Fecha ISO, día/mes/año o AAAAMMDD. Tipos numéricos, punto y número como texto si son largos. Notas de crédito conservan el signo de origen y se observan si es positivo. El período de registro vacío se toma del mes seleccionado, bajo confirmación de la contadora. Para descubrir un registro en otro mes se requiere que ese dato esté informado en la fuente; no se consulta remotamente.

`rates`: alícuotas explícitas separadas por `|`, por ejemplo `21|10,5`. `rateVat`: IVA informado por alícuota, como `21=21,00|10,5=10,50`. También se aprovechan las columnas por alícuota reconocidas por el importador existente. No se deduce una alícuota de IVA/neto. Una alícuota única permite asignar su IVA total informado; IVA mixto exige desglose para considerar una coincidencia completa. `deductible` es crédito efectivamente computado si se dispone del dato, no se presume a partir del IVA de una factura B/C. `status` admite el estado informado: distinto de normal/vigente/activo requiere revisión del respaldo.

Se compara por circuito + tipo normalizado + punto + número + código de contraparte, también en ventas. Las filas duplicadas quedan juntas y no se elige arbitrariamente una para emparejar. Una identidad ocupa una sola categoría; los originales y sus totales incluyen todas las copias. Diferencias de hasta ±0,01 por campo se separan como redondeo, sin cambiar ninguno de los importes. Se comparan neto, IVA, total, fecha, moneda, cotización, alícuotas y sus importes cuando están informados. Monedas distintas no se convierten ni se suman entre sí. Subtotales con valores no legibles se marcan parciales; una fila inválida no desaparece del control.

Compatibilidad verificada con plantillas y tablas sintéticas CSV/Excel; no se recibió un diseño concreto nuevo de exportación Libro IVA de la usuaria. No se afirma compatibilidad nativa con TXT oficiales de posiciones fijas ni despachos aduaneros: hace falta una muestra anonimizada con diseño y campos de identificación. Los datos tabulares de Mis Comprobantes pueden asignarse después de anonimizarse; el archivo no prueba lo registrado en Portal IVA. Este cruce no sustituye ni cambia el relevamiento del portal o sus exportadores anteriores.

El botón Guardar conserva los originales con nombre por fuente/huella completa y el control mensual en documentos privados existentes. Repetir el guardado idéntico reutiliza la revisión; nuevas versiones conservan las anteriores. Una descarga repetida no registra nada. El papel del cruce es distinto del papel de determinación: se puede guardar aunque haya diferencias, sin anunciar aprobación fiscal ni presentación. Tras cambiar la revisión/cierre del período se exige reconfirmar las fuentes. Archivo de salida: Excel de ocho hojas con resumen, hallazgos/acciones, totales, las cuatro fuentes y mensaje; el mensaje se descarga y no se envía automáticamente.

La vista muestra diferencias por defecto; las coincidencias se despliegan opcionalmente, pero el Excel conserva todas las categorías. Se admiten hasta 3 MB por archivo. Si faltan neto o IVA total y hay columnas reconocidas de componentes por alícuota, propone su suma exacta; el mapeo permite revisarla. Un total declarado contradictorio se observa. El importe de cada componente, incluido un centavo de diferencia, se conserva. Los formatos con título nativo de Mis Comprobantes no se admiten como fuente Libro IVA: deben cargarse como emitidos/recibidos. No se usa una segunda copia de esa descarga como sustituto del Libro.
