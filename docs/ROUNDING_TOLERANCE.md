# Admitir diferencias de un centavo

La usuaria autoriza una diferencia de hasta **±0,01 por comprobante** entre el total y la suma de netos, exento, IVA y otros tributos. Se conservan todos los importes originales y el archivo fuente. No se modifica IVA, neto, total ni se inventa una imputación fiscal para forzar igualdad.

## Uso

Actualizar la app, volver a elegir el archivo, revisar la advertencia «Diferencia de redondeo admitida» y marcar la revisión habitual. Con los demás datos válidos, la casilla y Confirmar importación quedan habilitados. Diferencias de ±0,02 o más siguen bloqueadas. La diferencia se calcula y se muestra al consultar/revisar el comprobante guardado.

Navegador y servidor usan la misma regla en centavos enteros. Se mantienen los controles de desglose de IVA y de bases por alícuota, fechas, empresa/CUIT, dirección, signos, duplicados y períodos. La tolerancia aplica únicamente a la suma final del comprobante; no se aplica al balance de asientos, conciliación ni liquidaciones de IVA por alícuota.

## Activación necesaria en Supabase

La tabla existente tiene `vouchers_total_matches_components`, que exigía igualdad exacta. Publicar en Vercel no actualiza esa restricción. Se entrega la migración `supabase/migrations/20261128000200_voucher_rounding_tolerance.sql`, también descargable en la aplicación como **/activar-tolerancia-centavo.sql**.

Una persona con acceso administrador al proyecto correcto debe revisar y ejecutar **solo ese archivo**, desde SQL Editor o mediante el flujo de migraciones de la organización. [Cómo identificar el proyecto de la app](etapa-1/ACTIVACION.md). No ejecutar archivos de pruebas en producción.

El archivo cambia exclusivamente esa restricción, dentro de una transacción, por:

```sql
check (abs(total - (taxable + untaxed + exempt + vat + other_taxes)) <= 0.01)
```

No actualiza/importa/borra comprobantes, no cambia permisos ni requiere el núcleo o libro operativo. Se puede reaplicar. Incluye espera de bloqueo limitada a cinco segundos; si no puede adquirirlo, la transacción falla sin una activación parcial y se debe reintentar en otro momento.

Si la base real mantiene la restricción anterior, la confirmación devuelve un aviso específico de activación y ofrece descargar el SQL. No anuncia una importación exitosa. El original subido puede permanecer archivado, pero el RPC financiero revierte todo el lote fallido. Después de activar, se puede reintentar el archivo.

En esta entrega no se ejecutó SQL en Supabase ni se verificó la base de producción: esta sesión no dispone de conexión administrativa, herramientas Supabase ni variables de conexión a esa base. La autorización para publicar código en GitHub no proporciona esa conexión.

## Contabilización

La importación tolerada no autoriza asientos desbalanceados. Para un comprobante con diferencia se debe preparar un asiento balanceado y elegir el tratamiento/cuenta de redondeo. El contabilizador automático y las propuestas Xubio lo señalan expresamente en lugar de modificar importes o exportar un asiento desbalanceado. Cuentas corrientes conservan el total real; el papel fiscal conserva el IVA original.

## Verificación

136 pruebas unitarias en 20 archivos: compras/ventas/NC, diferencias de ambos signos, rechazo >0,01, IVA original conservado, validación compartida del servidor y aviso sin falso éxito ante restricción anterior. Cinco recorridos web Chromium únicos: IVA mixto, rechazo >0,01, confirmación/recarga con +0,01 y −0,01, y regresión de importación ARCA/CUIT. El detalle de revisión comprueba el IVA por su campo, evitando confundirlo con una parte del texto del total.

PostgreSQL 17.12 local: nueve migraciones, workflows, libro, núcleo, eliminación, concurrencia y prueba de tolerancia. También base original + eliminación/tolerancia sin núcleo. RPC real importa cuatro casos sintéticos sin alterar componentes, permite reintento sin duplicados, rechaza 0,02 con rollback completo, conserva validación exacta del desglose IVA y rechaza al rol de consulta. La activación y aceptación con sesión Supabase real permanecen pendientes.
