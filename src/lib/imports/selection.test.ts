import {expect,test} from 'vitest';
import {createHash} from 'node:crypto';
import {exclusionRecord,importSelectionKey} from './selection';
test('la selección conserva su identidad al reordenarse y distingue facturas excluidas',async()=>{
 const original='a'.repeat(64),hash=(rows:number[])=>createHash('sha256').update(importSelectionKey(original,rows)).digest('hex');
 expect(hash([3,4])).toBe(hash([4,3]));expect(hash([3])).not.toBe(hash([4]));expect(hash([3])).not.toBe(original);
 const file=exclusionRecord(original,hash([3]),[3]);expect(file.name).toBe(`exclusiones-${hash([3])}.csv`);expect(await file.text()).toContain(`${original};${hash([3])};3;Excluida`);
});
