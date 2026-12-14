import { triggerBlobDownload } from '../../../lib/api-client';
import type { ShiftAssignmentView } from '../types/shift.types';

function escapeCsvCell(value: string): string {
  const sanitized = value.replace(/"/g, '""');
  return `"${sanitized}"`;
}

/**
 * Exporta las asignaciones visibles del calendario a un archivo CSV con BOM UTF-8
 * compatible directamente con Microsoft Excel (acentos y columnas preservadas).
 */
export function exportShiftsToExcelCsv(
  assignments: ShiftAssignmentView[],
  branchName: string,
  fromDate: string,
  toDate: string,
): void {
  const headers = [
    'Fecha inicio',
    'Fecha fin',
    'Turno',
    'Horario',
    'Asignación',
    'Notas',
  ];

  const sorted = [...assignments].sort((a, b) => {
    const dateDiff = a.shiftDate.localeCompare(b.shiftDate);
    if (dateDiff !== 0) return dateDiff;
    return (a.template.sortOrder ?? 99) - (b.template.sortOrder ?? 99);
  });

  const rows = sorted.map((item) => [
    item.shiftDate,
    item.endDate,
    item.template.name,
    `${item.startTime} - ${item.endTime}`,
    item.displayLabel,
    item.notes ?? '',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((row) => row.map(escapeCsvCell).join(';')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  });

  const safeBranch = branchName
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');

  triggerBlobDownload(
    blob,
    `turnos-${safeBranch || 'sucursal'}-${fromDate}-a-${toDate}.csv`,
  );
}

/**
 * Abre la vista de impresión / Guardar como PDF del navegador respetando
 * las clases `no-print` del panel.
 */
export function printShiftsToPdf(): void {
  window.print();
}
