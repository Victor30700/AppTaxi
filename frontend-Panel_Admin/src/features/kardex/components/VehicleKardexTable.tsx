import { ArrowRight, Eye, History, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTimeBo, formatShortDateBo } from '../../../lib/formatters';
import { Badge, Button, UnitBadge } from '../../../ui';
import {
  formatChangedFieldLabel,
  formatPhotoTagLabel,
  VEHICLE_KARDEX_TYPE_META,
} from '../lib/kardex-labels';
import type { VehicleKardexItemView } from '../types/kardex.types';
import type { EvidenceComparisonData } from './KardexEvidenceModal';

interface VehicleKardexTableProps {
  items: VehicleKardexItemView[];
  onInspectEvidence: (evidence: EvidenceComparisonData) => void;
  showPlateLinks?: boolean;
  caption?: string;
}

function buildPhotoEvidence(item: VehicleKardexItemView): EvidenceComparisonData {
  const tagLabel = formatPhotoTagLabel(
    item.newPhoto?.tag ?? item.previousPhoto?.tag,
  );
  return {
    title: `${tagLabel} — ${item.primaryVehicle.plate}`,
    subtitle: `${formatDateTimeBo(item.eventDate)} · ${item.reason}`,
    previousLabel: item.previousPhoto
      ? formatPhotoTagLabel(item.previousPhoto.tag)
      : 'Sin foto previa',
    previousUrl: item.previousPhoto?.photoUrl ?? null,
    newLabel: item.newPhoto
      ? formatPhotoTagLabel(item.newPhoto.tag)
      : 'Sin foto nueva',
    newUrl: item.newPhoto?.photoUrl ?? null,
  };
}

function renderMobileCell(item: VehicleKardexItemView) {
  if (!item.mobileNumber && !item.previousMobileNumber) {
    return <span className="text-xs text-[var(--text-tertiary)]">—</span>;
  }

  if (
    item.previousMobileNumber &&
    item.mobileNumber &&
    item.previousMobileNumber !== item.mobileNumber
  ) {
    return (
      <div className="inline-flex items-center gap-1.5">
        <UnitBadge unitNumber={item.previousMobileNumber} size="sm" tone="obsidian" />
        <ArrowRight className="h-3.5 w-3.5 text-[var(--text-tertiary)]" aria-hidden="true" />
        <UnitBadge unitNumber={item.mobileNumber} size="sm" tone="lime" />
      </div>
    );
  }

  return (
    <UnitBadge
      unitNumber={item.mobileNumber ?? item.previousMobileNumber ?? ''}
      size="sm"
      tone="obsidian"
    />
  );
}

function renderVehiclesCell(
  item: VehicleKardexItemView,
  showPlateLinks: boolean,
) {
  const plateLink = (plate: string) =>
    showPlateLinks ? (
      <Link
        to={`/kardex/vehicles/${encodeURIComponent(plate)}`}
        className="tabular-nums font-bold text-[var(--text-primary)] underline-offset-2 hover:text-[var(--accent-periwinkle)] hover:underline"
      >
        {plate}
      </Link>
    ) : (
      <span className="tabular-nums font-bold text-[var(--text-primary)]">
        {plate}
      </span>
    );

  const hasSwap =
    item.outgoingVehicle &&
    item.incomingVehicle &&
    item.outgoingVehicle.id !== item.incomingVehicle.id;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
        {plateLink(item.primaryVehicle.plate)}
        <span className="text-xs text-[var(--text-secondary)]">
          {item.primaryVehicle.brandModel}
        </span>
      </div>

      {hasSwap && item.outgoingVehicle && item.incomingVehicle && (
        <div className="inline-flex flex-wrap items-center gap-1 text-[11.5px] text-[var(--text-secondary)]">
          <span className="tabular-nums font-medium">
            {item.outgoingVehicle.plate}
          </span>
          <ArrowRight className="h-3 w-3 text-[var(--text-tertiary)]" aria-hidden="true" />
          <span className="tabular-nums font-semibold text-[var(--text-primary)]">
            {item.incomingVehicle.plate}
          </span>
        </div>
      )}
    </div>
  );
}

