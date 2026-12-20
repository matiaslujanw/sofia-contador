import {expect,test} from '@playwright/test';
import {createDemoWorkspace} from '../../src/lib/workspace/demo';
import {shiftMonth,todayIn} from '../../src/lib/workspace/format';
const company='10000000-0000-4000-8000-000000000010',other='10000000-0000-4000-8000-000000000011';
const month=todayIn().slice(0,7);

test('el recorrido mensual reúne impuestos y conserva datos permanentes y salida directa',async({page})=>{
 await page.goto(`/inicio?empresa=${company}&mes=${month}`);
 const main=page.getByRole('main'),nav=page.getByRole('list',{name:'Trabajo mensual'});
 await expect(nav.getByRole('link')).toHaveText(['Mes de trabajo','Documentación','Impuestos','Contabilidad','Revisión y cierre']);
 await expect(page.getByRole('region',{name:'Trabajo del mes'}).getByRole('heading',{level:2})).toHaveText(['Documentación','Impuestos','Contabilidad','Revisión y exportación']);
 const permanent=page.getByRole('list',{name:'Datos de la empresa'});
 await permanent.getByRole('link',{name:'1. Plan de cuentas de Xubio',exact:true}).click();
 await expect(page).toHaveURL(new RegExp(`cuentas.*empresa=${company}`));
 await expect(page.getByRole('combobox',{name:'Período',exact:true})).toHaveCount(0);
 await nav.getByRole('link',{name:'Mes de trabajo',exact:true}).click();
 await main.getByRole('link',{name:'Abrir módulo impositivo',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Impuestos',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Abrir papel impositivo completo',exact:true})).toBeVisible();
 await nav.getByRole('link',{name:'Revisión y cierre',exact:true}).click();await main.getByRole('link',{name:'Exportar asientos confirmados a Xubio',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Exportar a Xubio',exact:true})).toBeVisible();
 await expect(main).toContainText('No requiere importar Diario, Mayor ni Sumas y Saldos de Xubio.');
});

test('los estados de carga son por empresa y mes y nunca anuncian auditoría aprobada',async({page})=>{
 const s=createDemoWorkspace(month),p=s.periods.find(p=>p.company_id===company&&p.month.startsWith(month))!;
 s.vouchers=[];
 s.documents=[...s.documents.filter(d=>d.company_id!==company),{id:'00000000-0000-4000-8000-000000000101',organization_id:s.organization!.id,company_id:company,period_id:p.id,name:`sofia-${month}-papel-impositivo.csv`,category:'Papeles de trabajo',mime_type:'text/csv',size_bytes:1,storage_path:'synthetic',created_at:`${month}-01T12:00:00Z`}];
 await page.addInitScript(s=>localStorage.setItem('sofia-contable-demo-v1',JSON.stringify(s)),s);
 await page.goto(`/inicio?empresa=${company}&mes=${month}`);
 const workflow=page.getByLabel('Trabajo del mes');
 await expect(workflow).toContainText('Hay un papel guardado');
 await expect(workflow).toContainText('Pendiente de carga o declaración sin actividad');
 await expect(workflow).not.toContainText('Auditoría aprobada');
 await page.getByRole('combobox',{name:'Empresa',exact:true}).selectOption(other);
 await expect(workflow).not.toContainText('Hay un papel guardado');
 await page.getByRole('combobox',{name:'Empresa',exact:true}).selectOption(company);
 await expect(workflow).toContainText('Hay un papel guardado');
 await page.getByRole('combobox',{name:'Período',exact:true}).selectOption(shiftMonth(month,-1));
 await expect(workflow).not.toContainText('Hay un papel guardado');
 await page.getByRole('combobox',{name:'Período',exact:true}).selectOption(month);
 await expect(page).toHaveURL(new RegExp(`mes=${month}`));
 await page.reload();await expect(workflow).toContainText('Hay un papel guardado');
});
