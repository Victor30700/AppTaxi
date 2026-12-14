export type ShiftAssignmentMode = 'GROUP' | 'MOBILE_RANGE';

export type ShiftCalendarViewMode = 'month' | 'week' | 'agenda';

export interface ShiftTemplateView {
  id: string;
  branchId: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  assignmentMode: ShiftAssignmentMode;
  color: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ShiftAssignmentTemplateRef {
  id: string;
  code: string;
  name: string;
  assignmentMode: ShiftAssignmentMode;
  sortOrder: number;
}

export interface ShiftAssignmentMobileGroupRef {
  id: string;
  code: string;
  name: string;
  rangeStart: number | null;
  rangeEnd: number | null;
  rangeLabel: string | null;
}

export interface ShiftAssignmentView {
  id: string;
  branchId: string;
  shiftDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  color: string;
  template: ShiftAssignmentTemplateRef;
  mobileGroup: ShiftAssignmentMobileGroupRef | null;
  rangeStart: number | null;
  rangeEnd: number | null;
  rangeLabel: string | null;
  displayLabel: string;
  notes: string | null;
}

export interface ShiftCalendarResponse {
  branchId: string;
  fromDate: string;
  toDate: string;
  templates: ShiftTemplateView[];
  assignments: ShiftAssignmentView[];
}

export interface CurrentActiveShiftsResponse {
  branchId: string;
  evaluatedAt: string;
  timezone: string;
  localDate: string;
  localTime: string;
  activeShifts: ShiftAssignmentView[];
}

export interface CreateShiftTemplatePayload {
  branchId?: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
  crossesMidnight?: boolean;
  assignmentMode: ShiftAssignmentMode;
  color?: string;
  sortOrder?: number;
}

export interface UpdateShiftTemplatePayload {
  name?: string;
  startTime?: string;
  endTime?: string;
  crossesMidnight?: boolean;
  assignmentMode?: ShiftAssignmentMode;
  color?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface GenerateDayGroupsConfig {
  groupIds?: string[];
  startingGroupIndex?: number;
  alternateDayAfternoonOnCycle?: boolean;
}

export interface GenerateNightRangeConfig {
  minMobileNumber: number;
  maxMobileNumber: number;
  blockSize: number;
  startNumber?: number;
}

export interface GenerateShiftSchedulePayload {
  branchId?: string;
  fromDate: string;
  toDate: string;
  overwrite?: boolean;
  dayGroups?: GenerateDayGroupsConfig;
  nightRange?: GenerateNightRangeConfig;
}

export interface GenerateShiftScheduleResponse {
  branchId: string;
  fromDate: string;
  toDate: string;
  created: number;
  updated: number;
  skipped: number;
  assignments: ShiftAssignmentView[];
}

export interface CreateShiftAssignmentPayload {
  shiftTemplateId: string;
  shiftDate: string;
  mobileGroupId?: string | null;
  rangeStart?: number | null;
  rangeEnd?: number | null;
  notes?: string | null;
  overwrite?: boolean;
}

export interface UpdateShiftAssignmentPayload {
  shiftDate?: string;
  mobileGroupId?: string | null;
  rangeStart?: number | null;
  rangeEnd?: number | null;
  notes?: string | null;
}

export interface DeleteShiftAssignmentResponse {
  deleted: boolean;
  id: string;
}
