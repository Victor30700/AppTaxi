import { ShiftAssignmentMode } from '../enums/shift.enum';

export interface ShiftTemplateProps {
  id: string;
  branchId: string;
  code: string;
  name: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  crossesMidnight: boolean;
  assignmentMode: ShiftAssignmentMode;
  color: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class ShiftTemplate {
  readonly id: string;
  readonly branchId: string;
  readonly code: string;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly crossesMidnight: boolean;
  readonly assignmentMode: ShiftAssignmentMode;
  readonly color: string;
  readonly sortOrder: number;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: ShiftTemplateProps) {
    this.id = props.id;
    this.branchId = props.branchId;
    this.code = props.code;
    this.name = props.name;
    this.startTime = props.startTime;
    this.endTime = props.endTime;
    this.crossesMidnight = props.crossesMidnight;
    this.assignmentMode = props.assignmentMode;
    this.color = props.color;
    this.sortOrder = props.sortOrder;
    this.isActive = props.isActive;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}

export interface ShiftAssignmentProps {
  id: string;
  branchId: string;
  shiftTemplateId: string;
  templateCode: string;
  templateName: string;
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  assignmentMode: ShiftAssignmentMode;
  color: string;
  sortOrder: number;
  shiftDate: string; // YYYY-MM-DD
  mobileGroupId: string | null;
  groupCode: string | null;
  groupName: string | null;
  groupRangeStart: number | null;
  groupRangeEnd: number | null;
  rangeStart: number | null;
  rangeEnd: number | null;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class ShiftAssignment {
  readonly id: string;
  readonly branchId: string;
  readonly shiftTemplateId: string;
  readonly templateCode: string;
  readonly templateName: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly crossesMidnight: boolean;
  readonly assignmentMode: ShiftAssignmentMode;
  readonly color: string;
  readonly sortOrder: number;
  readonly shiftDate: string;
  readonly mobileGroupId: string | null;
  readonly groupCode: string | null;
  readonly groupName: string | null;
  readonly groupRangeStart: number | null;
  readonly groupRangeEnd: number | null;
  readonly rangeStart: number | null;
  readonly rangeEnd: number | null;
  readonly notes: string | null;
  readonly createdByUserId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: ShiftAssignmentProps) {
    this.id = props.id;
    this.branchId = props.branchId;
    this.shiftTemplateId = props.shiftTemplateId;
    this.templateCode = props.templateCode;
    this.templateName = props.templateName;
    this.startTime = props.startTime;
    this.endTime = props.endTime;
    this.crossesMidnight = props.crossesMidnight;
    this.assignmentMode = props.assignmentMode;
    this.color = props.color;
    this.sortOrder = props.sortOrder;
    this.shiftDate = props.shiftDate;
    this.mobileGroupId = props.mobileGroupId;
    this.groupCode = props.groupCode;
    this.groupName = props.groupName;
    this.groupRangeStart = props.groupRangeStart;
    this.groupRangeEnd = props.groupRangeEnd;
    this.rangeStart = props.rangeStart;
    this.rangeEnd = props.rangeEnd;
    this.notes = props.notes;
    this.createdByUserId = props.createdByUserId;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
