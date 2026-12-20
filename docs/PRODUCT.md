# Producto

Sofía es el espacio de trabajo del estudio para llevar documentación, impuestos y contabilidad por empresa y período. La contadora revisa los datos y exporta a Xubio los asientos confirmados cuando el libro está disponible. La comparación histórica con Xubio es opcional; no es el centro del recorrido. La presentación de declaraciones continúa bajo revisión profesional en los organismos.

## Recorrido vigente: rediseño del espacio de trabajo

El reinicio pedido corresponde a pantallas y funcionamiento, conservando empresas y registros. El inicio muestra Tus empresas y permite buscarlas. Al entrar en una empresa, el espacio sugiere la próxima tarea sin registrar ni aprobar operaciones automáticamente.

- **Datos permanentes:** plan de Xubio, directorio y datos fiscales; inicio de actividades y cierre de ejercicio.
- **Documentación:** compras → ventas → banco, con confirmación de importaciones, carga manual, originales y declaración sin actividad reversible.
- **Impuestos:** papeles de trabajo, control Libro IVA/comprobantes y preparación documental para los organismos.
- **Contabilidad:** cuentas corrientes, cobros/pagos, devengamientos, asientos, conciliación e informes, según disponibilidad del libro existente.
- **Revisión:** checklist y cierre, con acceso a exportación de asientos confirmados para Xubio. Los controles y permisos existentes siguen vigentes.

La navegación mensual permanece visible en iPad y conserva empresa y mes. Las funciones avanzadas se consultan bajo demanda. Las entregas anteriores se conservan debajo como historial; el circuito actual se detalla en SIMPLE_MONTHLY_WORKFLOW.md. Este rediseño no activa liquidaciones no desarrolladas ni certifica aceptación remota en Xubio o ARCA.

## Historial de entregas

- Vista del estudio con avance por empresa, tareas, respaldos pendientes, calendario y actividad reciente.
- Perfil fiscal de la empresa, períodos mensuales y checklist editable con copia de definiciones del período anterior.
- Compras y ventas con clasificación, revisión, registro manual del estado en Xubio y sugerencias reutilizables por contraparte.
- Centro de documentación e importación con mapeo de columnas, vista previa, deduplicación y conservación del original.
- Plan de cuentas separado por empresa, con códigos, jerarquía, rubro, categoría y estado.
- Calendario manual, alertas de revisión, indicadores a partir de comprobantes, permisos por organización y bitácora.
- Recorrido guiado de cuatro pasos dentro de la demo y una edición de prueba como archivo HTML para compartir y usar sin conexión.
- Caso ficticio Nexo Custodia, una S.A.S. de seguridad privada en Tucumán con compras, bienes de uso, cero ventas confirmadas por el checklist y cero empleados.

## Próximas entregas

**Automatización contable.** Registrar cuentas y movimientos bancarios, ingresar saldos y extractos, contrastar cuenta/fecha/moneda y sugerir coincidencias con importe, referencia y contraparte. Permitir conciliación parcial, manual y agrupada. Registrar movimientos de socios, préstamos, integraciones, gastos pagados a terceros y devoluciones. Preparar asientos balanceados con estados, aprobaciones, prevención de registración doble y exportación genérica CSV/XLSX.

**Control profesional.** Importar balance de sumas y saldos, Libro Mayor y asientos con ejemplos verificados. Generar papeles de trabajo exportables, impuestos preliminares configurables por vigencia y más informes económicos y financieros cuando existan registraciones y saldos verificables. Ampliar auditoría a pagos sin respaldo, diferencias entre períodos, activos, IVA y cierres, con seguimiento de resolución.

**Validación y publicación.** Probar sesiones, Storage y aislamiento en Supabase, verificar archivos reales de los tres orígenes, revisar la instalación y uso en un iPad físico e integrar GitHub y Vercel. El adaptador de exportación Xubio depende de la plantilla oficial validada y de una prueba real.

La asistencia por IA queda para una etapa posterior y es opcional. Los cálculos contables siguen siendo determinísticos.

## Circuito mensual ampliado

La sección **Control mensual** organiza los nueve pasos pedidos, propone tareas faltantes sin cambiar el historial y exporta checklist y papel preliminar de IVA con importes exactos. Incluye TEM Tucumán, pendiente de identificar el municipio. El alcance y los módulos restantes se detallan en [Circuito mensual](MONTHLY_WORKFLOW.md).

## Libro operativo disponible en código

La sección **Contabilidad** agrupa cuentas corrientes, caja/bancos, devengamientos y obligaciones, conciliación individual, bienes de uso, asientos y resultados. La carga manual de comprobantes está en Compras y ventas. La agenda ofrece la fuente oficial ARCA y la terminación de CUIT de la empresa, con fechas verificadas manualmente. La integración fiscal automática y las liquidaciones completas siguen pendientes.

Los nuevos registros requieren aplicar la migración del libro operativo en el proyecto Supabase de destino. El exportador XLS se basa en el modelo oficial de Xubio; falta la prueba de aceptación dentro de Xubio. El alcance, controles y límites están descritos en las reglas contables y los formatos.

## Navegación por empresa

El inicio es el selector de empresas activas. Cada empresa tiene una portada con accesos directos a vencimientos, comprobantes, cuentas corrientes, caja/bancos, impuestos y sueldos, IVA, conciliación, bienes de uso, asientos/Xubio, resultados, documentación, plan de cuentas, checklist y auditoría. Las herramientas de operación aparecen en el menú al entrar en una empresa. Cada acceso conserva organización, empresa y mes; los accesos contables incluyen `tipo` para abrir la pestaña correspondiente. «Todas las empresas» vuelve al selector.

## Preparación impositiva en orden

Dentro de cada empresa, «Comenzar preparación del mes» abre cinco pasos: plan de Xubio, compras de ARCA, ventas de ARCA, resumen Comafi y papel impositivo. Las importaciones se hacen en el paso correspondiente, con el tipo bloqueado para evitar cargas en el módulo equivocado. Compras/ventas incluyen alta manual y confirmación explícita de mes sin actividad, usando el checklist existente. La ausencia de compras se refleja como cero solo cuando fue confirmada y no hay comprobantes de esa dirección, incluidas otras monedas. El PDF bancario puede guardarse directamente como extracto del período; ese guardado no extrae sus movimientos.

La extracción automática del PDF Comafi y el papel definitivo con saldos a pagar/a favor requieren una muestra del resumen, validación de retenciones/percepciones y parámetros/saldos anteriores. No se presentan como implementados en esta entrega.
