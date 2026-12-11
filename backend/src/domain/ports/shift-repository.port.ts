import { ShiftAssignment, ShiftTemplate } from '../entities/shift.entity';
import { ShiftAssignmentMode } from '../enums/shift.enum';

export interface CreateShiftTemplateInput {
  branchId: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  assignmentMode: ShiftAssignmentMode;
  color: string;
  sortOrder: number;
}

export interface UpdateShiftTemplateInput {
  name?: string;
  startTime?: string;
  endTime?: string;
  crossesMidnight?: boolean;
  assignmentMode?: ShiftAssignmentMode;
  color?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpsertShiftAssignmentInput {
  branchId: string;
  shiftTemplateId: string;
  shiftDate: string; // YYYY-MM-DD
  mobileGroupId: string | null;
  rangeStart: number | null;
  rangeEnd: number | null;
  notes: string | null;
  createdByUserId: string;
}

export interface UpdateShiftAssignmentInput {
  shiftDate?: string;
  mobileGroupId?: string | null;
  rangeStart?: number | null;
  rangeEnd?: number | null;
  notes?: string | null;
}

export interface BulkUpsertShiftResult {
  created: number;
  updated: number;
  skipped: number;
}

export abstract class ShiftRepositoryPort {
  abstract ensureDefaultTemplates(branchId: string): Promise<ShiftTemplate[]>;
  abstract findTemplatesByBranch(
    branchId: string,
    onlyActive?: boolean,
  ): Promise<ShiftTemplate[]>;
  abstract findTemplateById(id: string): Promise<ShiftTemplate | null>;
  abstract findTemplateByBranchAndCode(
    branchId: string,
    code: string,
  ): Promise<ShiftTemplate | null>;
  abstract createTemplate(
    input: CreateShiftTemplateInput,
  ): Promise<ShiftTemplate>;
  abstract updateTemplate(
    id: string,
    input: UpdateShiftTemplateInput,
  ): Promise<ShiftTemplate | null>;

  abstract findAssignmentsByDateRange(
    branchId: string,
    fromDate: string,
    toDate: string,
  ): Promise<ShiftAssignment[]>;
  abstract findAssignmentById(id: string): Promise<ShiftAssignment | null>;
  abstract findAssignmentBySlot(
    branchId: string,
    shiftTemplateId: string,
    shiftDate: string,
  ): Promise<ShiftAssignment | null>;
  abstract upsertAssignment(
    input: UpsertShiftAssignmentInput,
  ): Promise<ShiftAssignment>;
  abstract bulkUpsertAssignments(
    items: UpsertShiftAssignmentInput[],
    overwrite: boolean,
  ): Promise<BulkUpsertShiftResult>;
  abstract updateAssignment(
    id: string,
    input: UpdateShiftAssignmentInput,
  ): Promise<ShiftAssignment | null>;
  abstract deleteAssignment(id: string): Promise<boolean>;
}
