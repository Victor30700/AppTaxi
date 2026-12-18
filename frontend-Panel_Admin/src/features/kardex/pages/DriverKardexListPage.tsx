import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  FileDown,
  FileSearch,
  Hash,
  IdCard,
  Loader2,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { useCursorPagination } from '../../../hooks/useCursorPagination';
import { useDebounce } from '../../../hooks/useDebounce';
import { ApiError, triggerBlobDownload } from '../../../lib/api-client';
import {
  Button,
  Card,
  CardContent,
  CursorPaginationBar,
  DatePicker,
  DropdownSelect,
  Input,
  ListPageTemplate,
} from '../../../ui';
import { kardexApi } from '../api/kardex.api';
import { DriverKardexTable } from '../components/DriverKardexTable';
import {
  KardexEvidenceModal,
  type EvidenceComparisonData,
} from '../components/KardexEvidenceModal';
import { KardexSectionTabs } from '../components/KardexSectionTabs';
import { DRIVER_KARDEX_TYPE_OPTIONS } from '../lib/kardex-labels';
import type { DriverKardexType } from '../types/kardex.types';

export function DriverKardexListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  // Consulta rápida de ficha individual por CI (+ complemento opcional)
  const [quickCiNumber, setQuickCiNumber] = useState('');
  const [quickCiComplement, setQuickCiComplement] = useState('');

  // Filtros globales + Historial por Móvil
  const [search, setSearch] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [movementType, setMovementType] = useState<string>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [activeEvidence, setActiveEvidence] =
    useState<EvidenceComparisonData | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const debouncedSearch = useDebounce(search, 320);
  const debouncedMobileNumber = useDebounce(mobileNumber, 320);

  const branchScope = isGlobalAdmin ? selectedBranchId : null;
  const filterKey = JSON.stringify({
    branchScope,
    search: debouncedSearch.trim(),
    mobileNumber: debouncedMobileNumber.trim(),
    movementType,
    fromDate,
    toDate,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ['kardex', 'drivers', filterKey, cursor, limit],
    queryFn: () =>
      kardexApi.listDriverKardex({
        branchId: branchScope,
        search: debouncedSearch || undefined,
        mobileNumber: debouncedMobileNumber || undefined,
        movementType: (movementType || undefined) as
          | DriverKardexType
          | undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        cursor,
        limit,
      }),
    // No cachear URLs firmadas (signedUrl) de documentos de CI
    staleTime: 0,
    gcTime: 0,
  });

  const hasFilters = Boolean(
    search.trim() || mobileNumber.trim() || movementType || fromDate || toDate,
  );

  const handleClearFilters = () => {
    setSearch('');
    setMobileNumber('');
    setMovementType('');
    setFromDate('');
    setToDate('');
  };

  const handleQuickCiSubmit = () => {
    const ci = quickCiNumber.trim();
    if (!ci) return;
    const params = new URLSearchParams();
    params.set('ciNumber', ci);
    if (quickCiComplement.trim()) {
      params.set('ciComplement', quickCiComplement.trim().toUpperCase());
    }
    navigate(`/kardex/drivers/by-ci?${params.toString()}`);
  };

  const handleExportPdf = async () => {
    if (isGlobalAdmin && !branchScope) {
      toast.warning(
        'Selecciona una sucursal específica en la barra superior para exportar el reporte PDF.',
      );
      return;
    }

    setExportingPdf(true);
    try {
      const result = await kardexApi.exportDriverKardexPdf({
        branchId: branchScope,
        mobileNumber: mobileNumber.trim() || undefined,
        movementType: (movementType || undefined) as
          | DriverKardexType
          | undefined,
        search: search.trim() || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      triggerBlobDownload(result.blob, result.filename);
      toast.success(
        result.rowCount !== null
          ? `PDF descargado (${result.rowCount} registro${result.rowCount === 1 ? '' : 's'}).`
          : 'Reporte PDF descargado correctamente.',
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'No se pudo generar el reporte PDF.',
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const items = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <ListPageTemplate
      title="Kardex de Conductores"
      description="Auditoría de asignaciones, intercambios, historial por móvil, ediciones de datos y documentos históricos de CI."
      actions={
        <>
          <KardexSectionTabs />
          <Button
            type="button"
            variant="secondary"
            isLoading={exportingPdf}
            disabled={exportingPdf}
            onClick={() => void handleExportPdf()}
            leftIcon={<FileDown className="h-4 w-4" strokeWidth={1.9} />}
          >
            Exportar PDF
          </Button>
        </>
      }
    >
      {/* Consulta rápida de ficha individual por CI */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-end">
          <div className="grid flex-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-8">
              <Input
                label="Consultar ficha individual por CI"
                placeholder="Número de CI (ej. 8345120)"
                value={quickCiNumber}
                onChange={(e) => setQuickCiNumber(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                    e.preventDefault();
                    handleQuickCiSubmit();
                  }
                }}
                autoCorrect="off"
                spellCheck={false}
                className="tabular-nums"
                leftIcon={<IdCard className="h-4 w-4" strokeWidth={1.85} />}
              />
            </div>
            <div className="sm:col-span-4">
              <Input
                label="Complemento (opcional)"
                placeholder="Ej. 1A"
                value={quickCiComplement}
                onChange={(e) => setQuickCiComplement(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                    e.preventDefault();
                    handleQuickCiSubmit();
                  }
                }}
                autoCorrect="off"
                spellCheck={false}
                className="uppercase"
              />
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            disabled={!quickCiNumber.trim()}
            onClick={handleQuickCiSubmit}
            leftIcon={<FileSearch className="h-4 w-4" strokeWidth={1.9} />}
          >
            Ver ficha del conductor
          </Button>
        </CardContent>
      </Card>

      {/* Filtros globales + Historial por Móvil */}
      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          <search className="flex flex-col gap-4">
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="Búsqueda general"
                placeholder="Nombre, CI o número de móvil..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoCorrect="off"
                spellCheck={false}
                leftIcon={<Search className="h-4 w-4" strokeWidth={1.8} />}
              />

              <Input
                label="Historial por Móvil"
                placeholder="Nro. de móvil exacto (ej. 207)"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                autoCorrect="off"
                spellCheck={false}
                className="tabular-nums"
                leftIcon={<Hash className="h-4 w-4" strokeWidth={1.85} />}
              />

              <DropdownSelect
                label="Tipo de movimiento"
                placeholder="Todos los movimientos"
                options={DRIVER_KARDEX_TYPE_OPTIONS}
                value={movementType}
                onChange={setMovementType}
              />
            </div>

            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
              <div className="grid flex-1 gap-3.5 sm:max-w-lg sm:grid-cols-2">
                <DatePicker
                  label="Desde"
                  placeholder="Fecha inicial"
                  value={fromDate}
                  maxDate={toDate || undefined}
                  onChange={setFromDate}
                />
                <DatePicker
                  label="Hasta"
                  placeholder="Fecha final"
                  value={toDate}
                  minDate={fromDate || undefined}
                  onChange={setToDate}
                />
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Limpiar filtros
                </Button>
              )}
            </div>
          </search>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[16px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5 text-[13.5px] text-[var(--status-danger-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {error instanceof ApiError
                  ? error.message
                  : 'No se pudo cargar el Kardex de conductores.'}
              </span>
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
              <span>Cargando historial de conductores...</span>
            </div>
          ) : (
            <>
              <DriverKardexTable
                items={items}
                onInspectEvidence={setActiveEvidence}
                showDriverLinks
              />
              <CursorPaginationBar
                itemCount={items.length}
                pageNumber={pageNumber}
                limit={limit}
                hasMore={Boolean(pagination?.hasMore)}
                isFetching={isFetching}
                onPrev={goToPrev}
                onNext={() => goToNext(pagination?.nextCursor)}
                onLimitChange={changeLimit}
              />
            </>
          )}
        </CardContent>
      </Card>

      <KardexEvidenceModal
        open={Boolean(activeEvidence)}
        onClose={() => setActiveEvidence(null)}
        evidence={activeEvidence}
      />
    </ListPageTemplate>
  );
}
