"use client";

import { useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Download, FileSpreadsheet, UploadCloud } from "lucide-react";
import {
  fieldsFor, IMPORT_MAX_BYTES, previewImport, readSource, suggestMapping, templateCsv,
  type ColumnMapping, type DecimalFormat, type ImportKind, type SourceTable,
} from "@/lib/imports";

const kinds: { value: ImportKind; label: string; template: string }[] = [
  { value: "purchases", label: "Compras · comprobantes recibidos", template: "compras" },
  { value: "sales", label: "Ventas · comprobantes emitidos", template: "ventas" },
  { value: "accounts", label: "Plan de cuentas", template: "plan-de-cuentas" },
];

const accountKinds = {
  asset: "Activo", liability: "Pasivo", equity: "Patrimonio neto",
  revenue: "Ingresos", cost: "Costos", expense: "Gastos",
};
const previewPageSize = 8;

function outcomeMessage({ row_count, duplicate_count, reused }: Outcome, kind: ImportKind) {
  if (reused) return kind === "accounts" ? "Este archivo del plan ya está guardado para esta empresa." : "Este archivo ya se había importado para este tipo y período.";
  const saved = row_count === 1 ? "Se guardó 1 fila." : `Se guardaron ${row_count} filas.`;
  const skipped = duplicate_count === 1 ? "Se omitió 1 duplicado." : `Se omitieron ${duplicate_count} duplicados.`;
  return `${saved} ${skipped}`;
}

type Outcome = { row_count: number; duplicate_count: number; reused: boolean };
type ImportRequest = { file: File; kind: ImportKind; mapping: ColumnMapping; excludedRows?: number[]; decimal: DecimalFormat };
type ImportPanelProps = {
  month: string;
  disabled?: boolean;
  initialKind?: ImportKind;
  lockedKind?: boolean;
  onConfirm: (input: ImportRequest) => Promise<Outcome>;
};

