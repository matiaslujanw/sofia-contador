# Trabajo mensual simplificado

> Circuito vigente según la secuencia definida por la usuaria: [configuración, impuestos y contabilidad](ACCOUNTING_WORKFLOW.md). Los apartados siguientes conservan las entregas previas.

## Recorrido

Inicio conserva el listado de empresas. Dentro de cada empresa se selecciona el mes una sola vez y se trabaja con cuatro accesos principales: Mes de trabajo, Cargar el mes, Auditar Xubio y Checklist y cierre.

La portada reemplaza el catálogo de herramientas por tres pasos:

1. **Cargar el mes:** compras/ventas ARCA, comprobantes manuales y resumen Comafi. Muestra cantidades reales del período, comprobantes pendientes de revisión y declaraciones explícitas sin actividad. La ausencia de registros no equivale a cero actividad.
2. **Auditar Xubio:** cargar y guardar Libro Diario detallado, Libro Mayor y Sumas y Saldos del mismo período. La portada cuenta clases de reportes archivados, sin interpretar ese conteo como auditoría aprobada. Los archivos sin guardar no incrementan el contador.
3. **Revisar y exportar ajustes:** acceso al exportador existente de faltantes revisados. Después de importar en Xubio, subir reportes actualizados y repetir el cruce. Descargar no confirma registración externa.

La auditoría presenta accesos directos a reportes, cuentas, diagnóstico y exportación. La explicación extensa y los accesos de apoyo se despliegan a pedido. Las cargas y el alcance se revisan antes del diagnóstico; errores, advertencias, posibles faltantes, confirmaciones y controles de exportación permanecen visibles. El acceso desde la portada a Exportar espera la recuperación de los respaldos antes de desplazarse a la sección.

## Herramientas ocasionales

Plan de cuentas, vencimientos IVA/IIBB/TEM, cuentas corrientes, cobros/pagos, devengamientos/sueldos, conciliación, bienes de uso, contabilidad propia y archivos continúan disponibles desde «Datos de la empresa y otras tareas» y «Herramientas de la empresa». El plan y los vencimientos habituales conservan su configuración permanente. Administración agrupa gestión de empresas y configuración.

Se retiran del menú los accesos duplicados, las pantallas pendientes de Bancos/Impuestos/Estados y el banner automático de siguientes pasos. Sus rutas anteriores no se eliminan y siguen identificando pendientes donde corresponde. La guía se abre voluntariamente. No se cambian datos, cálculos, permisos, asientos, validaciones, formatos ni esquema SQL.

## Alcance

La carga continúa siendo por archivos, sin descarga autenticada de ARCA ni conexión directa a Xubio. Los motores existentes conservan su alcance documentado en XUBIO_AUDIT.md y etapa-1/ENTREGA.md. Esta entrega organiza las funciones existentes; no amplía comparaciones fiscales ni integra automáticamente el nuevo Diario propio con el motor anterior de auditoría. Los registros que no tengan fuentes suficientes siguen observados.

No requiere migraciones nuevas. Las activaciones SQL previas del núcleo/eliminación continúan pendientes de acceso administrativo y no se consideran resueltas por este despliegue. No se modificaron datos reales de VIG.IA.

## Recorrido con los módulos disponibles (29/11/2026)

El menú y el inicio muestran únicamente las herramientas habilitadas en la base conectada. Sin libro operativo, el recorrido es **Cargar el mes → Papel impositivo → Auditoría de Xubio → Checklist y cierre**. La configuración permanente, el plan de cuentas, el directorio por CUIT, los originales y las cargas se conservan. Clientes y proveedores muestra sus comprobantes; los pagos y saldos se verifican en Xubio mientras el libro propio no esté disponible.

