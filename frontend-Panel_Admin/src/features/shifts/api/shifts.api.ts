import { apiRequest } from '../../../lib/api-client';
import type {
  CreateShiftAssignmentPayload,
  CreateShiftTemplatePayload,
  CurrentActiveShiftsResponse,
  DeleteShiftAssignmentResponse,
  GenerateShiftSchedulePayload,
  GenerateShiftScheduleResponse,
  ShiftAssignmentView,
  ShiftCalendarResponse,
  ShiftTemplateView,
  UpdateShiftAssignmentPayload,
  UpdateShiftTemplatePayload,
} from '../types/shift.types';

export const shiftsApi = {
  listTemplates(branchId?: string | null): Promise<ShiftTemplateView[]> {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    return apiRequest<ShiftTemplateView[]>(`/shifts/templates${qs}`);
  },

  createTemplate(
    payload: CreateShiftTemplatePayload,
  ): Promise<ShiftTemplateView> {
    const body: Record<string, unknown> = {
      code: payload.code.trim().toUpperCase(),
      name: payload.name.trim(),
      startTime: payload.startTime,
      endTime: payload.endTime,
      assignmentMode: payload.assignmentMode,
    };
    if (payload.branchId) body.branchId = payload.branchId;
    if (payload.crossesMidnight !== undefined) {
      body.crossesMidnight = payload.crossesMidnight;
    }
    if (payload.color) body.color = payload.color;
    if (payload.sortOrder !== undefined) body.sortOrder = payload.sortOrder;

    return apiRequest<ShiftTemplateView>('/shifts/templates', {
      method: 'POST',
      body,
    });
  },

  updateTemplate(
    id: string,
    payload: UpdateShiftTemplatePayload,
  ): Promise<ShiftTemplateView> {
    const body: Record<string, unknown> = {};
    if (payload.name !== undefined) body.name = payload.name.trim();
    if (payload.startTime !== undefined) body.startTime = payload.startTime;
    if (payload.endTime !== undefined) body.endTime = payload.endTime;
    if (payload.crossesMidnight !== undefined) {
      body.crossesMidnight = payload.crossesMidnight;
    }
    if (payload.assignmentMode !== undefined) {
      body.assignmentMode = payload.assignmentMode;
    }
    if (payload.color !== undefined) body.color = payload.color;
    if (payload.sortOrder !== undefined) body.sortOrder = payload.sortOrder;
    if (payload.isActive !== undefined) body.isActive = payload.isActive;

    return apiRequest<ShiftTemplateView>(`/shifts/templates/${id}`, {
      method: 'PATCH',
      body,
    });
  },

  getCalendar(params: {
    branchId?: string | null;
    fromDate: string;
    toDate: string;
  }): Promise<ShiftCalendarResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    query.set('fromDate', params.fromDate);
    query.set('toDate', params.toDate);
    return apiRequest<ShiftCalendarResponse>(
      `/shifts/calendar?${query.toString()}`,
    );
  },

  generateSchedule(
    payload: GenerateShiftSchedulePayload,
  ): Promise<GenerateShiftScheduleResponse> {
    const body: Record<string, unknown> = {
      fromDate: payload.fromDate,
      toDate: payload.toDate,
      overwrite: Boolean(payload.overwrite),
    };
    if (payload.branchId) body.branchId = payload.branchId;
    if (payload.dayGroups) body.dayGroups = payload.dayGroups;
    if (payload.nightRange) body.nightRange = payload.nightRange;

    return apiRequest<GenerateShiftScheduleResponse>('/shifts/generate', {
      method: 'POST',
      body,
    });
  },

  createAssignment(
    payload: CreateShiftAssignmentPayload,
  ): Promise<ShiftAssignmentView> {
    const body: Record<string, unknown> = {
      shiftTemplateId: payload.shiftTemplateId,
      shiftDate: payload.shiftDate,
    };
    if (payload.mobileGroupId !== undefined) {
      body.mobileGroupId = payload.mobileGroupId;
    }
    if (payload.rangeStart !== undefined) body.rangeStart = payload.rangeStart;
    if (payload.rangeEnd !== undefined) body.rangeEnd = payload.rangeEnd;
    if (payload.notes !== undefined) {
      body.notes = payload.notes?.trim() ? payload.notes.trim() : null;
    }
    if (payload.overwrite !== undefined) body.overwrite = payload.overwrite;

    return apiRequest<ShiftAssignmentView>('/shifts/assignments', {
      method: 'POST',
      body,
    });
  },

  updateAssignment(
    id: string,
    payload: UpdateShiftAssignmentPayload,
  ): Promise<ShiftAssignmentView> {
    const body: Record<string, unknown> = {};
    if (payload.shiftDate !== undefined) body.shiftDate = payload.shiftDate;
    if (payload.mobileGroupId !== undefined) {
      body.mobileGroupId = payload.mobileGroupId;
    }
    if (payload.rangeStart !== undefined) body.rangeStart = payload.rangeStart;
    if (payload.rangeEnd !== undefined) body.rangeEnd = payload.rangeEnd;
    if (payload.notes !== undefined) {
      body.notes = payload.notes?.trim() ? payload.notes.trim() : null;
    }

    return apiRequest<ShiftAssignmentView>(`/shifts/assignments/${id}`, {
      method: 'PATCH',
      body,
    });
  },

  deleteAssignment(id: string): Promise<DeleteShiftAssignmentResponse> {
    return apiRequest<DeleteShiftAssignmentResponse>(
      `/shifts/assignments/${id}`,
      { method: 'DELETE' },
    );
  },

  getCurrentShifts(
    branchId?: string | null,
    at?: string,
  ): Promise<CurrentActiveShiftsResponse> {
    const query = new URLSearchParams();
    if (branchId) query.set('branchId', branchId);
    if (at) query.set('at', at);
    const qs = query.toString();
    return apiRequest<CurrentActiveShiftsResponse>(
      `/shifts/current${qs ? `?${qs}` : ''}`,
    );
  },
};
