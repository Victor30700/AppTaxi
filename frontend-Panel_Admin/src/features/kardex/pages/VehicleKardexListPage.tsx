import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CarFront,
  FileDown,
  FileSearch,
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
import { vehiclesApi } from '../../vehicles/api/vehicles.api';
import { kardexApi } from '../api/kardex.api';
import {
  KardexEvidenceModal,
  type EvidenceComparisonData,
} from '../components/KardexEvidenceModal';
import { KardexSectionTabs } from '../components/KardexSectionTabs';
import { VehicleKardexTable } from '../components/VehicleKardexTable';
import { VEHICLE_KARDEX_TYPE_OPTIONS } from '../lib/kardex-labels';
import type { VehicleKardexType } from '../types/kardex.types';

export function VehicleKardexListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  // Consulta rápida de ficha individual por placa
  const [quickPlate, setQuickPlate] = useState('');

  // Filtros globales
  const [plate, setPlate] = useState('');
  const [brandModel, setBrandModel] = useState('');
  const [reason, setReason] = useState('');
  const [movementType, setMovementType] = useState<string>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [activeEvidence, setActiveEvidence] =
    useState<EvidenceComparisonData | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const debouncedPlate = useDebounce(plate, 320);
  const debouncedReason = useDebounce(reason, 320);

  const { data: brands = [], isLoading: loadingBrands } = useQuery({
    queryKey: ['vehicle-brands'],
    queryFn: () => vehiclesApi.listBrands(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: models = [], isLoading: loadingModels } = useQuery({
    queryKey: ['vehicle-models', 'all'],
    queryFn: () => vehiclesApi.listModels(),
    staleTime: 1000 * 60 * 5,
  });

  const brandModelOptions = useMemo(() => {
    const brandItems = brands.map((b) => ({
      value: b.name,
      label: b.name,
      description: 'Marca',
    }));
    const modelItems = models.map((m) => {
      const full = `${m.brandName} ${m.name}`.trim();
      return {
        value: full,
        label: full,
        description: 'Modelo',
      };
    });
    return [...brandItems, ...modelItems];
  }, [brands, models]);

  const branchScope = isGlobalAdmin ? selectedBranchId : null;
  const filterKey = JSON.stringify({
    branchScope,
    plate: debouncedPlate.trim(),
    brandModel: brandModel.trim(),
    reason: debouncedReason.trim(),
    movementType,
    fromDate,
    toDate,
  });

  const { cursor, limit, pageNumber, goToNext, goToPrev, changeLimit } =
    useCursorPagination(filterKey, 25);

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ['kardex', 'vehicles', filterKey, cursor, limit],
    queryFn: () =>
      kardexApi.listVehicleKardex({
        branchId: branchScope,
        plate: debouncedPlate || undefined,
        brandModel: brandModel || undefined,
        reason: debouncedReason || undefined,
        movementType: (movementType || undefined) as
          | VehicleKardexType
          | undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        cursor,
        limit,
      }),
    staleTime: 30_000,
  });

  const hasFilters = Boolean(
    plate.trim() ||
      brandModel.trim() ||
      reason.trim() ||
      movementType ||
      fromDate ||
      toDate,
  );

  const handleClearFilters = () => {
    setPlate('');
    setBrandModel('');
    setReason('');
    setMovementType('');
    setFromDate('');
    setToDate('');
  };

  const handleQuickPlateSubmit = () => {
    const cleaned = quickPlate.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/kardex/vehicles/${encodeURIComponent(cleaned)}`);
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
      const result = await kardexApi.exportVehicleKardexPdf({
        branchId: branchScope,
        brandModel: brandModel.trim() || undefined,
        reason: reason.trim() || undefined,
        movementType: (movementType || undefined) as
          | VehicleKardexType
          | undefined,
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
      title="Kardex de Vehículos"
      description="Historial de auditoría de altas, bajas, reemplazos, ediciones y evidencias fotográficas de la flota."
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
      {/* Acceso rápido a ficha individual por placa */}
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Consultar ficha individual por placa"
              placeholder="Ingresa la placa exacta (ej. 2458-XYZ)"
              value={quickPlate}
              onChange={(e) => setQuickPlate(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (e.nativeEvent.isComposing || e.keyCode === 229) return;
                  e.preventDefault();
                  handleQuickPlateSubmit();
                }
              }}
              autoCorrect="off"
              spellCheck={false}
              className="tabular-nums uppercase"
              leftIcon={<CarFront className="h-4 w-4" strokeWidth={1.85} />}
            />
          </div>
          <Button
            type="button"
            variant="primary"
            disabled={!quickPlate.trim()}
            onClick={handleQuickPlateSubmit}
            leftIcon={<FileSearch className="h-4 w-4" strokeWidth={1.9} />}
          >
            Ver ficha del vehículo
          </Button>
        </CardContent>
      </Card>

      {/* Filtros globales */}
      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          <search className="flex flex-col gap-4">
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label="Placa"
                placeholder="Buscar por placa..."
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                autoCorrect="off"
                spellCheck={false}
                className="tabular-nums uppercase"
                leftIcon={<Search className="h-4 w-4" strokeWidth={1.8} />}
              />

              <DropdownSelect
                label="Marca o modelo"
                placeholder="Todas las marcas y modelos"
                searchPlaceholder="Buscar marca o modelo..."
                emptyMessage="Sin coincidencias"
                searchable
                clearable
                clearLabel="Todas las marcas y modelos"
                isLoading={loadingBrands || loadingModels}
                options={brandModelOptions}
                value={brandModel}
                onChange={setBrandModel}
              />

              <Input
                label="Motivo"
                placeholder="Ej. mantenimiento, móvil #15"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />

              <DropdownSelect
                label="Tipo de movimiento"
                placeholder="Todos los movimientos"
                options={VEHICLE_KARDEX_TYPE_OPTIONS}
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
                  : 'No se pudo cargar el Kardex de vehículos.'}
              </span>
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
              <span>Cargando historial de vehículos...</span>
            </div>
          ) : (
            <>
              <VehicleKardexTable
                items={items}
                onInspectEvidence={setActiveEvidence}
                showPlateLinks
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
