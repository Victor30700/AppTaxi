import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CarFront,
  Hash,
  Loader2,
  Plus,
  Save,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AsyncCombobox,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  type AsyncComboboxItem,
} from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { useBranch } from '../../../context/BranchContext';
import { useDebounce } from '../../../hooks/useDebounce';
import { ApiError } from '../../../lib/api-client';
import { cn } from '../../../lib/cn';
import {
  formatDriverCi,
} from '../../../lib/formatters';
import {
  createMobileUnitSchema,
  updateMobileUnitSchema,
  type CreateMobileUnitFormValues,
  type UpdateMobileUnitFormValues,
} from '../../../lib/validators';
import type {
  MobileUnitDriverSummary,
  MobileUnitVehicleSummary,
} from '../../../types/mobile-unit.types';
import type {
  PartnerAffiliateType,
  PartnerView,
} from '../../../types/partner.types';
import { driversApi } from '../../drivers/api/drivers.api';
import { partnersApi } from '../../partners/api/partners.api';
import { PartnerFormModal } from '../../partners/components/PartnerFormModal';
import { vehiclesApi } from '../../vehicles/api/vehicles.api';
import { mobileUnitsApi } from '../api/mobile-units.api';
import { MobileCatalogsModal } from '../components/MobileCatalogsModal';

interface DriverOptionItem extends AsyncComboboxItem {
  driver: MobileUnitDriverSummary;
}

interface VehicleOptionItem extends AsyncComboboxItem {
  vehicle: MobileUnitVehicleSummary;
}

interface PartnerOptionItem extends AsyncComboboxItem {
  partner: {
    id: string;
    fullName: string;
    phone: string;
    affiliateType: PartnerAffiliateType;
  };
}