Se retiran los accesos al libro, conciliación, devengamientos, bienes e informes propios cuando falta su soporte. Las rutas antiguas vuelven al inicio conservando empresa y mes. Las propuestas nuevas requieren verificar la versión del libro; un libro básico existente sigue disponible. El botón de eliminación permanente se ofrece solo cuando está disponible su soporte, conservando Archivar. No se solicitan activaciones desde el recorrido ni se borran tablas, documentos o migraciones.

La disponibilidad se obtiene de consultas autenticadas; no cambia los permisos ni sustituye sus controles en el servidor. Los errores de conexión siguen informándose. Si la base rechaza un comprobante por una restricción anterior de redondeo, no se anuncia éxito: se indica excluir esa fila para cargar las restantes y revisar el comprobante por separado, conservando el original.

## Datos permanentes y papel completo (29/11/2026)

Se retira el bloque superior «Qué falta para completar el mes», también de la entrada al cierre; el checklist y los controles fiscales siguen en sus módulos. A la izquierda, **Datos de la empresa** separa **1. Plan de cuentas de Xubio**, **2. Clientes y proveedores** y **Datos e impuestos** del trabajo mensual. No hay selector mensual en estos apartados. El plan se importa una vez y conserva sus cuentas; el directorio se administra por CUIT. Los saldos de cuentas corrientes siguen sujetos al alcance del libro disponible.

**Datos e impuestos → Editar datos de la empresa** permite modificar inicio de actividades y cierre de ejercicio usando los campos existentes de la empresa. No se crean datos mensuales ni tablas nuevas.

**Cargar el mes** conserva compras/ventas ARCA, carga manual, declaración expresa sin actividad y extracto Comafi. **Papel impositivo** muestra fuentes del período y accesos para revisarlas, IVA informado por alícuota, tratamiento de cargos y liquidaciones existentes. **Descargar papel completo Excel** genera seis hojas: Control, Compras, Ventas, Banco, Liquidación e IVA por alícuota. Conserva importes originales, estados, computabilidad, evidencia y observaciones. Es documentación de trabajo, no un archivo para presentar DDJJ ni un importador Xubio.

En **Asientos propuestos a partir de la documentación**, elegir las contrapartidas del plan muestra Debe/Haber con el motor existente. La factura queda a cuenta corriente, sin suponer un pago. El IVA no computable integra la imputación de compra. Un centavo requiere cuenta y criterio explícitos; nunca cambia el original. Cargos ya incluidos en compra no se duplican; un cargo con computabilidad parcial exige desdoblarlo por separado. Los pagos, transferencias y financiación requieren su circuito y respaldo. No se ofrecen nuevas propuestas de facturas marcadas como registradas en Xubio o con asiento ya presente en Sofía.

**Guardar propuestas del papel** archiva las cuentas elegidas y líneas balanceadas como documento privado por empresa/mes, conservando versiones y huella de las fuentes/tratamiento. Permite recuperar el trabajo sin tablas opcionales. No registra asientos en Diario o Xubio ni confirma que estén exportados: la registración y comparación siguen en sus módulos existentes. Los parámetros locales, la aprobación fiscal y los importes manuales conservan sus validaciones.

## Sofía como origen contable y salida directa · 30/11/2026

La comparación con Xubio deja de ser requisito del circuito principal. **Papel impositivo → Asientos propuestos → Confirmar asiento en Sofía** registra la factura revisada con el RPC existente cuando el libro dispone de versión 2. El asiento usa el mismo origen único y los controles de cuentas/IVA/centavo ya existentes. La operación sigue separada de su cobro o pago. Los borradores continúan disponibles sin activación; no se convierten en asientos por guardar su archivo. Los cargos bancarios propuestos conservan su revisión: esta entrega no agrega una confirmación automática de cargos parciales ni transferencias sin clasificación.

**Registración y conciliación → Asientos → Exportar contabilidad a Xubio**, o **Exportar a Xubio** en el menú mensual, abre `/exportar`. Solo admite asientos confirmados del libro operativo, en ARS, balanceados, con cuentas no ambiguas, activas e imputables y origen vigente. No exige Diario/Mayor/Sumas y Saldos externos. Usa el mismo XLS BIFF8 y las nueve columnas del modelo contrastado; no combina automáticamente el Diario relacional separado. Si hay asientos en ese otro libro, exige resolver el alcance antes de exportar.