function renderDetailCell(
  item: VehicleKardexItemView,
  onInspectEvidence: (evidence: EvidenceComparisonData) => void,
) {
  const fieldLabel = formatChangedFieldLabel(item.changedField);
  const hasPhoto = Boolean(item.previousPhoto || item.newPhoto);

  return (
    <div className="flex flex-col gap-1.5">
      {fieldLabel && (
        <div className="inline-flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-[var(--text-primary)]">
            {fieldLabel}:
          </span>
          <span className="rounded-md bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[var(--text-secondary)]">
            {item.previousValue ?? '—'}
          </span>
          <ArrowRight className="h-3 w-3 text-[var(--text-tertiary)]" aria-hidden="true" />
          <span className="rounded-md bg-[var(--bg-surface-muted)] px-1.5 py-0.5 font-semibold text-[var(--text-primary)]">
            {item.newValue ?? '—'}
          </span>
        </div>
      )}

      <p className="text-[12.5px] leading-snug text-[var(--text-secondary)]">
        {item.reason}
      </p>

      {hasPhoto && (
        <div className="pt-0.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" strokeWidth={1.9} />}
            onClick={() => onInspectEvidence(buildPhotoEvidence(item))}
          >
            Ver evidencia fotográfica
          </Button>
        </div>
      )}
    </div>
  );
}

export function VehicleKardexTable({
  items,
  onInspectEvidence,
  showPlateLinks = true,
  caption = 'Historial de movimientos de Kardex de vehículos',
}: VehicleKardexTableProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-[22px] border border-dashed border-[var(--border-dashed)] bg-[var(--bg-surface-muted)] px-6 py-14 text-center">
        <History
          className="h-9 w-9 text-[var(--text-tertiary)]"
          strokeWidth={1.6}
          aria-hidden="true"
        />
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          Sin movimientos registrados
        </p>
        <p className="max-w-md text-xs text-[var(--text-secondary)]">
          No se encontraron registros en el Kardex con los filtros aplicados.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Vista móvil (tarjetas apiladas) */}
      <div className="flex flex-col gap-3 md:hidden">
        {items.map((item) => {
          const meta = VEHICLE_KARDEX_TYPE_META[item.movementType] ?? {
            label: item.movementType,
            variant: 'neutral' as const,
          };
          return (
            <article
              key={item.id}
              className="flex flex-col gap-3 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={meta.variant}>{meta.label}</Badge>
                <span
                  title={formatDateTimeBo(item.eventDate)}
                  className="tabular-nums text-[11.5px] font-medium text-[var(--text-secondary)]"
                >
                  {formatShortDateBo(item.eventDate)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-2.5">
                {renderVehiclesCell(item, showPlateLinks)}
                {renderMobileCell(item)}
              </div>

              <div className="border-t border-[var(--border-subtle)] pt-2.5">
                {renderDetailCell(item, onInspectEvidence)}
              </div>

              <div className="flex items-center gap-1.5 border-t border-[var(--border-subtle)] pt-2 text-[11.5px] text-[var(--text-tertiary)]">
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Registrado por {item.recordedBy.fullName}</span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Vista escritorio (tabla Bento) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              <th scope="col" className="pb-3 pr-4">
                Fecha
              </th>
              <th scope="col" className="pb-3 pr-4">
                Movimiento
              </th>
              <th scope="col" className="pb-3 pr-4">
                Vehículo(s)
              </th>
              <th scope="col" className="pb-3 pr-4">
                Móvil
              </th>
              <th scope="col" className="pb-3 pr-4">
                Detalle y motivo
              </th>
              <th scope="col" className="pb-3">
                Registrado por
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {items.map((item) => {
              const meta = VEHICLE_KARDEX_TYPE_META[item.movementType] ?? {
                label: item.movementType,
                variant: 'neutral' as const,
              };
              return (
                <tr
                  key={item.id}
                  className="align-top transition-colors hover:bg-[var(--bg-surface-muted)]/60"
                >
                  <td
                    title={formatDateTimeBo(item.eventDate)}
                    className="tabular-nums whitespace-nowrap py-3.5 pr-4 text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {formatShortDateBo(item.eventDate)}
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </td>
                  <td className="py-3.5 pr-4">
                    {renderVehiclesCell(item, showPlateLinks)}
                  </td>
                  <td className="py-3.5 pr-4">{renderMobileCell(item)}</td>
                  <td className="max-w-[560px] py-3.5 pr-4">
                    {renderDetailCell(item, onInspectEvidence)}
                  </td>
                  <td className="whitespace-nowrap py-3.5 text-xs font-medium text-[var(--text-secondary)]">
                    {item.recordedBy.fullName}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
