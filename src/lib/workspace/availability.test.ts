import {expect,test} from 'vitest';
import {createDemoWorkspace} from './demo';
import {availableFeatures,sectionAvailable} from './availability';
import {reviewAccountingMonth} from '@/lib/accounting/monthly-audit';
import {emptyAuditMapping} from '@/lib/accounting/xubio-audit';
test('conserva tareas base sin presentar módulos SQL ausentes como disponibles',()=>{
 const state=createDemoWorkspace('2026-10');state.accountingReady=false;state.operatingVersion=0;state.core={...state.core!,ready:false};state.companyDeletionReady=false;
 for(const section of ['exportar','contabilidad','nucleo','diario','mayor','balance','bancos','impuestos','estados'] as const)expect(sectionAvailable(state,section)).toBe(false);
 for(const section of ['preparacion','comprobantes','cuentas','cartera','fiscal','xubio','cierre','documentacion'] as const)expect(sectionAvailable(state,section)).toBe(true);
 expect(availableFeatures(state)).toEqual({book:false,proposals:false,core:false,deletion:false});
 const review=reviewAccountingMonth({state,company:state.companies[0],month:'2026-10',reports:{},audit:{ready:false,findings:[],issues:[],groups:[]},banks:[],mapping:emptyAuditMapping,coverage:false});expect(review.controls.every(c=>sectionAvailable(state,c.section))).toBe(true);
});
test('las capacidades verificadas se distinguen de una versión desconocida',()=>{
 const state=createDemoWorkspace('2026-10');state.operatingVersion=0;expect(availableFeatures(state)).toMatchObject({book:true,proposals:false,core:true});state.operatingVersion=2;expect(availableFeatures(state).proposals).toBe(true);delete state.core;delete state.companyDeletionReady;expect(availableFeatures(state)).toMatchObject({core:false,deletion:false});
});
