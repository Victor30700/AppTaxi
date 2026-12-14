import { ArrowRight, Eye, History, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTimeBo } from '../../../lib/formatters';
import { Badge, Button, UnitBadge } from '../../../ui';
import {
  DRIVER_KARDEX_TYPE_META,
  formatChangedFieldLabel,
  formatDocumentTypeLabel,
} from '../lib/kardex-labels';
import type {
  DriverKardexDriverRefView,
  DriverKardexItemView,
} from '../types/kardex.types';
import type { EvidenceComparisonData } from './KardexEvidenceModal';

interface DriverKardexTableProps {
  items: DriverKardexItemView[];
  onInspectEvidence: (evidence: EvidenceComparisonData) => void;
  showDriverLinks?: boolean;
  caption?: string;
}

function buildDocumentEvidence(
  item: DriverKardexItemView,
): EvidenceComparisonData {
  const docLabel = formatDocumentTypeLabel(
    item.newDocument?.documentType ?? item.previousDocument?.documentType,
  );
  const driverName =
    item.incomingDriver?.fullName ?? item.outgoingDriver?.fullName ?? 'Conductor';

  return {
    title: `${docLabel} — ${driverName}`,
    subtitle: `${formatDateTimeBo(item.eventDate)} · ${item.reason}`,
    previousLabel: item.previousDocument
      ? formatDocumentTypeLabel(item.previousDocument.documentType)
      : 'Sin documento previo',
    // Usar signedUrl directamente del response fresco sin cachear
    previousUrl: item.previousDocument?.signedUrl ?? null,
    newLabel: item.newDocument
      ? formatDocumentTypeLabel(item.newDocument.documentType)
      : 'Sin documento nuevo',
    newUrl: item.newDocument?.signedUrl ?? null,
  };
}

function renderMobileCell(item: DriverKardexItemView) {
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

function DriverNameRef({
  driver,
  showLink,
  emphasis = false,
}: {
  driver: DriverKardexDriverRefView;
  showLink: boolean;
  emphasis?: boolean;
}) {
  const nameClass = emphasis
    ? 'font-semibold text-[var(--text-primary)]'
    : 'font-medium text-[var(--text-secondary)]';

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {showLink ? (
        <Link
          to={`/kardex/drivers/${driver.id}`}
          className={`${nameClass} underline-offset-2 hover:text-[var(--accent-periwinkle)] hover:underline`}
        >
          {driver.fullName}
        </Link>
      ) : (
        <span className={nameClass}>{driver.fullName}</span>
      )}
      {driver.ciNumber && (
        <span className="tabular-nums text-[11px] text-[var(--text-tertiary)]">
          CI {driver.ciNumber}
        </span>
      )}
    </span>
  );
}

function renderDriversCell(item: DriverKardexItemView, showDriverLinks: boolean) {
  if (!item.incomingDriver && !item.outgoingDriver) {
    return <span className="text-xs text-[var(--text-tertiary)]">—</span>;
  }

  const isSwap =
    item.outgoingDriver &&
    item.incomingDriver &&
    item.outgoingDriver.id !== item.incomingDriver.id;

  if (isSwap && item.outgoingDriver && item.incomingDriver) {
    return (
      <div className="flex flex-col gap-1 text-[12.5px]">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
            Sale:
          </span>
          <DriverNameRef driver={item.outgoingDriver} showLink={showDriverLinks} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-[var(--text-tertiary)]">
            Entra:
          </span>
          <DriverNameRef
            driver={item.incomingDriver}
            showLink={showDriverLinks}
            emphasis
          />
        </div>
      </div>
    );
  }

  const singleDriver = item.incomingDriver ?? item.outgoingDriver;
  if (!singleDriver) {
    return <span className="text-xs text-[var(--text-tertiary)]">—</span>;
  }

  return (
    <div className="text-[13px]">
      <DriverNameRef
        driver={singleDriver}
        showLink={showDriverLinks}
        emphasis
      />
    </div>
  );
}

function renderDetailCell(
  item: DriverKardexItemView,
  onInspectEvidence: (evidence: EvidenceComparisonData) => void,
) {
  const fieldLabel = formatChangedFieldLabel(item.changedField);
  const hasDocument = Boolean(item.previousDocument || item.newDocument);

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

      {hasDocument && (
        <div className="pt-0.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Eye className="h-3.5 w-3.5" strokeWidth={1.9} />}
            onClick={() => onInspectEvidence(buildDocumentEvidence(item))}
          >
            Ver documento CI
          </Button>
        </div>
      )}
    </div>
  );
}

export function DriverKardexTable({
  items,
  onInspectEvidence,
  showDriverLinks = true,
  caption = 'Historial de movimientos de Kardex de conductores',
}: DriverKardexTableProps) {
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
          const meta = DRIVER_KARDEX_TYPE_META[item.movementType] ?? {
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
                <span className="tabular-nums text-[11.5px] font-medium text-[var(--text-secondary)]">
                  {formatDateTimeBo(item.eventDate)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-2.5">
                {renderDriversCell(item, showDriverLinks)}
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
                Fecha y hora
              </th>
              <th scope="col" className="pb-3 pr-4">
                Movimiento
              </th>
              <th scope="col" className="pb-3 pr-4">
                Conductor(es)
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
              const meta = DRIVER_KARDEX_TYPE_META[item.movementType] ?? {
                label: item.movementType,
                variant: 'neutral' as const,
              };
              return (
                <tr
                  key={item.id}
                  className="align-top transition-colors hover:bg-[var(--bg-surface-muted)]/60"
                >
                  <td className="tabular-nums whitespace-nowrap py-3.5 pr-4 text-xs font-medium text-[var(--text-secondary)]">
                    {formatDateTimeBo(item.eventDate)}
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </td>
                  <td className="py-3.5 pr-4">
                    {renderDriversCell(item, showDriverLinks)}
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