export function ImportPanel({ month, disabled = false, initialKind = "purchases", lockedKind = false, onConfirm }: ImportPanelProps) {
  const fileInput = useId();
  const uploadRequest = useRef(0);
  const [kind, setKind] = useState<ImportKind>(initialKind);
  const [decimal, setDecimal] = useState<DecimalFormat>("auto");
  const [file, setFile] = useState<File | null>(null);
  const [table, setTable] = useState<SourceTable | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [reviewedMonth, setReviewedMonth] = useState("");
  const [page, setPage] = useState(0);
  const [excludedRows, setExcludedRows] = useState<number[]>([]);
  const [selectionPage, setSelectionPage] = useState(0);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const fields = useMemo(() => fieldsFor(kind), [kind]);
  const preview = useMemo(() => table ? previewImport(kind, table, mapping, { month, decimal, excludedRows }) : null,
    [decimal, kind, mapping, month, table, excludedRows]);
  const rowCount = preview ? preview.accounts.length + preview.vouchers.length : 0;
  const pageCount = Math.ceil(rowCount / previewPageSize);
  const visiblePage = Math.max(0, Math.min(page, pageCount - 1));
  const pageStart = visiblePage * previewPageSize;
  const reviewed = reviewedMonth === month;
  const hasErrors = preview?.issues.some(({ severity }) => severity === "error") ?? false;
  const templateName = kinds.find(({ value }) => value === kind)!.template;
  const templateLink = `data:text/csv;charset=utf-8,${encodeURIComponent(templateCsv(kind))}`;

  function changeKind(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as ImportKind;
    setKind(next);
    setExcludedRows([]);
    setSelectionPage(0);
    setMapping(table ? suggestMapping(next, table.headers) : {});
    setReviewedMonth("");
    setPage(0);
    setOutcome(null);
    setError("");
  }

  function assignColumn(key: string, column: string) {
    setMapping((current) => {
      const next = { ...current };
      if (column === "") delete next[key];
      else next[key] = Number(column);
      return next;
    });
    setReviewedMonth("");
    setPage(0);
    setOutcome(null);
    setError("");
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = "";
    if (!selected) return;
    const request = ++uploadRequest.current;
    setReviewedMonth("");
    setPage(0);
    setOutcome(null);
    setError("");
    setExcludedRows([]);
    setSelectionPage(0);
    setFile(null);
    setTable(null);
    setMapping({});
    if (selected.size > IMPORT_MAX_BYTES) {
      setError("El archivo supera el límite de 3 MiB.");
      setReading(false);
      return;
    }
    setReading(true);
    try {
      const source = await readSource(await selected.arrayBuffer(), selected.name);
      if (request !== uploadRequest.current) return;
      setFile(selected);
      setTable(source);
      setMapping(suggestMapping(kind, source.headers));
    } catch (reason) {
      if (request === uploadRequest.current) {
        setError(reason instanceof Error ? reason.message : "No se pudo leer el archivo.");
      }
    } finally {
      if (request === uploadRequest.current) setReading(false);
    }
  }

  async function confirm() {
    if (!file || !reviewed || !rowCount || hasErrors || disabled || saving || outcome) return;
    setSaving(true);
    setError("");
    try {
      const saved = await onConfirm({ file, kind, mapping, decimal, excludedRows });
      setOutcome(saved);
      setReviewedMonth("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo confirmar la importación.");
    } finally {
      setSaving(false);
    }
  }

  function toggleExcluded(row: number) {
    setExcludedRows(current => current.includes(row) ? current.filter(value => value !== row) : [...current, row]);
    setReviewedMonth('');
    setPage(0);
    setOutcome(null);
    setError('');
  }
  function sourceCell(row: SourceTable['rows'][number], key: string) {
    const index = mapping[key];
    return index === undefined || index < 0 ? '—' : row.cells[index] || '—';
  }

  function columnField({ key, label, required }: (typeof fields)[number]) {
    return (
      <label className="field" key={key}>
        <span>{label}{required ? " *" : ""}</span>
        <select
          className="control" value={mapping[key] ?? ""} disabled={disabled || saving}
          onChange={(event) => assignColumn(key, event.target.value)}
        >
          <option value="">{required ? "Asignar columna" : "Sin asignar"}</option>
          {['vat','taxable'].includes(key)&&kind!=='accounts'&&<option value={-1}>Sumar importes informados por alícuota</option>}
          {table?.headers.map((header, index) => (
            <option key={index} value={index}>{index + 1} · {header || "Sin encabezado"}</option>
          ))}
        </select>
      </label>
    );
  }

  function useVatBreakdown(){if(!table||kind==='accounts')return;const hints=suggestMapping(kind,table.headers),rates=Object.fromEntries(Object.entries(hints).filter(([key])=>key.startsWith('vat_rate_')||key.startsWith('taxable_rate_'))),totals=Object.fromEntries(['vat','taxable'].filter(field=>Object.keys(rates).some(key=>key.startsWith(`${field}_rate_`))).map(field=>[field,-1]));setMapping(current=>({...current,...rates,...totals}));setReviewedMonth('');setOutcome(null);setError('');}
  const canSumVat=kind!=='accounts'&&!!table&&Object.keys(suggestMapping(kind,table.headers)).some(key=>key.startsWith('vat_rate_'));
  const confirmationReason=disabled?'El período o tus permisos no admiten importaciones.':hasErrors?`Hay ${preview?.issues.filter(i=>i.severity==='error').length} observaciones por corregir. Revisá el detalle de filas y columnas.`:!rowCount?'No hay filas válidas para importar.':!reviewed?'Marcá «Verifiqué la asignación y los datos del archivo» después de revisar la vista previa.':'';
  const optionalFields = fields.filter(({ required }) => !required);
  const assignedOptionalFields = optionalFields.filter(({ key }) => mapping[key] !== undefined).length;

  return (
    <section className="panel grid gap-5" aria-label="Importar datos">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><FileSpreadsheet size={19} aria-hidden="true" /> Importar datos</h2>
          <p className="muted mt-1 text-sm">Revisá las columnas y los importes antes de guardar. Los formatos externos se cargan con asignación manual.</p>
        </div>
        <a className="button button-secondary" href={templateLink} download={`sofia-${templateName}.csv`}>
          <Download size={16} aria-hidden="true" /> Plantilla CSV
        </a>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="field">
          <span>Tipo de importación</span>
          <select className="control" value={kind} onChange={changeKind} disabled={lockedKind || disabled || reading || saving}>
            {kinds.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {kind !== "accounts" && (
          <label className="field">
            <span>Separador decimal en texto</span>
            <select
              className="control"
              value={decimal}
              onChange={(event) => {
                setDecimal(event.target.value as DecimalFormat);
                setReviewedMonth("");
                setPage(0);
                setOutcome(null);
                setError("");
              }}
              disabled={disabled || saving}
            >
              <option value="auto">Detectar automáticamente</option>
              <option value="comma">Coma decimal (1.234,56)</option>
              <option value="point">Punto decimal (1,234.56)</option>
            </select>
          </label>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          id={fileInput} type="file" accept=".csv,.xls,.xlsx"
          className="peer sr-only" onChange={chooseFile}
          disabled={disabled || saving || reading}
        />
        <label
          className={`button button-secondary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${disabled || saving || reading ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
          htmlFor={fileInput}
        >
          <UploadCloud size={16} aria-hidden="true" />
          {reading ? "Leyendo archivo…" : file ? "Cambiar archivo" : "Elegir archivo"}
        </label>
        <p className="muted min-w-0 break-all text-sm" aria-live="polite">
          {file ? file.name : "CSV, XLS o XLSX · hasta 3 MiB y 5.000 filas"}
        </p>
      </div>

      {disabled && <p className="notice">El período seleccionado no admite importaciones.</p>}
      {error && <div className="notice notice-error" role="alert"><p>{error}</p>{error.includes('activar la tolerancia')&&<div className="heading-actions mt-3"><a className="button button-secondary" href="/activar-tolerancia-centavo.sql" download>Descargar actualización de tolerancia</a><a className="text-button" href="https://github.com/matiaslujanw/sofia-contador/blob/main/docs/ROUNDING_TOLERANCE.md" target="_blank" rel="noreferrer">Instrucciones para Supabase</a></div>}</div>}
      {outcome && excludedRows.length > 0 && <p className="notice notice-warning">Se excluyeron {excludedRows.length} filas. No se importaron esas facturas; podés cargarlas con «Cargar comprobante manual». El original y el registro de selección se conservan.</p>}
      {outcome && (
        <p className="notice notice-success" role="status">{outcomeMessage(outcome,kind)}</p>
      )}
      {file&&!outcome&&!saving&&<p className="notice notice-warning">Vista previa sin guardar. Revisá los datos y presioná Confirmar importación para conservarlos al salir.</p>}

      {table && preview && (
        <>
          {!outcome&&<div className="notice" aria-label="Estado de confirmación">
            <strong>{hasErrors?'Importación pendiente de corregir':`${rowCount} filas listas para revisión`}</strong>
            {confirmationReason&&<p className="mt-2">{confirmationReason}</p>}
            {kind!=='accounts'&&<p className="mt-2 text-sm">El IVA puede incluir 10,5 %, 21 % y otras alícuotas. Se importan sus importes, sin aplicar un porcentaje fijo.</p>}
            {table&&kind!=='accounts'&&<p className="mt-2 text-sm">IVA total: {mapping.vat===-1?'suma de las columnas por alícuota':table.headers[mapping.vat]??'sin asignar'}. Neto gravado: {mapping.taxable===-1?'suma de las bases por alícuota':table.headers[mapping.taxable]??'sin asignar'}.</p>}
            {canSumVat&&<div className="mt-3"><button type="button" className="button button-secondary" disabled={disabled||saving} onClick={useVatBreakdown}>Usar totales de todas las alícuotas</button></div>}
          </div>}
          <div className="grid gap-3">
            <div>
              <h3 className="font-semibold">Asignación de columnas</h3>
              <p className="muted mt-1 text-sm">
                Tomamos los encabezados de la primera fila con datos. Para cambiar un valor, corregí el archivo y volvé a cargarlo.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {fields.filter(({ required }) => required).map(columnField)}
            </div>
            <details>
              <summary className="cursor-pointer py-2 text-sm font-semibold">
                Campos opcionales{assignedOptionalFields > 0 && ` · ${assignedOptionalFields} asignados`}
              </summary>
              <div className="grid gap-3 pt-2 sm:grid-cols-2 xl:grid-cols-3">{optionalFields.map(columnField)}</div>
            </details>
          </div>

          <div className="grid gap-3" aria-live="polite">
            <div>
              <h3 className="font-semibold">Vista previa</h3>
              <p className="muted mt-1 text-sm">
                {rowCount} {rowCount === 1 ? "fila válida" : "filas válidas"} de {table.rows.length}.
                {preview.duplicates > 0 && ` Se omitirán ${preview.duplicates} filas repetidas del archivo.`}
              </p>
            </div>
            {kind !== 'accounts' && !outcome && <details className="panel" aria-label="Seleccionar facturas">
              <summary className="cursor-pointer py-2 font-semibold">Elegir facturas para importar · {excludedRows.length} excluidas</summary>
              <p className="muted text-sm my-3">Excluí la factura que quieras cargar manualmente. No se modifica el archivo ni se borran comprobantes guardados. Podés restaurarla antes de confirmar.</p>
              <div className="table-wrap"><table><thead><tr><th>Fila original</th><th>Fecha</th><th>Comprobante</th><th>Contraparte</th><th>Total</th><th>Selección</th></tr></thead><tbody>
                {table.rows.slice(selectionPage * previewPageSize, (selectionPage + 1) * previewPageSize).map(row => <tr key={row.row}>
                  <td>{row.row}</td><td>{sourceCell(row,'date')}</td><td>{sourceCell(row,'receipt_type')} {sourceCell(row,'point_of_sale')}-{sourceCell(row,'receipt_number')}</td><td>{sourceCell(row,'counterparty_name')}</td><td>{sourceCell(row,'total')}</td>
                  <td><button type="button" className="button button-secondary" disabled={disabled || saving} onClick={() => toggleExcluded(row.row)}>{excludedRows.includes(row.row) ? 'Restaurar' : 'Excluir'} fila {row.row}</button>{excludedRows.includes(row.row) && <small>Excluida · no se importará</small>}</td>
                </tr>)}
              </tbody></table></div>
              {table.rows.length > previewPageSize && <div className="heading-actions mt-3"><button type="button" className="button button-secondary" disabled={selectionPage===0} onClick={()=>setSelectionPage(selectionPage-1)}>Facturas anteriores</button><span>Página {selectionPage+1} de {Math.ceil(table.rows.length/previewPageSize)}</span><button type="button" className="button button-secondary" disabled={(selectionPage+1)*previewPageSize>=table.rows.length} onClick={()=>setSelectionPage(selectionPage+1)}>Facturas siguientes</button></div>}
            </details>}
            {excludedRows.length > 0 && !outcome && <p className="notice notice-warning">{excludedRows.length} filas excluidas: {excludedRows.slice().sort((a,b)=>a-b).join(', ')}. No se importarán. Cargalas manualmente después si corresponde.</p>}
            {preview.issues.length > 0 && (
              <div className={`notice ${hasErrors ? "notice-error" : "notice-warning"}`} role={hasErrors ? "alert" : "status"}>
                <ul className="grid list-disc gap-1 pl-5">
                  {preview.issues.slice(0, 10).map(({ row, field, message }, index) => (
                    <li key={index}>
                      {row > 0 && `Fila ${row} · ${fields.find(({ key }) => key === field)?.label ?? field}. `}
                      {message}
                      {kind !== 'accounts' && row > 0 && !outcome && <button type="button" className="text-button ml-3" disabled={disabled || saving} onClick={()=>toggleExcluded(row)}>Excluir fila {row}</button>}
                    </li>
                  ))}
                </ul>
                {preview.issues.length > 10 && <p className="mt-2">Quedan {preview.issues.length - 10} observaciones. {hasErrors?"Corregí las primeras para volver a validar.":"Son advertencias para revisar antes de confirmar."}</p>}
              </div>
            )}
            {preview.vouchers.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Fecha</th><th>Comprobante</th><th>Contraparte</th><th>IVA</th><th>Total</th></tr></thead>
                  <tbody>
                    {preview.vouchers.slice(pageStart, pageStart + previewPageSize).map((voucher, index) => (
                      <tr key={index}>
                        <td>{voucher.date}</td>
                        <td>{voucher.receipt_type} {String(voucher.point_of_sale).padStart(5, "0")}-{String(voucher.receipt_number).padStart(8, "0")}</td>
                        <td>{voucher.counterparty_name}</td>
                        <td className="tabular-nums">{voucher.currency} {voucher.vat.replace(".", ",")}<small>{Object.entries(voucher.vat_breakdown??{}).filter(([,amount])=>BigInt(amount.replace(".",""))!==0n).map(([rate,amount])=>`${rate.replace(".",",")} %: ${amount.replace(".",",")}`).join(" · ")}</small></td>
                        <td className="tabular-nums">{voucher.currency} {voucher.total.replace(".", ",")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {preview.accounts.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Código</th><th>Cuenta</th><th>Rubro</th><th>Cuenta padre</th><th>Estado</th></tr></thead>
                  <tbody>
                    {preview.accounts.slice(pageStart, pageStart + previewPageSize).map((account) => (
                      <tr key={account.code}>
                        <td>{account.code}</td><td>{account.name}</td><td>{accountKinds[account.kind]}</td>
                        <td>{account.parent_code ?? "—"}</td><td>{account.status === "active" ? "Activa" : "Inactiva"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {pageCount > 1 && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <button type="button" className="button button-secondary" disabled={visiblePage === 0}
                  onClick={() => setPage(visiblePage - 1)}>Anterior</button>
                <p className="muted px-2">Página {visiblePage + 1} de {pageCount}</p>
                <button type="button" className="button button-secondary" disabled={visiblePage + 1 === pageCount}
                  onClick={() => setPage(visiblePage + 1)}>Siguiente</button>
              </div>
            )}
          </div>

          {!outcome && (
            <div className="grid gap-3" aria-label="Confirmar archivo">
              {confirmationReason&&<p className="notice" id={`${fileInput}-confirm-reason`}>{confirmationReason}</p>}
              <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={reviewed} disabled={disabled || saving || hasErrors || !rowCount}
                  onChange={(event) => setReviewedMonth(event.target.checked ? month : "")} />
                Verifiqué la asignación y los datos del archivo
              </label>
              <button
                className="button button-primary" type="button"
                disabled={disabled || saving || !reviewed || hasErrors || !rowCount}
                aria-describedby={confirmationReason?`${fileInput}-confirm-reason`:undefined}
                onClick={confirm}
              >
                {saving ? "Guardando…" : "Confirmar importación"}
              </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
