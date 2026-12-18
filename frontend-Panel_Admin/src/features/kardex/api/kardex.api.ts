import {
  apiDownloadBlob,
  apiRequest,
  type BlobDownloadResult,
} from '../../../lib/api-client';
import type {
  DriverKardexByDriverParams,
  DriverKardexByDriverView,
  ExportDriverKardexPdfParams,
  ExportVehicleKardexPdfParams,
  ListDriverKardexParams,
  ListVehicleKardexParams,
  PaginatedDriverKardexResponse,
  PaginatedVehicleKardexResponse,
  VehicleKardexByPlateParams,
  VehicleKardexByPlateView,
} from '../types/kardex.types';

function getTodayDateSlug(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const kardexApi = {
  listVehicleKardex(
    params: ListVehicleKardexParams = {},
  ): Promise<PaginatedVehicleKardexResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.plate?.trim()) query.set('plate', params.plate.trim());
    if (params.brandModel?.trim()) {
      query.set('brandModel', params.brandModel.trim());
    }
    if (params.reason?.trim()) query.set('reason', params.reason.trim());
    if (params.movementType) query.set('movementType', params.movementType);
    if (params.fromDate?.trim()) query.set('fromDate', params.fromDate.trim());
    if (params.toDate?.trim()) query.set('toDate', params.toDate.trim());
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedVehicleKardexResponse>(
      `/kardex/vehicles${qs ? `?${qs}` : ''}`,
    );
  },

  getVehicleKardexByPlate(
    params: VehicleKardexByPlateParams,
  ): Promise<VehicleKardexByPlateView> {
    const query = new URLSearchParams();
    query.set('plate', params.plate.trim());
    if (params.fromDate?.trim()) query.set('fromDate', params.fromDate.trim());
    if (params.toDate?.trim()) query.set('toDate', params.toDate.trim());
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    return apiRequest<VehicleKardexByPlateView>(
      `/kardex/vehicles/by-plate?${query.toString()}`,
    );
  },

  listDriverKardex(
    params: ListDriverKardexParams = {},
  ): Promise<PaginatedDriverKardexResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.driverId) query.set('driverId', params.driverId);
    if (params.mobileUnitId) query.set('mobileUnitId', params.mobileUnitId);
    if (params.mobileNumber?.trim()) {
      query.set('mobileNumber', params.mobileNumber.trim());
    }
    if (params.movementType) query.set('movementType', params.movementType);
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.fromDate?.trim()) query.set('fromDate', params.fromDate.trim());
    if (params.toDate?.trim()) query.set('toDate', params.toDate.trim());
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedDriverKardexResponse>(
      `/kardex/drivers${qs ? `?${qs}` : ''}`,
    );
  },

  getDriverKardexByDriver(
    params: DriverKardexByDriverParams,
  ): Promise<DriverKardexByDriverView> {
    const query = new URLSearchParams();
    if (params.driverId?.trim()) {
      query.set('driverId', params.driverId.trim());
    } else if (params.ciNumber?.trim()) {
      query.set('ciNumber', params.ciNumber.trim());
      if (params.ciComplement?.trim()) {
        query.set('ciComplement', params.ciComplement.trim());
      }
    }
    if (params.fromDate?.trim()) query.set('fromDate', params.fromDate.trim());
    if (params.toDate?.trim()) query.set('toDate', params.toDate.trim());
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    return apiRequest<DriverKardexByDriverView>(
      `/kardex/drivers/by-driver?${query.toString()}`,
    );
  },

  exportVehicleKardexPdf(
    params: ExportVehicleKardexPdfParams = {},
  ): Promise<BlobDownloadResult> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.plate?.trim()) query.set('plate', params.plate.trim());
    if (params.brandModel?.trim()) {
      query.set('brandModel', params.brandModel.trim());
    }
    if (params.reason?.trim()) query.set('reason', params.reason.trim());
    if (params.movementType) query.set('movementType', params.movementType);
    if (params.fromDate?.trim()) query.set('fromDate', params.fromDate.trim());
    if (params.toDate?.trim()) query.set('toDate', params.toDate.trim());

    const qs = query.toString();
    const today = getTodayDateSlug();
    const fallbackFilename = params.plate?.trim()
      ? `kardex-vehiculo-${params.plate.trim().toUpperCase()}-${today}.pdf`
      : `kardex-vehiculos-${today}.pdf`;

    return apiDownloadBlob(
      `/kardex/vehicles/export/pdf${qs ? `?${qs}` : ''}`,
      fallbackFilename,
    );
  },

  exportDriverKardexPdf(
    params: ExportDriverKardexPdfParams = {},
  ): Promise<BlobDownloadResult> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.driverId?.trim()) query.set('driverId', params.driverId.trim());
    if (params.ciNumber?.trim()) query.set('ciNumber', params.ciNumber.trim());
    if (params.ciComplement?.trim()) {
      query.set('ciComplement', params.ciComplement.trim());
    }
    if (params.mobileUnitId) query.set('mobileUnitId', params.mobileUnitId);
    if (params.mobileNumber?.trim()) {
      query.set('mobileNumber', params.mobileNumber.trim());
    }
    if (params.movementType) query.set('movementType', params.movementType);
    if (params.search?.trim()) query.set('search', params.search.trim());
    if (params.fromDate?.trim()) query.set('fromDate', params.fromDate.trim());
    if (params.toDate?.trim()) query.set('toDate', params.toDate.trim());

    const qs = query.toString();
    const today = getTodayDateSlug();
    const fallbackFilename = params.ciNumber?.trim()
      ? `kardex-conductor-${params.ciNumber.trim()}-${today}.pdf`
      : params.driverId?.trim()
        ? `kardex-conductor-${today}.pdf`
        : `kardex-conductores-${today}.pdf`;

    return apiDownloadBlob(
      `/kardex/drivers/export/pdf${qs ? `?${qs}` : ''}`,
      fallbackFilename,
    );
  },
};