Completar circuito exacto y revisión → **Generar lote XLS** archiva archivo y manifiesto por empresa/mes, incluyendo huellas, cuentas de origen y totales. Los registros de lotes directos y los manifiestos históricos verificados de Auditoría quedan fuera de nuevos lotes. Una falla entre archivo y manifiesto deja un lote incompleto visible; se permite reintentar el mismo lote, no crear otro diferente sin resolverlo. El historial distingue generado, descargado e **importación declarada por la contadora**. Este último estado requiere confirmación expresa; no afirma haber consultado Xubio. Una reapertura/cambio del origen marca la vigencia para revisión sin liberar automáticamente los registros ya exportados.

Los lotes se generan antes de cerrar, porque la persistencia existente impide nuevas subidas en períodos cerrados. Las descargas anteriores siguen disponibles después. Las lecturas previas y huellas no constituyen una exclusión transaccional de generación entre varios operadores; se debe coordinar el envío del lote. La registración contable sí conserva la atomicidad/idempotencia del RPC existente.

En **Cierre mensual**, la revisión automática se basa en comprobantes, banco, asientos y papel propios, sin exigir reportes externos. El checklist manual y sus restricciones existentes se conservan; esta entrega no cambia las reglas SQL de cierre ni certifica integridad documental por contar archivos. La comparación histórica queda opcional. **Papel impositivo → Archivos para Portal IVA** conserva el alcance fiscal verificado y la presentación final en el portal; no presenta DDJJ automáticamente.

### Activación necesaria, sin cambios administrativos realizados

No se dispone de acceso administrativo al Supabase de producción. Revisar primero `public/verificar-activacion.sql`. Sobre las tablas base existentes, las dependencias del libro son `20261126000100_operating_book.sql`, `20261126000200_asset_frequency.sql` y `20261128000300_source_proposals.sql`; para comprobantes con diferencia de un centavo, `20261128000200_voucher_rounding_tolerance.sql`. Aplicar únicamente las pendientes tras revisar su estado, sin repetir un CREATE TABLE ya instalado. Los SQL públicos equivalentes son `activar-libro-operativo.sql`, `activar-frecuencia-bienes.sql`, `activar-propuestas-contables.sql` y `activar-tolerancia-centavo.sql`.

Verificar `book_records`, `save_book_record(uuid,jsonb,uuid)` y, con una sesión autorizada, `accounting_capabilities(empresa_id)` con `operating_version = 2`. El núcleo relacional 20261127000100 no es requisito de esta salida operativa. No se activó SQL remoto, ni se verificó importación real en Xubio/ARCA. Integración autenticada ARCA, lectores de otros bancos, liquidación completa de personal y automatización integral del cierre anual siguen siendo trabajos separados; no se presentan como resueltos.

## Primer paso de consistencia, sin tocar Supabase · 30/11/2026

Las cuentas corrientes ahora se calculan exclusivamente desde movimientos confirmados del libro operativo: apertura, asiento de factura y cobro/pago. Se reutilizan las mismas líneas que alimentan Diario/Mayor/Sumas y Saldos. Una factura importada, incluso aprobada, todavía no aumenta el saldo contable: queda en **Pendientes de contabilizar**, con cantidad, importe y acceso a revisión. No se eliminan documentos ni asientos.

**Clientes y proveedores → Control con Libro Mayor** muestra saldo identificado por CUIT, saldo de la cuenta en el Mayor y diferencia. Los movimientos sin contraparte, las cuentas incompatibles, el origen cambiado después de contabilizar y los pagos aplicados a una factura aún sin asiento producen observaciones. No se asignan diferencias automáticamente a un CUIT. Un pago sin deuda contabilizada aparece como anticipo/saldo a favor, no como cancelación de una deuda inexistente. Clientes y proveedores con el mismo CUIT se conservan separados.