const NUMBER_RANGES = [
  { label: '1 – 100', from: 1, to: 100 },
  { label: '101 – 200', from: 101, to: 200 },
  { label: '201 – 300', from: 201, to: 300 },
  { label: '301 – 500', from: 301, to: 500 },
] as const;

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function MobileUnitFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { user, branch: userBranch } = useAuth();
  const { branches, selectedBranchId } = useBranch();
  const isGlobalAdmin = user?.role === 'ADMIN';

  const [serverError, setServerError] = useState<string | null>(null);
  const [rangeIndex, setRangeIndex] = useState(0);
  const [catalogsOpen, setCatalogsOpen] = useState(false);
  const [partnerModalOpen, setPartnerModalOpen] = useState(false);

  const [driverSearch, setDriverSearch] = useState('');
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [partnerSearch, setPartnerSearch] = useState('');
  const [ownerDriverSearch, setOwnerDriverSearch] = useState('');
  const debouncedDriverSearch = useDebounce(driverSearch, 300);
  const debouncedVehicleSearch = useDebounce(vehicleSearch, 300);
  const debouncedPartnerSearch = useDebounce(partnerSearch, 300);
  const debouncedOwnerDriverSearch = useDebounce(ownerDriverSearch, 300);

  const [selectedDriverObj, setSelectedDriverObj] =
    useState<MobileUnitDriverSummary | null>(null);
  const [selectedVehicleObj, setSelectedVehicleObj] =
    useState<MobileUnitVehicleSummary | null>(null);
  const [selectedPartnerObj, setSelectedPartnerObj] =
    useState<PartnerOptionItem['partner'] | null>(null);
  const [selectedOwnerDriverObj, setSelectedOwnerDriverObj] =
    useState<MobileUnitDriverSummary | null>(null);

  const activeBranches = branches.filter((b) => b.isActive);
  const defaultBranchId =
    selectedBranchId && activeBranches.some((b) => b.id === selectedBranchId)
      ? selectedBranchId
      : (activeBranches[0]?.id ?? '');

  const { data: existingUnit, isLoading: loadingUnit } = useQuery({
    queryKey: ['mobile-unit', id],
    queryFn: () => mobileUnitsApi.getMobileUnit(id!),
    enabled: isEdit && Boolean(id),
    staleTime: 60_000,
  });

  const createForm = useForm<CreateMobileUnitFormValues>({
    resolver: zodResolver(createMobileUnitSchema),
    defaultValues: {
      branchId: defaultBranchId,
      mobileNumber: '',
      driverId: '',
      vehicleId: '',
      groupId: '',
      mobileTypeId: '',
      driverIsOwner: true,
      ownerKind: 'PARTNER',
      ownerPartnerId: null,
      ownerDriverId: null,
      entryDate: getTodayIsoDate(),
      affiliateType: 'SOCIO',
    },
  });

  const editForm = useForm<UpdateMobileUnitFormValues>({
    resolver: zodResolver(updateMobileUnitSchema),
    defaultValues: {
      mobileNumber: '',
      driverId: '',
      vehicleId: '',
      groupId: '',
      mobileTypeId: '',
      driverIsOwner: true,
      ownerKind: 'PARTNER',
      ownerPartnerId: null,
      ownerDriverId: null,
      entryDate: getTodayIsoDate(),
      affiliateType: 'SOCIO',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!isEdit && isGlobalAdmin && defaultBranchId && !createForm.getValues('branchId')) {
      createForm.setValue('branchId', defaultBranchId);
    }
  }, [isEdit, isGlobalAdmin, defaultBranchId, createForm]);

  useEffect(() => {
    if (isEdit && existingUnit) {
      const ownerKind =
        existingUnit.owner.ownerType === 'DRIVER' ? 'DRIVER' : 'PARTNER';
      editForm.reset({
        mobileNumber: existingUnit.mobileNumber,
        driverId: existingUnit.driver.id,
        vehicleId: existingUnit.vehicle.id,
        groupId: existingUnit.group.id,
        mobileTypeId: existingUnit.mobileType.id,
        driverIsOwner: existingUnit.owner.driverIsOwner,
        ownerKind,
        ownerPartnerId:
          !existingUnit.owner.driverIsOwner && ownerKind === 'PARTNER'
            ? existingUnit.owner.partnerId
            : null,
        ownerDriverId:
          !existingUnit.owner.driverIsOwner && ownerKind === 'DRIVER'
            ? existingUnit.owner.ownerDriverId
            : null,
        entryDate: existingUnit.owner.entryDate.slice(0, 10),
        affiliateType: existingUnit.owner.affiliateType,
        isActive: existingUnit.isActive,
      });
      setSelectedDriverObj(existingUnit.driver);
      setSelectedVehicleObj(existingUnit.vehicle);
      if (
        !existingUnit.owner.driverIsOwner &&
        ownerKind === 'PARTNER' &&
        existingUnit.owner.partnerId
      ) {
        setSelectedPartnerObj({
          id: existingUnit.owner.partnerId,
          fullName: existingUnit.owner.fullName,
          phone: existingUnit.owner.phone,
          affiliateType: existingUnit.owner.affiliateType,
        });
      } else {
        setSelectedPartnerObj(null);
      }

      if (
        !existingUnit.owner.driverIsOwner &&
        ownerKind === 'DRIVER' &&
        existingUnit.owner.ownerDriverId
      ) {
        setSelectedOwnerDriverObj({
          id: existingUnit.owner.ownerDriverId,
          firstName: existingUnit.owner.firstName,
          lastName: existingUnit.owner.lastName,
          fullName: existingUnit.owner.fullName,
          phone: existingUnit.owner.phone,
          ciFormatted: 'Conductor registrado',
        });
      } else {
        setSelectedOwnerDriverObj(null);
      }
    }
  }, [isEdit, existingUnit, editForm]);

  const formBranchId = isEdit
    ? existingUnit?.branchId
    : isGlobalAdmin
      ? createForm.watch('branchId')
      : userBranch?.id;

  const currentMobileNumber = isEdit
    ? editForm.watch('mobileNumber')
    : createForm.watch('mobileNumber');
  const currentDriverId = isEdit
    ? editForm.watch('driverId')
    : createForm.watch('driverId');
  const currentVehicleId = isEdit
    ? editForm.watch('vehicleId')
    : createForm.watch('vehicleId');
  const currentDriverIsOwner = isEdit
    ? editForm.watch('driverIsOwner')
    : createForm.watch('driverIsOwner');
  const currentOwnerKind =
    (isEdit ? editForm.watch('ownerKind') : createForm.watch('ownerKind')) ??
    'PARTNER';
  const currentOwnerPartnerId = isEdit
    ? editForm.watch('ownerPartnerId')
    : createForm.watch('ownerPartnerId');
  const currentOwnerDriverId = isEdit
    ? editForm.watch('ownerDriverId')
    : createForm.watch('ownerDriverId');
  const currentAffiliateType = isEdit
    ? editForm.watch('affiliateType')
    : createForm.watch('affiliateType');
  const currentIsActive = isEdit ? editForm.watch('isActive') : true;

  const activeRange = NUMBER_RANGES[rangeIndex];

  // Catálogos globales
  const { data: groups = [], isLoading: loadingGroups } = useQuery({
    queryKey: ['mobile-groups'],
    queryFn: () => mobileUnitsApi.listGroups(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: types = [], isLoading: loadingTypes } = useQuery({
    queryKey: ['mobile-types'],
    queryFn: () => mobileUnitsApi.listTypes(),
    staleTime: 1000 * 60 * 5,
  });

  // Números de móvil disponibles
  const {
    data: availableNumbersData,
    isLoading: loadingNumbers,
  } = useQuery({
    queryKey: [
      'available-numbers',
      {
        branchId: formBranchId ?? 'auto',
        from: activeRange.from,
        to: activeRange.to,
      },
    ],
    queryFn: () =>
      mobileUnitsApi.getAvailableNumbers({
        branchId: isGlobalAdmin ? formBranchId : undefined,
        from: activeRange.from,
        to: activeRange.to,
      }),
    enabled: Boolean(formBranchId || !isGlobalAdmin),
    staleTime: 30_000,
  });

  // Conductores disponibles (onlyAvailable=true, limit=20)
  const { data: availableDriversRes, isLoading: loadingDrivers } = useQuery({
    queryKey: [
      'drivers',
      'combobox',
      { branchId: formBranchId ?? 'auto', search: debouncedDriverSearch },
    ],
    queryFn: () =>
      driversApi.listDrivers({
        branchId: isGlobalAdmin ? formBranchId : undefined,
        onlyAvailable: true,
        search: debouncedDriverSearch,
        limit: 20,
      }),
    enabled: Boolean(formBranchId || !isGlobalAdmin),
    staleTime: 30_000,
  });
  const availableDrivers = useMemo(
    () => availableDriversRes?.data ?? [],
    [availableDriversRes],
  );

  // Vehículos disponibles (onlyAvailable=true, limit=20)
  const { data: availableVehiclesRes, isLoading: loadingVehicles } = useQuery({
    queryKey: [
      'vehicles',
      'combobox',
      { branchId: formBranchId ?? 'auto', search: debouncedVehicleSearch },
    ],
    queryFn: () =>
      vehiclesApi.listVehicles({
        branchId: isGlobalAdmin ? formBranchId : undefined,
        onlyAvailable: true,
        search: debouncedVehicleSearch,
        limit: 20,
      }),
    enabled: Boolean(formBranchId || !isGlobalAdmin),
    staleTime: 30_000,
  });
  const availableVehicles = useMemo(
    () => availableVehiclesRes?.data ?? [],
    [availableVehiclesRes],
  );

  // Socios activos (limit=20)
  const { data: activePartnersRes, isLoading: loadingPartners } = useQuery({
    queryKey: [
      'partners',
      'combobox',
      { branchId: formBranchId ?? 'auto', search: debouncedPartnerSearch },
    ],
    queryFn: () =>
      partnersApi.listPartners({
        branchId: isGlobalAdmin ? formBranchId : undefined,
        isActive: true,
        search: debouncedPartnerSearch,
        limit: 20,
      }),
    enabled: Boolean(
      (formBranchId || !isGlobalAdmin) &&
        !currentDriverIsOwner &&
        currentOwnerKind === 'PARTNER',
    ),
    staleTime: 30_000,
  });
  const activePartners = useMemo(
    () => activePartnersRes?.data ?? [],
    [activePartnersRes],
  );

  // Conductores propietarios registrados en la sucursal (ownerDriverId)
  const { data: ownerDriversRes, isLoading: loadingOwnerDrivers } = useQuery({
    queryKey: [
      'drivers',
      'owner-combobox',
      { branchId: formBranchId ?? 'auto', search: debouncedOwnerDriverSearch },
    ],
    queryFn: () =>
      driversApi.listDrivers({
        branchId: isGlobalAdmin ? formBranchId : undefined,
        search: debouncedOwnerDriverSearch,
        limit: 20,
      }),
    enabled: Boolean(
      (formBranchId || !isGlobalAdmin) &&
        !currentDriverIsOwner &&
        currentOwnerKind === 'DRIVER',
    ),
    staleTime: 30_000,
  });
  const ownerDrivers = useMemo(
    () => ownerDriversRes?.data ?? [],
    [ownerDriversRes],
  );

  const driverOptions = useMemo<DriverOptionItem[]>(() => {
    const mapped: DriverOptionItem[] = availableDrivers.map((d) => {
      const fullName = `${d.firstName} ${d.lastName}`.trim();
      const ciFormatted = formatDriverCi(
        d.ciNumber,
        d.ciComplement,
        d.ciIssuedDept,
      );
      return {
        id: d.id,
        label: fullName,
        sublabel: `CI ${ciFormatted}`,
        driver: {
          id: d.id,
          firstName: d.firstName,
          lastName: d.lastName,
          fullName,
          phone: '',
          ciFormatted,
        },
      };
    });
    if (
      isEdit &&
      existingUnit &&
      !mapped.some((item) => item.id === existingUnit.driver.id)
    ) {
      mapped.unshift({
        id: existingUnit.driver.id,
        label: existingUnit.driver.fullName,
        sublabel: `${existingUnit.driver.ciFormatted} · Actual`,
        driver: existingUnit.driver,
      });
    }
    return mapped;
  }, [availableDrivers, isEdit, existingUnit]);

  const ownerDriverOptions = useMemo<DriverOptionItem[]>(() => {
    const mapped: DriverOptionItem[] = ownerDrivers.map((d) => {
      const fullName = `${d.firstName} ${d.lastName}`.trim();
      const ciFormatted = formatDriverCi(
        d.ciNumber,
        d.ciComplement,
        d.ciIssuedDept,
      );
      return {
        id: d.id,
        label: fullName,
        sublabel: `CI ${ciFormatted}`,
        driver: {
          id: d.id,
          firstName: d.firstName,
          lastName: d.lastName,
          fullName,
          phone: '',
          ciFormatted,
        },
      };
    });
    if (
      selectedOwnerDriverObj &&
      !mapped.some((item) => item.id === selectedOwnerDriverObj.id)
    ) {
      mapped.unshift({
        id: selectedOwnerDriverObj.id,
        label: selectedOwnerDriverObj.fullName,
        sublabel: selectedOwnerDriverObj.ciFormatted,
        driver: selectedOwnerDriverObj,
      });
    }
    return mapped;
  }, [ownerDrivers, selectedOwnerDriverObj]);

  const vehicleOptions = useMemo<VehicleOptionItem[]>(() => {
    const mapped: VehicleOptionItem[] = availableVehicles.map((v) => ({
      id: v.id,
      label: `${v.plate} — ${v.brandName} ${v.modelName}`,
      sublabel: `${v.year} · ${v.color}`,
      vehicle: {
        id: v.id,
        plate: v.plate,
        brandName: v.brandName,
        modelName: v.modelName,
        year: v.year,
        color: v.color,
        photoUrl: v.photoUrl,
      },
    }));
    if (
      isEdit &&
      existingUnit &&
      !mapped.some((item) => item.id === existingUnit.vehicle.id)
    ) {
      mapped.unshift({
        id: existingUnit.vehicle.id,
        label: `${existingUnit.vehicle.plate} — ${existingUnit.vehicle.brandName} ${existingUnit.vehicle.modelName}`,
        sublabel: `${existingUnit.vehicle.year} · ${existingUnit.vehicle.color} · Actual`,
        vehicle: existingUnit.vehicle,
      });
    }
    return mapped;
  }, [availableVehicles, isEdit, existingUnit]);

  const partnerOptions = useMemo<PartnerOptionItem[]>(() => {
    const mapped: PartnerOptionItem[] = activePartners.map((p) => ({
      id: p.id,
      label: p.fullName,
      sublabel: `${p.phone} · ${p.affiliateType === 'SOCIO' ? 'Socio' : 'Inquilino'}`,
      partner: {
        id: p.id,
        fullName: p.fullName,
        phone: p.phone,
        affiliateType: p.affiliateType,
      },
    }));
    if (
      selectedPartnerObj &&
      !mapped.some((item) => item.id === selectedPartnerObj.id)
    ) {
      mapped.unshift({
        id: selectedPartnerObj.id,
        label: selectedPartnerObj.fullName,
        sublabel: `${selectedPartnerObj.phone} · ${selectedPartnerObj.affiliateType === 'SOCIO' ? 'Socio' : 'Inquilino'}`,
        partner: selectedPartnerObj,
      });
    }
    return mapped;
  }, [activePartners, selectedPartnerObj]);

  const handleBranchChange = (nextBranchId: string) => {
    createForm.setValue('branchId', nextBranchId, { shouldValidate: true });
    createForm.setValue('mobileNumber', '');
    createForm.setValue('driverId', '');
    createForm.setValue('vehicleId', '');
    createForm.setValue('ownerPartnerId', null);
    createForm.setValue('ownerDriverId', null);
    setSelectedDriverObj(null);
    setSelectedVehicleObj(null);
    setSelectedPartnerObj(null);
    setSelectedOwnerDriverObj(null);
  };

  const setFieldMobileNumber = (num: string) => {
    if (isEdit) {
      editForm.setValue('mobileNumber', num, { shouldValidate: true });
    } else {
      createForm.setValue('mobileNumber', num, { shouldValidate: true });
    }
  };

  const setFieldDriverIsOwner = (nextValue: boolean) => {
    if (isEdit) {
      editForm.setValue('driverIsOwner', nextValue, { shouldValidate: true });
      if (nextValue) {
        editForm.setValue('ownerPartnerId', null, { shouldValidate: true });
        editForm.setValue('ownerDriverId', null, { shouldValidate: true });
        setSelectedPartnerObj(null);
        setSelectedOwnerDriverObj(null);
      }
    } else {
      createForm.setValue('driverIsOwner', nextValue, { shouldValidate: true });
      if (nextValue) {
        createForm.setValue('ownerPartnerId', null, { shouldValidate: true });
        createForm.setValue('ownerDriverId', null, { shouldValidate: true });
        setSelectedPartnerObj(null);
        setSelectedOwnerDriverObj(null);
      }
    }
  };

  const setFieldOwnerKind = (kind: 'PARTNER' | 'DRIVER') => {
    if (isEdit) {
      editForm.setValue('ownerKind', kind);
      editForm.setValue('ownerPartnerId', null, { shouldValidate: false });
      editForm.setValue('ownerDriverId', null, { shouldValidate: false });
    } else {
      createForm.setValue('ownerKind', kind);
      createForm.setValue('ownerPartnerId', null, { shouldValidate: false });
      createForm.setValue('ownerDriverId', null, { shouldValidate: false });
    }
    setSelectedPartnerObj(null);
    setSelectedOwnerDriverObj(null);
  };

  const invalidateFleetCaches = async (unitId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['mobile-units'] }),
      unitId
        ? queryClient.invalidateQueries({ queryKey: ['mobile-unit', unitId] })
        : Promise.resolve(),
      queryClient.invalidateQueries({ queryKey: ['available-numbers'] }),
      queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
      queryClient.invalidateQueries({ queryKey: ['drivers'] }),
    ]);
  };

  const handleCreate = async (values: CreateMobileUnitFormValues) => {
    setServerError(null);
    if (isGlobalAdmin && !values.branchId) {
      createForm.setError('branchId', {
        type: 'manual',
        message: 'Selecciona la sucursal del móvil.',
      });
      return;
    }

    try {
      const ownerKind = values.ownerKind ?? 'PARTNER';
      const created = await mobileUnitsApi.createMobileUnit({
        branchId: isGlobalAdmin ? values.branchId : undefined,
        mobileNumber: values.mobileNumber,
        driverId: values.driverId,
        vehicleId: values.vehicleId,
        groupId: values.groupId,
        mobileTypeId: values.mobileTypeId,
        driverIsOwner: values.driverIsOwner,
        ownerPartnerId:
          values.driverIsOwner || ownerKind !== 'PARTNER'
            ? null
            : (values.ownerPartnerId ?? null),
        ownerDriverId:
          values.driverIsOwner || ownerKind !== 'DRIVER'
            ? null
            : (values.ownerDriverId ?? null),
        entryDate: values.entryDate,
        affiliateType: values.affiliateType,
      });

      await invalidateFleetCaches(created.id);
      toast.success(`Móvil #${created.mobileNumber} creado correctamente.`);
      navigate(`/mobile-units/${created.id}`, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo crear el móvil.',
      );
    }
  };

  const handleEdit = async (values: UpdateMobileUnitFormValues) => {
    if (!id) return;
    setServerError(null);
    try {
      const ownerKind = values.ownerKind ?? 'PARTNER';
      const updated = await mobileUnitsApi.updateMobileUnit(id, {
        mobileNumber: values.mobileNumber,
        driverId: values.driverId,
        vehicleId: values.vehicleId,
        groupId: values.groupId,
        mobileTypeId: values.mobileTypeId,
        driverIsOwner: values.driverIsOwner,
        ownerPartnerId:
          values.driverIsOwner || ownerKind !== 'PARTNER'
            ? null
            : (values.ownerPartnerId ?? null),
        ownerDriverId:
          values.driverIsOwner || ownerKind !== 'DRIVER'
            ? null
            : (values.ownerDriverId ?? null),
        entryDate: values.entryDate,
        affiliateType: values.affiliateType,
        isActive: values.isActive,
      });

      await invalidateFleetCaches(id);
      toast.success(`Móvil #${updated.mobileNumber} actualizado.`);
      navigate(`/mobile-units/${id}`, { replace: true });
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo actualizar el móvil.',
      );
    }
  };

  const handlePartnerCreated = (partner: PartnerView) => {
    setSelectedPartnerObj({
      id: partner.id,
      fullName: partner.fullName,
      phone: partner.phone,
      affiliateType: partner.affiliateType,
    });
    if (isEdit) {
      editForm.setValue('ownerPartnerId', partner.id, { shouldValidate: true });
      editForm.setValue('affiliateType', partner.affiliateType);
    } else {
      createForm.setValue('ownerPartnerId', partner.id, { shouldValidate: true });
      createForm.setValue('affiliateType', partner.affiliateType);
    }
  };

  if (isEdit && loadingUnit) {
    return (
      <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--text-secondary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-yellow)]" />
        <span>Cargando datos del móvil...</span>
      </div>
    );
  }

  const isSubmitting = isEdit
    ? editForm.formState.isSubmitting
    : createForm.formState.isSubmitting;

  const branchOptions = activeBranches.map((branch) => ({
    value: branch.id,
    label: `${branch.departmentCode} — ${branch.name}`,
  }));

  const groupOptions = groups.map((g) => ({ value: g.id, label: g.name }));
  const typeOptions = types.map((t) => ({ value: t.id, label: t.name }));

  const quickNumbers = availableNumbersData?.availableNumbers ?? [];

  return (
    <div className="mx-auto flex max-w-[980px] flex-col gap-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to={isEdit && id ? `/mobile-units/${id}` : '/mobile-units'}>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              Volver
            </Button>
          </Link>
          <div>
            <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
              {isEdit
                ? `Editar móvil #${existingUnit?.mobileNumber ?? ''}`
                : 'Registrar nuevo móvil'}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {isEdit
                ? 'Cambiar de vehículo o desactivar el móvil libera automáticamente el vehículo anterior.'
                : 'Empareja un conductor disponible, un vehículo libre, grupo, tipo y propietario.'}
            </p>
          </div>
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-4 py-3.5 text-[13.5px] text-[var(--status-danger-text)] backdrop-blur-md"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form
        onSubmit={
          isEdit
            ? editForm.handleSubmit(handleEdit)
            : createForm.handleSubmit(handleCreate)
        }
        noValidate
        className="flex flex-col gap-6"
      >
        {/* Bloque 1: Sucursal, Nro de Móvil Disponible, Grupo y Tipo */}
        <Card>
          <CardHeader>
            <CardTitle>Identificación del móvil</CardTitle>
            <CardDescription>
              Elige la sucursal, selecciona un número disponible y clasifica la unidad por grupo y tipo.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 pt-4">
            {!isEdit &&
              (isGlobalAdmin ? (
                <Select
                  label="Sucursal"
                  placeholder="Selecciona una sucursal"
                  options={branchOptions}
                  value={formBranchId ?? ''}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  error={createForm.formState.errors.branchId?.message}
                />
              ) : (
                <Input
                  label="Sucursal"
                  readOnly
                  value={
                    userBranch
                      ? `${userBranch.name} (${userBranch.departmentCode})`
                      : 'Tu sucursal actual'
                  }
                />
              ))}

            {/* Selector de número de móvil + disponibilidad en vivo */}
            <div className="flex flex-col gap-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                    Número de móvil disponible
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Consulta en vivo de <code>/mobile-units/available-numbers</code>.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {NUMBER_RANGES.map((range, idx) => (
                    <button
                      key={range.label}
                      type="button"
                      onClick={() => setRangeIndex(idx)}
                      className={cn(
                        'tabular-nums rounded-[8px] px-2.5 py-1 text-[11.5px] font-semibold transition-all cursor-pointer',
                        idx === rangeIndex
                          ? 'bg-[var(--brand-yellow)] text-[#111311]'
                          : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                      )}
                    >
                      {range.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-4">
                  <Input
                    label="Nro. Móvil"
                    placeholder="Ej. 15"
                    className="tabular-nums font-bold"
                    leftIcon={<Hash className="h-4 w-4" strokeWidth={1.85} />}
                    error={
                      isEdit
                        ? editForm.formState.errors.mobileNumber?.message
                        : createForm.formState.errors.mobileNumber?.message
                    }
                    {...(isEdit
                      ? editForm.register('mobileNumber')
                      : createForm.register('mobileNumber'))}
                  />
                  {availableNumbersData && (
                    <div className="mt-2 flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      <Badge variant="success" showDot={false}>
                        {availableNumbersData.availableNumbers.length} libres
                      </Badge>
                      <Badge variant="neutral" showDot={false}>
                        {availableNumbersData.occupiedNumbers.length} ocupados
                      </Badge>
                    </div>
                  )}
                </div>

                <div className="md:col-span-8">
                  <p className="mb-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    Selección rápida (rango {activeRange.label}):
                  </p>
                  <div className="max-h-32 overflow-y-auto rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2">
                    {loadingNumbers ? (
                      <div className="flex items-center justify-center gap-2 py-5 text-xs text-[var(--text-secondary)]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--brand-yellow)]" />
                        Consultando números libres...
                      </div>
                    ) : quickNumbers.length === 0 ? (
                      <p className="py-5 text-center text-xs text-[var(--text-secondary)]">
                        No hay números libres en este rango. Prueba otro rango o ingresa uno manualmente.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {isEdit && existingUnit && (
                          <button
                            type="button"
                            onClick={() =>
                              setFieldMobileNumber(existingUnit.mobileNumber)
                            }
                            className={cn(
                              'tabular-nums rounded-[8px] border px-2.5 py-1 text-xs font-bold transition-all cursor-pointer',
                              currentMobileNumber === existingUnit.mobileNumber
                                ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)] text-[#111311]'
                                : 'border-[var(--brand-yellow)]/40 bg-[var(--brand-yellow)]/10 text-[var(--brand-yellow)]',
                            )}
                          >
                            #{existingUnit.mobileNumber} (Actual)
                          </button>
                        )}
                        {quickNumbers.map((num) => {
                          const isSelected = currentMobileNumber === num;
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setFieldMobileNumber(num)}
                              className={cn(
                                'tabular-nums min-w-[40px] rounded-[8px] border px-2 py-1 text-xs font-semibold transition-all active:scale-95 cursor-pointer',
                                isSelected
                                  ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)] text-[#111311] shadow-xs'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--brand-yellow)]/60',
                              )}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Grupo y Tipo de Móvil */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-end gap-2">
                <Select
                  label="Grupo de móvil"
                  placeholder={
                    loadingGroups ? 'Cargando grupos...' : 'Selecciona un grupo'
                  }
                  disabled={loadingGroups}
                  options={groupOptions}
                  containerClassName="flex-1"
                  error={
                    isEdit
                      ? editForm.formState.errors.groupId?.message
                      : createForm.formState.errors.groupId?.message
                  }
                  {...(isEdit
                    ? editForm.register('groupId')
                    : createForm.register('groupId'))}
                />
                <Button
                  variant="secondary"
                  title="Crear nuevo grupo"
                  aria-label="Gestionar grupos y tipos"
                  onClick={() => setCatalogsOpen(true)}
                  className="h-[44px] w-[44px] shrink-0 px-0"
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  <span className="sr-only">Nuevo grupo</span>
                </Button>
              </div>

              <div className="flex items-end gap-2">
                <Select
                  label="Tipo de móvil"
                  placeholder={
                    loadingTypes ? 'Cargando tipos...' : 'Selecciona un tipo'
                  }
                  disabled={loadingTypes}
                  options={typeOptions}
                  containerClassName="flex-1"
                  error={
                    isEdit
                      ? editForm.formState.errors.mobileTypeId?.message
                      : createForm.formState.errors.mobileTypeId?.message
                  }
                  {...(isEdit
                    ? editForm.register('mobileTypeId')
                    : createForm.register('mobileTypeId'))}
                />
                <Button
                  variant="secondary"
                  title="Crear nuevo tipo de móvil"
                  aria-label="Gestionar tipos de móvil"
                  onClick={() => setCatalogsOpen(true)}
                  className="h-[44px] w-[44px] shrink-0 px-0"
                  leftIcon={<Plus className="h-4 w-4" />}
                >
                  <span className="sr-only">Nuevo tipo</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bloque 2: Emparejamiento Conductor + Vehículo (con tarjeta solo lectura) */}
        <Card>
          <CardHeader>
            <CardTitle>Emparejamiento: Conductor y Vehículo</CardTitle>
            <CardDescription>
              Solo aparecen conductores activos sin móvil y vehículos disponibles (`onlyAvailable=true`).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 pt-4">
            <div className="grid gap-4 md:grid-cols-2">
              <AsyncCombobox<DriverOptionItem>
                label="Conductor (Usuario de móvil)"
                placeholder="Buscar conductor disponible..."
                searchPlaceholder="Nombre, CI o celular..."
                emptyMessage="No hay conductores disponibles en esta sucursal."
                value={currentDriverId || null}
                selectedItem={
                  selectedDriverObj
                    ? {
                        id: selectedDriverObj.id,
                        label: selectedDriverObj.fullName,
                        sublabel: selectedDriverObj.ciFormatted,
                        driver: selectedDriverObj,
                      }
                    : null
                }
                items={driverOptions}
                isLoading={loadingDrivers}
                disabled={isGlobalAdmin && !formBranchId}
                searchValue={driverSearch}
                onSearchChange={setDriverSearch}
                onSelect={(item) => {
                  const nextId = item?.id ?? '';
                  if (isEdit) {
                    editForm.setValue('driverId', nextId, { shouldValidate: true });
                  } else {
                    createForm.setValue('driverId', nextId, { shouldValidate: true });
                  }
                  setSelectedDriverObj(item?.driver ?? null);
                }}
                error={
                  isEdit
                    ? editForm.formState.errors.driverId?.message
                    : createForm.formState.errors.driverId?.message
                }
              />

              <AsyncCombobox<VehicleOptionItem>
                label="Vehículo disponible"
                placeholder="Buscar vehículo por placa o modelo..."
                searchPlaceholder="Placa, marca, modelo o color..."
                emptyMessage="No hay vehículos disponibles en esta sucursal."
                value={currentVehicleId || null}
                selectedItem={
                  selectedVehicleObj
                    ? {
                        id: selectedVehicleObj.id,
                        label: `${selectedVehicleObj.plate} — ${selectedVehicleObj.brandName} ${selectedVehicleObj.modelName}`,
                        sublabel: `${selectedVehicleObj.year} · ${selectedVehicleObj.color}`,
                        vehicle: selectedVehicleObj,
                      }
                    : null
                }
                items={vehicleOptions}
                isLoading={loadingVehicles}
                disabled={isGlobalAdmin && !formBranchId}
                searchValue={vehicleSearch}
                onSearchChange={setVehicleSearch}
                onSelect={(item) => {
                  const nextId = item?.id ?? '';
                  if (isEdit) {
                    editForm.setValue('vehicleId', nextId, { shouldValidate: true });
                  } else {
                    createForm.setValue('vehicleId', nextId, { shouldValidate: true });
                  }
                  setSelectedVehicleObj(item?.vehicle ?? null);
                }}
                error={
                  isEdit
                    ? editForm.formState.errors.vehicleId?.message
                    : createForm.formState.errors.vehicleId?.message
                }
              />
            </div>

            {/* Tarjeta de Vehículo Solo Lectura con borde punteado */}
            {selectedVehicleObj && (
              <div className="rounded-[16px] border border-dashed border-[var(--border-dashed)] bg-[var(--bg-input-readonly)] p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    Datos del vehículo seleccionado (solo lectura)
                  </span>
                  <Badge variant="brand" showDot={false}>
                    {selectedVehicleObj.plate}
                  </Badge>
                </div>

                <div className="grid items-center gap-4 sm:grid-cols-12">
                  <div className="aspect-[16/10] overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:col-span-4">
                    {selectedVehicleObj.photoUrl ? (
                      <img
                        src={selectedVehicleObj.photoUrl}
                        alt={selectedVehicleObj.plate}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--text-tertiary)]">
                        <CarFront className="h-7 w-7" />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm sm:col-span-8 sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] text-[var(--text-tertiary)]">Marca</p>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {selectedVehicleObj.brandName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-tertiary)]">Modelo</p>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {selectedVehicleObj.modelName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-tertiary)]">Placa</p>
                      <p className="tabular-nums font-bold text-[var(--text-primary)]">
                        {selectedVehicleObj.plate}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-tertiary)]">Año</p>
                      <p className="tabular-nums font-semibold text-[var(--text-primary)]">
                        {selectedVehicleObj.year}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[11px] text-[var(--text-tertiary)]">Color</p>
                      <p className="font-semibold text-[var(--text-primary)]">
                        {selectedVehicleObj.color}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bloque 3: Propietario y Afiliación */}
        <Card>
          <CardHeader>
            <CardTitle>Propietario y afiliación de línea</CardTitle>
            <CardDescription>
              Indica si el conductor es dueño del vehículo/línea o vincula a un socio propietario.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 pt-4">
            {/* Switch: ¿El conductor es el propietario? */}
            <div className="flex items-center justify-between gap-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  ¿El conductor es el propietario?
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {currentDriverIsOwner
                    ? 'Activado: los datos del propietario se toman automáticamente del conductor.'
                    : 'Desactivado: selecciona un socio o inquilino propietario registrado.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={currentDriverIsOwner}
                onClick={() => setFieldDriverIsOwner(!currentDriverIsOwner)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer',
                  currentDriverIsOwner
                    ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]'
                    : 'border-[var(--border-input)] bg-[var(--status-neutral-bg)]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform',
                    currentDriverIsOwner ? 'translate-x-5.5' : 'translate-x-0.5',
                  )}
                />
              </button>
            </div>

            {currentDriverIsOwner ? (
              <div className="flex items-center gap-3 rounded-[14px] border border-dashed border-[var(--border-dashed)] bg-[var(--bg-input-readonly)] px-4 py-3.5">
                <UserCheck className="h-5 w-5 shrink-0 text-[var(--status-success-dot)]" />
                <div className="text-xs">
                  <p className="font-semibold text-[var(--text-primary)]">
                    {selectedDriverObj
                      ? `Propietario: ${selectedDriverObj.fullName}`
                      : 'Selecciona un conductor arriba para completar el propietario'}
                  </p>
                  {selectedDriverObj && (
                    <p className="tabular-nums mt-0.5 text-[var(--text-secondary)]">
                      CI {selectedDriverObj.ciFormatted}
                      {selectedDriverObj.phone ? ` · ${selectedDriverObj.phone}` : ''}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">
                    Tipo de propietario externo
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        {
                          value: 'PARTNER',
                          label: 'Socio / Inquilino externo',
                        },
                        {
                          value: 'DRIVER',
                          label: 'Otro conductor registrado',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFieldOwnerKind(opt.value)}
                        className={cn(
                          'h-[42px] rounded-[12px] border px-3 text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer',
                          currentOwnerKind === opt.value
                            ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]/14 text-[var(--text-primary)] shadow-[0_0_0_1px_var(--brand-yellow)]'
                            : 'border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {currentOwnerKind === 'PARTNER' ? (
                  <AsyncCombobox<PartnerOptionItem>
                    label="Socio / Inquilino propietario"
                    placeholder="Buscar socio activo por nombre o celular..."
                    searchPlaceholder="Nombre, apellido o celular..."
                    emptyMessage="No se encontraron socios activos en esta sucursal."
                    value={currentOwnerPartnerId ?? null}
                    selectedItem={
                      selectedPartnerObj
                        ? {
                            id: selectedPartnerObj.id,
                            label: selectedPartnerObj.fullName,
                            sublabel: selectedPartnerObj.phone,
                            partner: selectedPartnerObj,
                          }
                        : null
                    }
                    items={partnerOptions}
                    isLoading={loadingPartners}
                    disabled={isGlobalAdmin && !formBranchId}
                    searchValue={partnerSearch}
                    onSearchChange={setPartnerSearch}
                    onSelect={(item) => {
                      const nextId = item?.id ?? null;
                      if (isEdit) {
                        editForm.setValue('ownerPartnerId', nextId, {
                          shouldValidate: true,
                        });
                        editForm.setValue('ownerDriverId', null);
                        if (item) {
                          editForm.setValue(
                            'affiliateType',
                            item.partner.affiliateType,
                          );
                        }
                      } else {
                        createForm.setValue('ownerPartnerId', nextId, {
                          shouldValidate: true,
                        });
                        createForm.setValue('ownerDriverId', null);
                        if (item) {
                          createForm.setValue(
                            'affiliateType',
                            item.partner.affiliateType,
                          );
                        }
                      }
                      setSelectedPartnerObj(item?.partner ?? null);
                    }}
                    footerAction={
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-center text-[var(--brand-yellow)]"
                        leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                        onClick={() => setPartnerModalOpen(true)}
                      >
                        Registrar nuevo socio
                      </Button>
                    }
                    error={
                      isEdit
                        ? editForm.formState.errors.ownerPartnerId?.message
                        : createForm.formState.errors.ownerPartnerId?.message
                    }
                  />
                ) : (
                  <AsyncCombobox<DriverOptionItem>
                    label="Conductor propietario (sin duplicar en Socios)"
                    placeholder="Buscar conductor registrado en esta sucursal..."
                    searchPlaceholder="Nombre, CI o celular..."
                    emptyMessage="No se encontraron conductores en esta sucursal."
                    value={currentOwnerDriverId ?? null}
                    selectedItem={
                      selectedOwnerDriverObj
                        ? {
                            id: selectedOwnerDriverObj.id,
                            label: selectedOwnerDriverObj.fullName,
                            sublabel: selectedOwnerDriverObj.ciFormatted,
                            driver: selectedOwnerDriverObj,
                          }
                        : null
                    }
                    items={ownerDriverOptions}
                    isLoading={loadingOwnerDrivers}
                    disabled={isGlobalAdmin && !formBranchId}
                    searchValue={ownerDriverSearch}
                    onSearchChange={setOwnerDriverSearch}
                    onSelect={(item) => {
                      const nextId = item?.id ?? null;
                      if (isEdit) {
                        editForm.setValue('ownerDriverId', nextId, {
                          shouldValidate: true,
                        });
                        editForm.setValue('ownerPartnerId', null);
                      } else {
                        createForm.setValue('ownerDriverId', nextId, {
                          shouldValidate: true,
                        });
                        createForm.setValue('ownerPartnerId', null);
                      }
                      setSelectedOwnerDriverObj(item?.driver ?? null);
                    }}
                    error={
                      isEdit
                        ? editForm.formState.errors.ownerDriverId?.message
                        : createForm.formState.errors.ownerDriverId?.message
                    }
                  />
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Fecha de ingreso"
                type="date"
                className="tabular-nums"
                leftIcon={<Calendar className="h-4 w-4" strokeWidth={1.75} />}
                error={
                  isEdit
                    ? editForm.formState.errors.entryDate?.message
                    : createForm.formState.errors.entryDate?.message
                }
                {...(isEdit
                  ? editForm.register('entryDate')
                  : createForm.register('entryDate'))}
              />

              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Tipo de afiliado
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['SOCIO', 'INQUILINO'] as const).map((type) => {
                    const isSelected = currentAffiliateType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          if (isEdit) {
                            editForm.setValue('affiliateType', type);
                          } else {
                            createForm.setValue('affiliateType', type);
                          }
                        }}
                        className={cn(
                          'h-[44px] rounded-[12px] border text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer',
                          isSelected
                            ? 'border-[var(--brand-yellow)] bg-[var(--brand-yellow)]/14 text-[var(--text-primary)] shadow-[0_0_0_1px_var(--brand-yellow)]'
                            : 'border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--glass-border-strong)]',
                        )}
                      >
                        {type === 'SOCIO' ? 'Socio' : 'Inquilino'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {isEdit && (
              <div className="flex items-center justify-between gap-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                    Móvil activo
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Desactivar el móvil libera automáticamente el vehículo asignado (`isAssigned = false`).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={currentIsActive}
                  onClick={() => editForm.setValue('isActive', !currentIsActive)}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer',
                    currentIsActive
                      ? 'border-emerald-500/40 bg-emerald-500'
                      : 'border-[var(--border-input)] bg-[var(--status-neutral-bg)]',
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform',
                      currentIsActive ? 'translate-x-5.5' : 'translate-x-0.5',
                    )}
                  />
                </button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Link to={isEdit && id ? `/mobile-units/${id}` : '/mobile-units'}>
            <Button variant="secondary" disabled={isSubmitting}>
              Cancelar
            </Button>
          </Link>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            leftIcon={<Save className="h-4 w-4" strokeWidth={1.85} />}
          >
            {isEdit ? 'Guardar cambios' : 'Crear móvil'}
          </Button>
        </div>
      </form>

      <MobileCatalogsModal
        open={catalogsOpen}
        onClose={() => setCatalogsOpen(false)}
        onGroupCreated={(group) => {
          if (isEdit) editForm.setValue('groupId', group.id);
          else createForm.setValue('groupId', group.id);
        }}
        onTypeCreated={(type) => {
          if (isEdit) editForm.setValue('mobileTypeId', type.id);
          else createForm.setValue('mobileTypeId', type.id);
        }}
      />

      <PartnerFormModal
        open={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        defaultBranchId={formBranchId ?? null}
        onSaved={handlePartnerCreated}
      />
    </div>
  );
}
