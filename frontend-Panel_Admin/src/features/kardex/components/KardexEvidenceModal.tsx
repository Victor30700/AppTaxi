import { ImageOff } from 'lucide-react';
import { Badge, Button, Modal } from '../../../ui';

export interface EvidenceComparisonData {
  title: string;
  subtitle?: string;
  previousLabel?: string;
  previousUrl: string | null;
  newLabel?: string;
  newUrl: string | null;
}

interface KardexEvidenceModalProps {
  open: boolean;
  onClose: () => void;
  evidence: EvidenceComparisonData | null;
}

function EvidenceSlot({
  badgeLabel,
  badgeVariant,
  caption,
  url,
}: {
  badgeLabel: string;
  badgeVariant: 'neutral' | 'success';
  caption?: string;
  url: string | null;
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <Badge variant={badgeVariant} showDot={false}>
          {badgeLabel}
        </Badge>
        {caption && (
          <span className="truncate text-[11.5px] font-medium text-[var(--text-secondary)]">
            {caption}
          </span>
        )}
      </div>

      <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        {url ? (
          <img
            src={url}
            alt={caption ?? badgeLabel}
            className="h-full w-full object-contain"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 text-center text-[var(--text-tertiary)]">
            <ImageOff className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
            <span className="text-xs font-medium">Sin imagen registrada</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Visor modal (<dialog> nativo) para comparar evidencias fotográficas históricas
 * (fotos de vehículos o documentos de identidad) antes y después del cambio.
 */
export function KardexEvidenceModal({
  open,
  onClose,
  evidence,
}: KardexEvidenceModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={evidence?.title ?? 'Evidencia histórica'}
      description={evidence?.subtitle}
      size="lg"
    >
      {evidence && (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <EvidenceSlot
              badgeLabel="Anterior"
              badgeVariant="neutral"
              caption={evidence.previousLabel}
              url={evidence.previousUrl}
            />
            <EvidenceSlot
              badgeLabel="Nueva / Vigente"
              badgeVariant="success"
              caption={evidence.newLabel}
              url={evidence.newUrl}
            />
          </div>

          <div className="flex justify-end border-t border-[var(--border-subtle)] pt-3">
            <Button variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