La ficha individual y el CSV usan esa misma proyección. El CSV de cartera agrega pendientes/cantidad/importe y distingue comprobantes contabilizados. Si el libro no está disponible, sigue mostrándose documentación por CUIT sin fingir saldos. Los movimientos anteriores a una apertura no se ocultan: hacerlo haría divergir el auxiliar del Mayor; la revisión de una apertura duplicada corresponde a la contadora.

El cierre deriva las observaciones del mismo control y conduce a cartera para resolverlas. Los asientos manuales que tocan una cuenta corriente conocida sin CUIT quedan observados. No se infiere que toda cuenta de activo/pasivo sea una cuenta comercial; la identificación de cuentas sin antecedentes o movimientos manuales sin metadatos sigue requiriendo revisión. El Diario relacional histórico permanece separado y no se suma automáticamente. No se cambió SQL, Supabase, permisos ni condiciones de activación. La prueba externa en Xubio/ARCA requiere acceso y no se sustituye por datos sintéticos.

## Paso 2: vínculos bancarios revisables

**Empresa → Cargar el mes → Resumen bancario → guardar PDF y papel bancario → Vincular banco con facturas y pagos**. El asistente usa el original Comafi verificado, el plan de la empresa, las facturas y los cobros/pagos existentes. No incorpora lectores certificados para otros bancos ni convierte monedas automáticamente.

Cada movimiento permite elegir la cuenta bancaria del plan y relacionarlo con una factura o con un movimiento ya registrado. Las facturas propuestas respetan sentido (compra/pago o venta/cobro), moneda, fecha y saldo pendiente; se señalan coincidencias de importe y CUIT cuando constan en el concepto. La coincidencia de importe no elige contraparte ni aprueba un vínculo. La selección bancaria se reutiliza como propuesta dentro de la misma cuenta del PDF. El respaldo inicial propone la referencia original y debe revisarse expresamente.

**Guardar vínculos revisados** conserva un papel privado por empresa/mes/original y permite recuperarlo al volver. Puede usarse sin el libro operativo. Se guardan decisiones con huella de fuentes, no asientos ficticios ni pagos por un estado manual de factura. Al cambiar facturas, cuentas o movimientos contables se retira la revisión en pantalla; al recuperar siempre se exige revisarla nuevamente. No se promete exclusión transaccional entre revisores concurrentes del archivo.

Con el libro versión 2 disponible, **Registrar cobro/pago de la factura** requiere asiento de factura confirmado, cuenta de control coherente y activa, saldo suficiente y respaldo. Genera únicamente la cancelación contra banco; no vuelve a registrar ingreso/gasto ni IVA. La referencia estable por original/cuenta/fila permite detectar el pago después de recargar y evita repetirlo al reintentar. Un asiento de factura alterado o con contrapartida incorrecta exige revisión.

Después se revisa y confirma **Conciliar con movimiento registrado**. Son dos operaciones explícitas: registrar un pago no anuncia una conciliación. Si la segunda operación falla, el pago permanece visible como registrado y pendiente de conciliar, para reanudarlo. También puede seleccionarse directamente un pago/cobro preexistente de igual cuenta, moneda, sentido e importe, sin crearlo otra vez. Un movimiento previamente conciliado no vuelve a utilizarse.

Una fila canónica del asistente puede recuperarse por su identidad estable. Si existen filas equivalentes cargadas por otro circuito, se exige revisar su respaldo en Conciliación: no se decide por parecido ni se crea otra fila. Pagos agrupados, transferencias propias, socios, reintegros y otros tratamientos continúan en sus circuitos de registración y conciliación; no se presumen ventas ni gastos por una descripción bancaria. El tratamiento fiscal del IVA/percepciones/retenciones permanece en Papel impositivo y su vínculo a la factura debe revisarse allí.

