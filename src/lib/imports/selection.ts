import type { ImportKind, SourceTable } from './index';

/** Original source row numbers, never positions in a filtered preview. */
export function validateExcludedRows(kind: ImportKind, table: SourceTable, rows: readonly number[] = []) {
  if (rows.length > 5000 || (kind === 'accounts' && rows.length)) throw new Error('La exclusión de filas solo está disponible para compras y ventas.');
  const available = new Set(table.rows.map(row => row.row));
  if (new Set(rows).size !== rows.length || rows.some(row => !Number.isSafeInteger(row) || !available.has(row))) throw new Error('La selección contiene filas inexistentes o repetidas. Volvé a elegir las facturas.');
  return [...rows].sort((a, b) => a - b);
}

export function importSelectionKey(sourceHash: string, excludedRows: readonly number[]) {
  return JSON.stringify({ source_sha256: sourceHash, excluded_rows: [...excludedRows].sort((a,b)=>a-b) });
}

export function exclusionRecord(sourceHash: string, selectionHash: string, rows: readonly number[]) {
  return new File([
    'original_sha256;seleccion_sha256;fila_original;decision\r\n' +
    rows.map(row => `${sourceHash};${selectionHash};${row};Excluida de la importacion para revision o carga manual`).join('\r\n'),
  ], `exclusiones-${selectionHash}.csv`, {type:'text/csv'});
}
