import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type {
  CreateVehicleBrandPayload,
  CreateVehicleModelPayload,
  CreateVehiclePayload,
  ListVehiclesParams,
  PaginatedVehiclesResponse,
  UpdateVehiclePayload,
  UploadVehiclePhotoResponse,
  VehicleBrandView,
  VehicleModelView,
  VehiclePhotoTag,
  VehicleView,
} from '../../../types/vehicle.types';

export const vehiclesApi = {
  listBrands(): Promise<VehicleBrandView[]> {
    return apiRequest<VehicleBrandView[]>('/vehicle-brands');
  },

  createBrand(payload: CreateVehicleBrandPayload): Promise<VehicleBrandView> {
    return apiRequest<VehicleBrandView>('/vehicle-brands', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  listModels(brandId?: string | null): Promise<VehicleModelView[]> {
    const qs = brandId ? `?brandId=${encodeURIComponent(brandId)}` : '';
    return apiRequest<VehicleModelView[]>(`/vehicle-models${qs}`);
  },

  createModel(payload: CreateVehicleModelPayload): Promise<VehicleModelView> {
    return apiRequest<VehicleModelView>('/vehicle-models', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  listVehicles(
    params: ListVehiclesParams = {},
  ): Promise<PaginatedVehiclesResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.onlyAvailable) {
      query.set('onlyAvailable', 'true');
    } else if (params.status) {
      query.set('status', params.status);
    }
    if (params.brandId) query.set('brandId', params.brandId);
    if (params.modelId) query.set('modelId', params.modelId);
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedVehiclesResponse>(
      `/vehicles${qs ? `?${qs}` : ''}`,
    );
  },

  getVehicle(id: string): Promise<VehicleView> {
    return apiRequest<VehicleView>(`/vehicles/${id}`);
  },

  createVehicle(payload: CreateVehiclePayload): Promise<VehicleView> {
    return apiRequest<VehicleView>('/vehicles', {
      method: 'POST',
      body: cleanPayload({
        branchId: payload.branchId,
        modelId: payload.modelId,
        plate: payload.plate.trim().toUpperCase(),
        year: payload.year,
        color: payload.color,
      } as unknown as Record<string, unknown>),
    });
  },

  updateVehicle(
    id: string,
    payload: UpdateVehiclePayload,
  ): Promise<VehicleView> {
    return apiRequest<VehicleView>(`/vehicles/${id}`, {
      method: 'PATCH',
      body: cleanPayload({
        modelId: payload.modelId,
        plate: payload.plate ? payload.plate.trim().toUpperCase() : undefined,
        year: payload.year,
        color: payload.color,
        status: payload.status,
        reason: payload.reason,
      } as unknown as Record<string, unknown>),
    });
  },

  uploadVehiclePhoto(
    vehicleId: string,
    tag: VehiclePhotoTag,
    file: File,
  ): Promise<UploadVehiclePhotoResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadVehiclePhotoResponse>(
      `/uploads/vehicle-photo/${vehicleId}/${tag}`,
      {
        method: 'POST',
        body: formData,
      },
    );
  },
};