Se usan documentos y RPC existentes. No hay cambios SQL, activaciones ni modificaciones administrativas en Supabase. Guardar un papel funciona bajo las condiciones actuales de acceso y período; registrar sigue sujeto a la disponibilidad real del libro, roles y cierre.

## Ejemplo ficticio de papel de IVA dentro de Sofía

Ruta: **Papel impositivo → Ver ejemplo ficticio de IVA** (`/fiscal?tipo=ejemplo-iva`, conservando la selección de empresa/mes). Es una consulta privada del caso **Cliente A · Octubre de 2026**, con período fijo explícito. No inserta empresas, documentación, comprobantes ni asientos en el workspace. No requiere activar tablas ni administrar Supabase. Volver al papel de la empresa devuelve a la selección original.

El caso se calcula con `computeFiscal`, el mismo motor del papel real: ventas a 21/10,5/27 %, compras, notas emitidas/recibidas, crédito no computable, retenciones/percepciones y saldos anteriores separados. Incluye 13 filas originales, de las cuales una copia C004 se conserva en el detalle y se excluye del cálculo. El IVA original de C004 10.500,01 se conserva frente al teórico 10.500,00. Débito 241.200,00; crédito computable 137.400,01; diferencia 103.799,99; menos técnico anterior 30.000,00 = determinado 73.799,99. Menos retenciones 15.000,00, percepciones 10.000,00 y libre anterior 20.000,00 = **a pagar 28.799,99**. Ambos saldos trasladables son cero.

El Excel descargable contiene siete hojas, originales y exclusiones, alícuotas, certificados ficticios, determinación y controles. Es un papel de trabajo de ejemplo; no un archivo importable en Portal IVA ni una declaración presentada. No incluye identidad real, CUIT ni datos bancarios. Comparación contra septiembre también ficticia: débito +60,80 % y crédito +5,69 %. El ejemplo es de lectura y no aprueba papeles reales. Operaciones especiales, exentos/no gravados y prorrateo se consideran ausentes por supuesto explícito, sin extrapolar el criterio a contribuyentes reales.

## Módulo Impuestos dentro de cada empresa

Desde la empresa, **Abrir módulo impositivo**, o menú izquierdo **Impuestos**, abre `/impuestos` con empresa y mes seleccionados. El módulo aprovecha la configuración permanente y el papel privado ya existentes: no crea tablas ni exige activar el libro operativo. Sin empresa pide seleccionarla; sin período permite iniciarlo desde el flujo existente. No agrega un módulo global al estudio.

Presenta IVA mensual, IIBB Tucumán y TEM. Un impuesto no configurado dirige a Datos e impuestos, sin asumir su obligación, municipio o alícuota. Los configurados abren su vista del papel real (`/fiscal?tipo=iva`, `iibb` o `tem`), con las fuentes comunes y su liquidación. El acceso al papel completo se conserva para revisar todos los impuestos. En IVA, el desglose informado por alícuota se abre y la determinación muestra cada saldo y pago a cuenta por separado a partir del motor existente; no incorpora importes del ejemplo ficticio.

El módulo lee el último papel del período y verifica la huella de las fuentes actuales. Distingue sin papel guardado, borrador, fuentes modificadas que requieren revisión y papel revisado con presentación pendiente. Un error de recuperación no se trata como ausencia de datos. La revisión no equivale a una DDJJ presentada.

Las vistas por impuesto guardan el mismo papel mensual completo existente. La aprobación sigue requiriendo los controles comunes y todos los impuestos configurados; mostrar una vista individual no aprueba ni borra el resto. Los saldos y respaldos se recuperan por empresa y período, con restricciones de rol y cierre existentes. No se modifica el formato de los archivos anteriores. El ejemplo Cliente A permanece como ayuda separada y de solo lectura, bajo un desplegable.

La presentación en ARCA/Rentas/municipio, el tratamiento especial de operaciones o el prorrateo que corresponda requieren revisión profesional. Este paso organiza y detalla el circuito existente; no certifica integración remota ni cambia permisos de Supabase.

