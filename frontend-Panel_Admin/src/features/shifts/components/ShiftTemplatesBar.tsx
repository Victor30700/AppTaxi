import { Clock, Moon, Pencil, Plus, Settings2 } from 'lucide-react';
import { Badge, Button, Card, CardContent } from '../../../ui';
import type { ShiftTemplateView } from '../types/shift.types';

interface ShiftTemplatesBarProps {
  templates: ShiftTemplateView[];
  onEditTemplate: (template: ShiftTemplateView) => void;
  onCreateTemplate: () => void;
}

/**
 * Barra superior de resumen de plantillas de turno (Mañana, Tarde, Noche y personalizadas)
 * con horario, color y acceso rápido para editar o crear plantillas.
 */
export function ShiftTemplatesBar({
  templates,
  onEditTemplate,
  onCreateTemplate,
}: ShiftTemplatesBarProps) {
  const sorted = [...templates].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <Card>
      <CardContent className="flex flex-col gap-3.5 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Settings2
              className="h-4 w-4 text-[var(--text-tertiary)]"
              strokeWidth={1.9}
              aria-hidden="true"
            />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Plantillas de turno
            </span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCreateTemplate}
            className="no-print"
            leftIcon={<Plus className="h-3.5 w-3.5" strokeWidth={2} />}
          >
            Nueva plantilla
          </Button>
        </div>

        {sorted.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            No hay plantillas configuradas para esta sucursal.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onEditTemplate(tpl)}
                className="group flex items-center justify-between gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-left transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-card)] cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-[var(--border-subtle)]"
                    style={{ backgroundColor: tpl.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
                        {tpl.name}
                      </span>
                      {!tpl.isActive && (
                        <Badge variant="neutral" showDot={false}>
                          Inactiva
                        </Badge>
                      )}
                    </div>
                    <div className="tabular-nums mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)]">
                      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>
                        {tpl.startTime} – {tpl.endTime}
                      </span>
                      {tpl.crossesMidnight && (
                        <Moon
                          className="h-3 w-3 shrink-0 text-[var(--text-tertiary)]"
                          aria-label="Cruza medianoche"
                        />
                      )}
                      <span>·</span>
                      <span>
                        {tpl.assignmentMode === 'GROUP' ? 'Por grupo' : 'Por rango'}
                      </span>
                    </div>
                  </div>
                </div>

                <span className="no-print flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors group-hover:bg-[var(--bg-surface-muted)] group-hover:text-[var(--text-primary)]">
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
