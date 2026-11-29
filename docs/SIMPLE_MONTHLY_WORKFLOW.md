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