## Control previo entre Libro IVA y comprobantes

Dentro de cada empresa: **Impuestos → Cruzar Libro IVA y comprobantes**. Seleccioná el mes, indicá un código del cliente y cargá Libro compras/ventas y recibidos/emitidos, usando códigos de contraparte iguales en ambas fuentes. En los listados vacíos, declaralo expresamente y confirmá cada fuente. La falta de un archivo no se interpreta como sin actividad.

El resultado muestra cantidades por categoría y primero las diferencias; **Mostrar también coincidencias** permite ver todas las identidades. Duplicados, diferencias reales, redondeos, documentación faltante y casos especiales conservan sus filas y una acción sugerida. Los totales incluyen las copias originales y se separan por moneda; no son un cálculo del impuesto. Se puede descargar el Excel completo y un mensaje para pedir respaldos. No se envía el mensaje ni se carga o elimina un comprobante como resultado del control.

**Guardar control y originales** conserva el trabajo por empresa/mes, con recuperación y control de nueva versión. Repetir el mismo guardado o recargar el mismo archivo no duplica documentación ni comprobantes; descargar tampoco registra operaciones. Cambiar la revisión del período retira las confirmaciones para exigir revisión de las fuentes. El rol de consulta y el período cerrado no permiten editar ni guardar. Conserva los originales archivados para consulta.

Se admiten CSV/Excel tabulares con mapeo, hasta 1.000 filas por fuente y 3 MB por archivo. Las bases e IVA se pueden sumar únicamente desde componentes expresamente informados cuando falta su total; no se inventa una alícuota. Las exportaciones concretas no verificadas, TXT oficiales fijos y aduana necesitan una muestra anonimizada antes de afirmar compatibilidad. Alcance detallado en IMPORT_FORMATS.md. El comparador Portal IVA existente mantiene su función separada y no usa este cruce como prueba de lo registrado remotamente.

## Nuevo espacio de trabajo

El reinicio solicitado es de interfaz y recorrido, no de registros. El inicio muestra **Tus empresas**, búsqueda por nombre/CUIT y acceso a cada espacio. Se conservan el diseño oscuro, rosa pastel y lila. Dentro de cada empresa, **Por dónde seguir** propone una ubicación: iniciar período, cargar plan permanente, completar compras/ventas, revisar imputaciones o continuar con banco/impuestos. Es una sugerencia de lectura; no equivale a aprobar un paso ni a determinar un saldo.

La portada y el recorrido superior reúnen **Documentación**, **Impuestos**, **Contabilidad** cuando está habilitada y **Revisión/exportación**. Sin libro operativo se conserva el circuito documental/impositivo y el cierre, sin presentar acciones contables bloqueadas como disponibles. Los pasos mantienen empresa/mes/organización al navegar. Las herramientas avanzadas siguen accesibles bajo demanda; el usuario no debe empezar por una comparación externa.

**Datos permanentes** reúne plan de Xubio, directorio y datos fiscales, con inicio de actividades y cierre de ejercicio. No se crea un plan mensual. En Documentación hay tres pestañas: compras, ventas y resumen bancario, con navegación Anterior/Siguiente hacia Impuestos. Una declaración sin actividad confirmada oculta el importador de ese circuito; **Deshacer sin compras/ventas** permite volver a cargar y conserva la historia. Las importaciones requieren su confirmación para guardar filas; los originales e importaciones guardadas siguen visibles al regresar.

El cierre permite revisar controles y acceder a **Exportar asientos confirmados a Xubio** con el libro disponible. El botón no omite las validaciones de exportación ni registra una importación externa. La nueva sugerencia no marca banco conciliado por tener un PDF ni un impuesto aprobado por tener un papel guardado. No cambian tablas, roles, documentos privados, reglas fiscales ni formatos de archivos. Las URLs previas siguen funcionando.
