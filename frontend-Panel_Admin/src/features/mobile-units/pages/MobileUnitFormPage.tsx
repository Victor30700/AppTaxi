import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CarFront,
  FileText,
  Hash,
  Loader2,
  Plus,
  RefreshCw,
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
  DatePicker,
  DropdownSelect,
  FormPageTemplate,
  Input,
  Modal,
  type AsyncComboboxItem,
} from '../../../ui';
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
  MobileGroupView,
  MobileTypeView,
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
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [newGroupCode, setNewGroupCode] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [savingGroup, setSavingGroup] = useState(false);
  const [groupModalError, setGroupModalError] = useState<string | null>(null);

  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeDescription, setNewTypeDescription] = useState('');
  const [savingType, setSavingType] = useState(false);
  const [typeModalError, setTypeModalError] = useState<string | null>(null);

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
      isTemporaryVehicleReplacement: false,
      reason: '',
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
        isTemporaryVehicleReplacement: false,
        reason: '',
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
  const currentGroupId = isEdit
    ? editForm.watch('groupId')
    : createForm.watch('groupId');
  const currentMobileTypeId = isEdit
    ? editForm.watch('mobileTypeId')
    : createForm.watch('mobileTypeId');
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
  const currentEntryDate = isEdit
    ? editForm.watch('entryDate')
    : createForm.watch('entryDate');
  const currentIsActive = isEdit ? editForm.watch('isActive') : true;
  const currentIsTempReplacement = isEdit
    ? Boolean(editForm.watch('isTemporaryVehicleReplacement'))
    : false;
  const vehicleChanged =
    isEdit &&
    Boolean(existingUnit) &&
    Boolean(currentVehicleId) &&
    currentVehicleId !== existingUnit!.vehicle.id;

  useEffect(() => {
    if (isEdit && !vehicleChanged && editForm.getValues('isTemporaryVehicleReplacement')) {
      editForm.setValue('isTemporaryVehicleReplacement', false);
    }
  }, [isEdit, vehicleChanged, editForm]);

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

  const setFieldGroupId = (groupId: string) => {
    if (isEdit) {
      editForm.setValue('groupId', groupId, { shouldValidate: true });
    } else {
      createForm.setValue('groupId', groupId, { shouldValidate: true });
    }
  };

  const setFieldMobileTypeId = (mobileTypeId: string) => {
    if (isEdit) {
      editForm.setValue('mobileTypeId', mobileTypeId, { shouldValidate: true });
    } else {
      createForm.setValue('mobileTypeId', mobileTypeId, { shouldValidate: true });
    }
  };

  const handleCreateGroupSubmit = async () => {
    const code = newGroupCode.trim().toUpperCase();
    const name = newGroupName.trim();
    if (!code) {
      setGroupModalError('Ingresa el código del grupo (ej. AA).');
      return;
    }
    setGroupModalError(null);
    setSavingGroup(true);
    try {
      const created = await mobileUnitsApi.createGroup({
        code,
        name: name || undefined,
      });
      queryClient.setQueryData<MobileGroupView[]>(
        ['mobile-groups'],
        (prev = []) => {
          const exists = prev.some((g) => g.id === created.id);
          return exists ? prev : [...prev, created];
        },
      );
      await queryClient.invalidateQueries({ queryKey: ['mobile-groups'] });
      setFieldGroupId(created.id);
      setNewGroupCode('');
      setNewGroupName('');
      setGroupModalOpen(false);
      toast.success(`Grupo "${created.name}" creado y seleccionado.`);
    } catch (error) {
      setGroupModalError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo crear el grupo.',
      );
    } finally {
      setSavingGroup(false);
    }
  };

  const handleCreateTypeSubmit = async () => {
    const name = newTypeName.trim();
    const description = newTypeDescription.trim();
    if (name.length < 2) {
      setTypeModalError('Ingresa un nombre válido (mínimo 2 caracteres).');
      return;
    }
    setTypeModalError(null);
    setSavingType(true);
    try {
      const created = await mobileUnitsApi.createType({
        name,
        description: description || undefined,
      });
      queryClient.setQueryData<MobileTypeView[]>(
        ['mobile-types'],
        (prev = []) => {
          const exists = prev.some((t) => t.id === created.id);
          return exists ? prev : [...prev, created];
        },
      );
      await queryClient.invalidateQueries({ queryKey: ['mobile-types'] });
      setFieldMobileTypeId(created.id);
      setNewTypeName('');
      setNewTypeDescription('');
      setTypeModalOpen(false);
      toast.success(`Tipo "${created.name}" creado y seleccionado.`);
    } catch (error) {
      setTypeModalError(
        error instanceof ApiError
          ? error.message
          : 'No se pudo crear el tipo de móvil.',
      );
    } finally {
      setSavingType(false);
    }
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
    const branchToSend = isGlobalAdmin
      ? values.branchId || defaultBranchId
      : undefined;

    if (isGlobalAdmin && !branchToSend) {
      setServerError(
        'No hay una sucursal activa disponible para registrar el móvil.',
      );
      return;
    }

    try {
      const ownerKind = values.ownerKind ?? 'PARTNER';
      const created = await mobileUnitsApi.createMobileUnit({
        branchId: branchToSend,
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
        isTemporaryVehicleReplacement: vehicleChanged
          ? Boolean(values.isTemporaryVehicleReplacement)
          : undefined,
        reason: values.reason?.trim() || undefined,
      });

      await invalidateFleetCaches(id);
      toast.success(`Móvil #${updated.mobileNumber} actualizado.`);
      navigate('/mobile-units', { replace: true });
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
        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-primary)]" />
        <span>Cargando datos del móvil...</span>
      </div>
    );
  }

  const isSubmitting = isEdit
    ? editForm.formState.isSubmitting
    : createForm.formState.isSubmitting;

  const groupOptions = groups.map((g) => ({ value: g.id, label: g.name }));
  const typeOptions = types.map((t) => ({ value: t.id, label: t.name }));

  const quickNumbers = availableNumbersData?.availableNumbers ?? [];

  return (
    <FormPageTemplate
      backTo="/mobile-units"
      backLabel="Volver a móviles"
      title={
        isEdit
          ? `Editar móvil #${existingUnit?.mobileNumber ?? ''}`
          : 'Registrar nuevo móvil'
      }
      description={
        isEdit
          ? 'Actualiza la asignación de conductor, vehículo, grupo, tipo o estado operativo.'
          : 'Empareja un conductor disponible, un vehículo libre, grupo, tipo y propietario.'
      }
      className="max-w-[1160px] pb-10"
    >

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
        {/* Bloque 1: Nro de Móvil Disponible, Grupo y Tipo */}
        <Card>
          <CardHeader>
            <CardTitle>Identificación del móvil</CardTitle>
            <CardDescription>
              Selecciona un número disponible y clasifica la unidad por grupo y tipo.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5 pt-4">
            {/* Selector de número de móvil + disponibilidad en vivo */}
            <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                    Número de móvil disponible
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Elige un número libre del rango o escríbelo manualmente.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {NUMBER_RANGES.map((range, idx) => (
                    <button
                      key={range.label}
                      type="button"
                      onClick={() => setRangeIndex(idx)}
                      className={cn(
                        'tabular-nums rounded-full px-3 py-1 text-[11.5px] font-semibold transition-all cursor-pointer',
                        idx === rangeIndex
                          ? 'bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-sm'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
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
                  <div className="max-h-32 overflow-y-auto rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2">
                    {loadingNumbers ? (
                      <div className="flex items-center justify-center gap-2 py-5 text-xs text-[var(--text-secondary)]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--text-primary)]" />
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
                              'tabular-nums rounded-[10px] border px-2.5 py-1 text-xs font-bold transition-all cursor-pointer',
                              currentMobileNumber === existingUnit.mobileNumber
                                ? 'border-[var(--action-primary-bg)] bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)]'
                                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]',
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
                                'tabular-nums min-w-[40px] rounded-[10px] border px-2 py-1 text-xs font-semibold transition-all active:scale-95 cursor-pointer',
                                isSelected
                                  ? 'border-[var(--action-primary-bg)] bg-[var(--action-primary-bg)] text-[var(--action-primary-ink)] shadow-xs'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] hover:border-[var(--border-strong)]',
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

            {/* Grupo y Tipo de Móvil con DropdownSelect + botón + con modal separado */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-end gap-2">
                <DropdownSelect
                  label="Grupo de móvil"
                  placeholder={
                    loadingGroups ? 'Cargando grupos...' : 'Selecciona un grupo'
                  }
                  searchPlaceholder="Buscar grupo..."
                  emptyMessage="No se encontraron grupos"
                  searchable
                  disabled={loadingGroups}
                  isLoading={loadingGroups}
                  options={groupOptions}
                  value={currentGroupId}
                  onChange={setFieldGroupId}
                  containerClassName="flex-1"
                  error={
                    isEdit
                      ? editForm.formState.errors.groupId?.message
                      : createForm.formState.errors.groupId?.message
                  }
                />
                <button
                  type="button"
                  title="Crear nuevo grupo"
                  aria-label="Crear nuevo grupo"
                  onClick={() => {
                    setNewGroupCode('');
                    setNewGroupName('');
                    setGroupModalError(null);
                    setGroupModalOpen(true);
                  }}
                  className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border border-[var(--border-input)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] active:scale-95 cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>

              <div className="flex items-end gap-2">
                <DropdownSelect
                  label="Tipo de móvil"
                  placeholder={
                    loadingTypes ? 'Cargando tipos...' : 'Selecciona un tipo'
                  }
                  searchPlaceholder="Buscar tipo..."
                  emptyMessage="No se encontraron tipos"
                  searchable
                  disabled={loadingTypes}
                  isLoading={loadingTypes}
                  options={typeOptions}
                  value={currentMobileTypeId}
                  onChange={setFieldMobileTypeId}
                  containerClassName="flex-1"
                  error={
                    isEdit
                      ? editForm.formState.errors.mobileTypeId?.message
                      : createForm.formState.errors.mobileTypeId?.message
                  }
                />
                <button
                  type="button"
                  title="Crear nuevo tipo de móvil"
                  aria-label="Crear nuevo tipo de móvil"
                  onClick={() => {
                    setNewTypeName('');
                    setNewTypeDescription('');
                    setTypeModalError(null);
                    setTypeModalOpen(true);
                  }}
                  className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border border-[var(--border-input)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface)] active:scale-95 cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bloque 2: Emparejamiento Conductor + Vehículo (con tarjeta solo lectura) */}
        <Card>
          <CardHeader>
            <CardTitle>Emparejamiento: Conductor y Vehículo</CardTitle>
            <CardDescription>
              Solo aparecen conductores activos sin móvil asignado y vehículos disponibles.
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
                    if (existingUnit && nextId === existingUnit.vehicle.id) {
                      editForm.setValue('isTemporaryVehicleReplacement', false);
                    }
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

            {/* Opción de reemplazo temporal al cambiar de vehículo en modo edición */}
            {vehicleChanged && (
              <label className="flex cursor-pointer items-start gap-3 rounded-[16px] border border-[var(--badge-info-border)] bg-[var(--badge-info-bg)] px-4 py-3.5 transition-colors hover:brightness-[0.98]">
                <input
                  type="checkbox"
                  checked={currentIsTempReplacement}
                  onChange={(e) =>
                    editForm.setValue(
                      'isTemporaryVehicleReplacement',
                      e.target.checked,
                      { shouldDirty: true },
                    )
                  }
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[var(--border-input)] accent-[var(--action-primary-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--text-primary)]">
                    <RefreshCw className="h-3.5 w-3.5 text-[var(--badge-info-text)]" strokeWidth={2} aria-hidden="true" />
                    Reemplazo temporal
                  </span>
                  <span className="text-[12px] leading-snug text-[var(--text-secondary)]">
                    Conserva el vehículo titular para poder retornar luego sin modificar la asignación principal del móvil.
                    {existingUnit?.primaryVehicle &&
                      existingUnit.primaryVehicle.id !== existingUnit.vehicle.id && (
                        <>
                          {' '}
                          Vehículo titular actual:{' '}
                          <strong className="tabular-nums font-semibold text-[var(--text-primary)]">
                            {existingUnit.primaryVehicle.plate}
                          </strong>
                          .
                        </>
                      )}
                  </span>
                </span>
              </label>
            )}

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
                    ? 'border-[var(--action-primary-bg)] bg-[var(--action-primary-bg)]'
                    : 'border-[var(--border-input)] bg-[var(--status-neutral-bg)]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-4.5 w-4.5 rounded-full shadow-sm transition-transform',
                    currentDriverIsOwner
                      ? 'translate-x-5.5 bg-[var(--action-primary-ink)]'
                      : 'translate-x-0.5 bg-white',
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
                            ? 'border-[var(--action-primary-bg)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] ring-1 ring-[var(--action-primary-bg)]'
                            : 'border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]',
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
                        className="w-full justify-center text-[var(--text-primary)]"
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
              <DatePicker
                label="Fecha de ingreso"
                placeholder="Selecciona fecha de ingreso"
                value={currentEntryDate ?? ''}
                onChange={(nextIso) => {
                  if (isEdit) {
                    editForm.setValue('entryDate', nextIso, {
                      shouldValidate: true,
                    });
                  } else {
                    createForm.setValue('entryDate', nextIso, {
                      shouldValidate: true,
                    });
                  }
                }}
                error={
                  isEdit
                    ? editForm.formState.errors.entryDate?.message
                    : createForm.formState.errors.entryDate?.message
                }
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
                            ? 'border-[var(--action-primary-bg)] bg-[var(--bg-surface-muted)] text-[var(--text-primary)] ring-1 ring-[var(--action-primary-bg)]'
                            : 'border-[var(--border-input)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]',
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
              <div className="flex flex-col gap-4 pt-1">
                <div className="flex items-center justify-between gap-4 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3">
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                      Móvil activo
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Desactivar el móvil libera automáticamente el vehículo asignado.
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

                <div className="border-t border-[var(--border-subtle)] pt-4">
                  <Input
                    label="Motivo del cambio (opcional)"
                    placeholder="Ej. Vehículo titular en mantenimiento mecánico o cambio de turno"
                    hint="Si lo dejas vacío, el historial registrará un motivo descriptivo automáticamente."
                    maxLength={300}
                    leftIcon={<FileText className="h-4 w-4" strokeWidth={1.85} />}
                    error={editForm.formState.errors.reason?.message}
                    {...editForm.register('reason')}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Link to="/mobile-units">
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

      {/* Modal separado: Nuevo grupo de móvil */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title="Nuevo grupo de móvil"
        description="Registra un nuevo grupo para clasificar tus unidades móviles."
        size="sm"
      >
        <div className="flex flex-col gap-4">
          {groupModalError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-xs text-[var(--status-danger-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{groupModalError}</span>
            </div>
          )}

          <Input
            label="Código del grupo"
            placeholder="Ej. AA"
            value={newGroupCode}
            onChange={(e) => {
              setNewGroupCode(e.target.value);
              if (groupModalError) setGroupModalError(null);
            }}
            className="uppercase"
          />

          <Input
            label="Nombre (opcional)"
            placeholder="Ej. Grupo AA"
            hint="Si se omite, se genera automáticamente como 'Grupo <código>'."
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <Button
              variant="secondary"
              onClick={() => setGroupModalOpen(false)}
              disabled={savingGroup}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              isLoading={savingGroup}
              onClick={() => void handleCreateGroupSubmit()}
            >
              Guardar grupo
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal separado: Nuevo tipo de móvil */}
      <Modal
        open={typeModalOpen}
        onClose={() => setTypeModalOpen(false)}
        title="Nuevo tipo de móvil"
        description="Agrega una nueva categoría de vehículo para los móviles."
        size="sm"
      >
        <div className="flex flex-col gap-4">
          {typeModalError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[14px] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-3 text-xs text-[var(--status-danger-text)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{typeModalError}</span>
            </div>
          )}

          <Input
            label="Nombre del tipo"
            placeholder="Ej. Camioneta"
            value={newTypeName}
            onChange={(e) => {
              setNewTypeName(e.target.value);
              if (typeModalError) setTypeModalError(null);
            }}
          />

          <Input
            label="Descripción (opcional)"
            placeholder="Ej. Vehículo tipo camioneta 4x4"
            value={newTypeDescription}
            onChange={(e) => setNewTypeDescription(e.target.value)}
          />

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <Button
              variant="secondary"
              onClick={() => setTypeModalOpen(false)}
              disabled={savingType}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              isLoading={savingType}
              onClick={() => void handleCreateTypeSubmit()}
            >
              Guardar tipo
            </Button>
          </div>
        </div>
      </Modal>

      <PartnerFormModal
        open={partnerModalOpen}
        onClose={() => setPartnerModalOpen(false)}
        defaultBranchId={formBranchId ?? null}
        onSaved={handlePartnerCreated}
      />
    </FormPageTemplate>
  );
}
