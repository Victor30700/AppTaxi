import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Building2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { ApiError } from '../../../lib/api-client';
import {
  Button,
  Card,
  CardContent,
  FilterPills,
  ListPageTemplate,
} from '../../../ui';
import { mobileUnitsApi } from '../../mobile-units/api/mobile-units.api';
import { shiftsApi } from '../api/shifts.api';
import { ActiveShiftBanner } from '../components/ActiveShiftBanner';
import { ShiftAssignmentModal } from '../components/ShiftAssignmentModal';
import { ShiftGenerateModal } from '../components/ShiftGenerateModal';
import { ShiftsAgendaView } from '../components/ShiftsAgendaView';
import { ShiftsMonthView } from '../components/ShiftsMonthView';
import { ShiftsWeekView } from '../components/ShiftsWeekView';
import { ShiftTemplateModal } from '../components/ShiftTemplateModal';
import { ShiftTemplatesBar } from '../components/ShiftTemplatesBar';
import {
  addDays,
  buildAssignmentsByDayMap,
  formatMonthTitle,
  formatWeekRangeTitle,
  getCalendarFetchRange,
  getMonthGridDays,
  getWeekDays,
  toIsoDate,
} from '../lib/shift-calendar.utils';
import type {
  ShiftAssignmentView,
  ShiftCalendarViewMode,
  ShiftTemplateView,
} from '../types/shift.types';

const VIEW_MODE_OPTIONS: Array<{ value: ShiftCalendarViewMode; label: string }> =
  [
    { value: 'month', label: 'Mes' },
    { value: 'week', label: 'Semana' },
    { value: 'agenda', label: 'Agenda' },
  ];

function getInitialViewMode(): ShiftCalendarViewMode {
  if (typeof window !== 'undefined' && window.innerWidth < 768) {
    return 'agenda';
  }
  return 'month';
}

