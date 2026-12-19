import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
// NODE_ENV=production must reject even SOFIA_DEMO_MODE=1 on localhost. Never relax the private gate for tests.
for(const route of ['inicio','comprobantes','contabilidad','xubio','portal','datos','exportar','impuestos'])test(`producción exige acceso privado en ${route}`,async({page})=>{
 await page.goto(`/${route}?empresa=10000000-0000-4000-8000-000000000010&mes=2026-10`);await expect(page).toHaveURL(/\/ingresar/);await expect(page.getByRole('main')).not.toContainText('Proveedor sintético');
});
test('producción conserva disponibles las instrucciones SQL sin exponer registros privados',async({request})=>{
 for(const name of ['activar-libro-operativo.sql','activar-frecuencia-bienes.sql','activar-propuestas-contables.sql','verificar-activacion.sql']){const response=await request.get('/'+name);expect(response.status()).toBe(200);expect(await response.text()).toBe(await readFile('public/'+name,'utf8'));}
});
test('el ejemplo de IVA también requiere sesión privada',async({page})=>{await page.goto('/fiscal?mes=2026-10&tipo=ejemplo-iva');await expect(page).toHaveURL(/\/ingresar/);await expect(page.getByRole('main')).not.toContainText('Cliente A');});
test('el cruce Libro IVA requiere sesión privada',async({page})=>{await page.goto('/impuestos?mes=2026-10&tipo=control-iva');await expect(page).toHaveURL(/\/ingresar/);await expect(page.getByRole('main')).not.toContainText('Control de Libro IVA');});