export function ShiftsPage() {
  const queryClient = useQueryClient();
  const { user, branch: userBranch } = useAuth();
  const { selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const activeBranchId = isGlobalAdmin
    ? selectedBranchId
    : (userBranch?.id ?? null);
  const needsBranchSelection = isGlobalAdmin && !selectedBranchId;

  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDate(today), [today]);

  const [viewMode, setViewMode] =
    useState<ShiftCalendarViewMode>(getInitialViewMode);
  const [anchorDate, setAnchorDate] = useState<Date>(
    () => new Date(today.getFullYear(), today.getMonth(), today.getDate()),
  );

  // Modales
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<ShiftTemplateView | null>(null);
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] =
    useState<ShiftAssignmentView | null>(null);
  const [selectedDayIso, setSelectedDayIso] = useState(todayIso);

  const range = useMemo(
    () => getCalendarFetchRange(anchorDate, viewMode),
    [anchorDate, viewMode],
  );

  const monthDays = useMemo(() => getMonthGridDays(anchorDate), [anchorDate]);
  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);

  const {
    data: calendarData,
    isLoading: loadingCalendar,
    isFetching: fetchingCalendar,
    error: calendarError,
  } = useQuery({
    queryKey: [
      'shifts',
      'calendar',
      activeBranchId ?? 'auto',
      range.fromDate,
      range.toDate,
    ],
    queryFn: () =>
      shiftsApi.getCalendar({
        branchId: isGlobalAdmin ? activeBranchId : undefined,
        fromDate: range.fromDate,
        toDate: range.toDate,
      }),
    enabled: !needsBranchSelection,
    staleTime: 30_000,
  });

  const {
    data: currentShifts,
    isLoading: loadingCurrent,
    isFetching: fetchingCurrent,
    refetch: refetchCurrent,
  } = useQuery({
    queryKey: ['shifts', 'current', activeBranchId ?? 'auto'],
    queryFn: () =>
      shiftsApi.getCurrentShifts(isGlobalAdmin ? activeBranchId : undefined),
    enabled: !needsBranchSelection,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  // Reutiliza el servicio de /mobile-groups sin duplicar endpoints
  const { data: mobileGroups = [] } = useQuery({
    queryKey: ['mobile-groups'],
    queryFn: () => mobileUnitsApi.listGroups(),
    enabled: !needsBranchSelection,
    staleTime: 1000 * 60 * 5,
  });

  const templates = calendarData?.templates ?? [];
  const assignments = calendarData?.assignments ?? [];

  const assignmentsByDay = useMemo(
    () => buildAssignmentsByDayMap(assignments),
    [assignments],
  );

  const visibleAssignmentsForExport = useMemo(
    () =>
      assignments.filter(
        (a) =>
          a.shiftDate >= range.visibleStart && a.shiftDate <= range.visibleEnd,
      ),
    [assignments, range.visibleStart, range.visibleEnd],
  );

  const invalidateShifts = () => {
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['shifts', 'calendar'] }),
      queryClient.invalidateQueries({ queryKey: ['shifts', 'current'] }),
    ]);
  };

  const handleNavigatePeriod = (direction: -1 | 1) => {
    setAnchorDate((prev) => {
      if (viewMode === 'week') {
        return addDays(prev, direction * 7);
      }
      return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
    });
  };

  const handleGoToday = () => {
    setAnchorDate(
      new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    );
  };

  const handleOpenCreateOnDay = (isoDate: string) => {
    setEditingAssignment(null);
    setSelectedDayIso(isoDate);
    setAssignmentModalOpen(true);
  };

  const handleOpenEditAssignment = (assignment: ShiftAssignmentView) => {
    setEditingAssignment(assignment);
    setSelectedDayIso(assignment.shiftDate);
    setAssignmentModalOpen(true);
  };

  const periodTitle =
    viewMode === 'week'
      ? formatWeekRangeTitle(anchorDate)
      : formatMonthTitle(anchorDate);

  const defaultMonthStart = toIsoDate(
    new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1),
  );
  const defaultMonthEnd = toIsoDate(
    new Date(anchorDate.getFullYear(), anchorDate.getMonth() + 1, 0),
  );

  return (
    <ListPageTemplate
      title="Turnos y Roles"
      description="Planifica rotaciones automáticas de grupos, bloques nocturnos y ajustes diarios por sucursal."
      actions={
        !needsBranchSelection && (
          <div className="no-print flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => handleOpenCreateOnDay(todayIso)}
              leftIcon={<Plus className="h-4 w-4" strokeWidth={2} />}
            >
              Asignar turno
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setGenerateModalOpen(true)}
              leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.9} />}
            >
              Generar rotación
            </Button>
          </div>
        )
      }
    >
      {needsBranchSelection ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-tertiary)]">
              <Building2 className="h-6 w-6" strokeWidth={1.7} />
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Selecciona una sucursal
              </h2>
              <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
                El calendario de turnos y sus plantillas se gestionan por sucursal.
                Elige una sucursal específica en el selector superior para comenzar.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Turno activo en vivo */}
          <ActiveShiftBanner
            currentShifts={currentShifts}
            isLoading={loadingCurrent || fetchingCurrent}
            onRefresh={() => void refetchCurrent()}
          />

          {/* Plantillas de turno */}
          <ShiftTemplatesBar
            templates={templates}
            onEditTemplate={(tpl) => {
              setEditingTemplate(tpl);
              setTemplateModalOpen(true);
            }}
            onCreateTemplate={() => {
              setEditingTemplate(null);
              setTemplateModalOpen(true);
            }}
          />

          {/* Calendario interactivo */}
          <Card>
            <CardContent className="flex flex-col gap-5 pt-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="no-print inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5">
                    <button
                      type="button"
                      onClick={() => handleNavigatePeriod(-1)}
                      aria-label="Período anterior"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleGoToday}
                      className="rounded-full px-3 py-1 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card)] cursor-pointer"
                    >
                      Hoy
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigatePeriod(1)}
                      aria-label="Período siguiente"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  <h2 className="text-lg font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {periodTitle}
                  </h2>

                  {fetchingCalendar && !loadingCalendar && (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--text-tertiary)]" />
                  )}
                </div>

                <div className="no-print">
                  <FilterPills
                    ariaLabel="Cambiar vista del calendario"
                    options={VIEW_MODE_OPTIONS}
                    value={viewMode}
                    onChange={setViewMode}
                  />
                </div>
              </div>

              {calendarError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[16px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5 text-[13.5px] text-[var(--status-danger-text)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {calendarError instanceof ApiError
                      ? calendarError.message
                      : 'No se pudo cargar el calendario de turnos.'}
                  </span>
                </div>
              )}

              {loadingCalendar ? (
                <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
                  <span>Cargando calendario de turnos...</span>
                </div>
              ) : viewMode === 'month' ? (
                <ShiftsMonthView
                  days={monthDays}
                  anchorMonth={anchorDate.getMonth()}
                  todayIso={todayIso}
                  assignmentsByDay={assignmentsByDay}
                  onSelectDay={handleOpenCreateOnDay}
                  onSelectAssignment={handleOpenEditAssignment}
                />
              ) : viewMode === 'week' ? (
                <ShiftsWeekView
                  days={weekDays}
                  todayIso={todayIso}
                  assignmentsByDay={assignmentsByDay}
                  onSelectDay={handleOpenCreateOnDay}
                  onSelectAssignment={handleOpenEditAssignment}
                />
              ) : (
                <ShiftsAgendaView
                  assignments={visibleAssignmentsForExport}
                  onSelectDay={handleOpenCreateOnDay}
                  onSelectAssignment={handleOpenEditAssignment}
                />
              )}
            </CardContent>
          </Card>

          {/* Modales */}
          <ShiftTemplateModal
            open={templateModalOpen}
            onClose={() => setTemplateModalOpen(false)}
            branchId={isGlobalAdmin ? activeBranchId : undefined}
            template={editingTemplate}
            nextSortOrder={templates.length + 1}
            onSaved={invalidateShifts}
          />

          <ShiftGenerateModal
            open={generateModalOpen}
            onClose={() => setGenerateModalOpen(false)}
            branchId={isGlobalAdmin ? activeBranchId : undefined}
            defaultFromDate={defaultMonthStart}
            defaultToDate={defaultMonthEnd}
            groups={mobileGroups}
            onGenerated={invalidateShifts}
          />

          <ShiftAssignmentModal
            open={assignmentModalOpen}
            onClose={() => setAssignmentModalOpen(false)}
            assignment={editingAssignment}
            defaultDate={selectedDayIso}
            templates={templates}
            groups={mobileGroups}
            onSaved={invalidateShifts}
          />
        </>
      )}
    </ListPageTemplate>
  );
}
