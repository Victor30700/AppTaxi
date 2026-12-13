import {
  ShiftAssignment,
  ShiftTemplate,
} from '../../../domain/entities/shift.entity';
import { User } from '../../../domain/entities/user.entity';
import { ShiftAssignmentMode } from '../../../domain/enums/shift.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import {
  ShiftRepositoryPort,
  UpsertShiftAssignmentInput,
} from '../../../domain/ports/shift-repository.port';
import { formatMobileRangeLabel } from '../mobile-units/mobile-unit-views';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MAX_RANGE_DAYS = 93;
const BOLIVIA_TIMEZONE = 'America/La_Paz';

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

export interface ShiftAssignmentView {
  id: string;
  branchId: string;
  shiftDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (shiftDate + 1 si crossesMidnight)
  startTime: string;
  endTime: string;
  crossesMidnight: boolean;
  color: string;
  template: {
    id: string;
    code: string;
    name: string;
    assignmentMode: ShiftAssignmentMode;
    sortOrder: number;
  };
  mobileGroup: {
    id: string;
    code: string;
    name: string;
    rangeStart: number | null;
    rangeEnd: number | null;
    rangeLabel: string | null;
  } | null;
  rangeStart: number | null;
  rangeEnd: number | null;
  rangeLabel: string | null;
  displayLabel: string;
  notes: string | null;
}

export interface ShiftCalendarView {
  branchId: string;
  fromDate: string;
  toDate: string;
  templates: ShiftTemplateView[];
  assignments: ShiftAssignmentView[];
}

export interface GenerateShiftScheduleResultView {
  branchId: string;
  fromDate: string;
  toDate: string;
  created: number;
  updated: number;
  skipped: number;
  assignments: ShiftAssignmentView[];
}

export interface CurrentActiveShiftsView {
  branchId: string;
  evaluatedAt: string;
  timezone: string;
  localDate: string;
  localTime: string;
  activeShifts: ShiftAssignmentView[];
}

function addDaysToDateString(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function enumerateDateRange(fromDate: string, toDate: string): string[] {
  if (!DATE_ONLY_REGEX.test(fromDate) || !DATE_ONLY_REGEX.test(toDate)) {
    throw new ValidationDomainException(
      'Las fechas fromDate y toDate deben tener el formato YYYY-MM-DD.',
    );
  }
  if (fromDate > toDate) {
    throw new ValidationDomainException(
      'La fecha inicial (fromDate) no puede ser mayor a la fecha final (toDate).',
    );
  }

  const dates: string[] = [];
  let cursor = fromDate;
  while (cursor <= toDate) {
    dates.push(cursor);
    if (dates.length > MAX_RANGE_DAYS) {
      throw new ValidationDomainException(
        `El rango máximo permitido es de ${MAX_RANGE_DAYS} días.`,
      );
    }
    cursor = addDaysToDateString(cursor, 1);
  }
  return dates;
}

function parseTimeToMinutes(hhmm: string): number {
  if (!TIME_HHMM_REGEX.test(hhmm)) {
    throw new ValidationDomainException(
      `Horario inválido "${hhmm}". Usa formato 24h HH:mm (ej. 06:00, 21:00).`,
    );
  }
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toShiftTemplateView(t: ShiftTemplate): ShiftTemplateView {
  return {
    id: t.id,
    branchId: t.branchId,
    code: t.code,
    name: t.name,
    startTime: t.startTime,
    endTime: t.endTime,
    crossesMidnight: t.crossesMidnight,
    assignmentMode: t.assignmentMode,
    color: t.color,
    sortOrder: t.sortOrder,
    isActive: t.isActive,
  };
}

function toShiftAssignmentView(a: ShiftAssignment): ShiftAssignmentView {
  const endDate = a.crossesMidnight
    ? addDaysToDateString(a.shiftDate, 1)
    : a.shiftDate;

  const groupRangeLabel = formatMobileRangeLabel(
    a.groupRangeStart,
    a.groupRangeEnd,
  );
  const mobileRangeLabel = formatMobileRangeLabel(a.rangeStart, a.rangeEnd);

  let displayLabel = a.templateName;
  if (a.mobileGroupId && a.groupName) {
    displayLabel = groupRangeLabel
      ? `${a.templateName}: ${a.groupName} (${groupRangeLabel})`
      : `${a.templateName}: ${a.groupName}`;
  } else if (mobileRangeLabel) {
    displayLabel = `${a.templateName}: Rango ${mobileRangeLabel}`;
  }

  return {
    id: a.id,
    branchId: a.branchId,
    shiftDate: a.shiftDate,
    endDate,
    startTime: a.startTime,
    endTime: a.endTime,
    crossesMidnight: a.crossesMidnight,
    color: a.color,
    template: {
      id: a.shiftTemplateId,
      code: a.templateCode,
      name: a.templateName,
      assignmentMode: a.assignmentMode,
      sortOrder: a.sortOrder,
    },
    mobileGroup:
      a.mobileGroupId && a.groupCode && a.groupName
        ? {
            id: a.mobileGroupId,
            code: a.groupCode,
            name: a.groupName,
            rangeStart: a.groupRangeStart,
            rangeEnd: a.groupRangeEnd,
            rangeLabel: groupRangeLabel,
          }
        : null,
    rangeStart: a.rangeStart,
    rangeEnd: a.rangeEnd,
    rangeLabel: mobileRangeLabel,
    displayLabel,
    notes: a.notes,
  };
}

function resolveAdminBranchId(actor: User, requestedBranchId?: string): string {
  if (actor.role === UserRole.ADMIN) {
    if (!requestedBranchId) {
      throw new ValidationDomainException(
        'El administrador general debe especificar branchId.',
      );
    }
    return requestedBranchId;
  }
  if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
    if (requestedBranchId && requestedBranchId !== actor.branchId) {
      throw new ForbiddenBranchScopeException(
        'No tienes permisos sobre los turnos de otra sucursal.',
      );
    }
    return actor.branchId;
  }
  throw new ForbiddenBranchScopeException();
}

export class ListShiftTemplatesUseCase {
  constructor(
    private readonly shiftRepo: ShiftRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    branchId?: string,
  ): Promise<ShiftTemplateView[]> {
    const targetBranchId = resolveAdminBranchId(actor, branchId);
    const branch = await this.branchRepo.findById(targetBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', targetBranchId);
    }

    const templates =
      await this.shiftRepo.ensureDefaultTemplates(targetBranchId);
    return templates.map(toShiftTemplateView);
  }
}

export class CreateShiftTemplateUseCase {
  constructor(
    private readonly shiftRepo: ShiftRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    input: {
      branchId?: string;
      code: string;
      name: string;
      startTime: string;
      endTime: string;
      crossesMidnight?: boolean;
      assignmentMode: ShiftAssignmentMode;
      color?: string;
      sortOrder?: number;
    },
  ): Promise<ShiftTemplateView> {
    const targetBranchId = resolveAdminBranchId(actor, input.branchId);
    const branch = await this.branchRepo.findById(targetBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', targetBranchId);
    }

    const code = input.code.trim().toUpperCase();
    const existing = await this.shiftRepo.findTemplateByBranchAndCode(
      targetBranchId,
      code,
    );
    if (existing) {
      throw new ConflictDomainException(
        `Ya existe una plantilla de turno con código "${code}" en esta sucursal.`,
      );
    }

    const startMin = parseTimeToMinutes(input.startTime);
    const endMin = parseTimeToMinutes(input.endTime);
    const crossesMidnight = input.crossesMidnight ?? endMin <= startMin;
    if (!crossesMidnight && endMin <= startMin) {
      throw new ValidationDomainException(
        'La hora de fin debe ser posterior a la hora de inicio (o marcar crossesMidnight: true si cruza medianoche).',
      );
    }

    const created = await this.shiftRepo.createTemplate({
      branchId: targetBranchId,
      code,
      name: input.name.trim(),
      startTime: input.startTime,
      endTime: input.endTime,
      crossesMidnight,
      assignmentMode: input.assignmentMode,
      color: (input.color ?? '#3B82F6').trim().toUpperCase(),
      sortOrder: input.sortOrder ?? 10,
    });
    return toShiftTemplateView(created);
  }
}

export class UpdateShiftTemplateUseCase {
  constructor(private readonly shiftRepo: ShiftRepositoryPort) {}

  async execute(
    actor: User,
    templateId: string,
    input: {
      name?: string;
      startTime?: string;
      endTime?: string;
      crossesMidnight?: boolean;
      assignmentMode?: ShiftAssignmentMode;
      color?: string;
      sortOrder?: number;
      isActive?: boolean;
    },
  ): Promise<ShiftTemplateView> {
    const existing = await this.shiftRepo.findTemplateById(templateId);
    if (!existing) {
      throw new EntityNotFoundException('Plantilla de turno', templateId);
    }
    resolveAdminBranchId(actor, existing.branchId);

    const nextStart = input.startTime ?? existing.startTime;
    const nextEnd = input.endTime ?? existing.endTime;
    const startMin = parseTimeToMinutes(nextStart);
    const endMin = parseTimeToMinutes(nextEnd);
    const nextCrosses = input.crossesMidnight ?? existing.crossesMidnight;
    if (!nextCrosses && endMin <= startMin) {
      throw new ValidationDomainException(
        'La hora de fin debe ser posterior a la hora de inicio (o marcar crossesMidnight: true si cruza medianoche).',
      );
    }

    const updated = await this.shiftRepo.updateTemplate(templateId, {
      name: input.name?.trim(),
      startTime: input.startTime,
      endTime: input.endTime,
      crossesMidnight: input.crossesMidnight,
      assignmentMode: input.assignmentMode,
      color: input.color?.trim().toUpperCase(),
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    });

    if (!updated) {
      throw new EntityNotFoundException('Plantilla de turno', templateId);
    }
    return toShiftTemplateView(updated);
  }
}

export class GetShiftCalendarUseCase {
  constructor(
    private readonly shiftRepo: ShiftRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    query: { branchId?: string; fromDate: string; toDate: string },
  ): Promise<ShiftCalendarView> {
    const targetBranchId = resolveAdminBranchId(actor, query.branchId);
    const branch = await this.branchRepo.findById(targetBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', targetBranchId);
    }

    enumerateDateRange(query.fromDate, query.toDate);

    const [templates, assignments] = await Promise.all([
      this.shiftRepo.ensureDefaultTemplates(targetBranchId),
      this.shiftRepo.findAssignmentsByDateRange(
        targetBranchId,
        query.fromDate,
        query.toDate,
      ),
    ]);

    return {
      branchId: targetBranchId,
      fromDate: query.fromDate,
      toDate: query.toDate,
      templates: templates.map(toShiftTemplateView),
      assignments: assignments.map(toShiftAssignmentView),
    };
  }
}

export interface GenerateShiftScheduleCommand {
  branchId?: string;
  fromDate: string;
  toDate: string;
  overwrite?: boolean;
  dayGroups?: {
    groupIds?: string[];
    startingGroupIndex?: number;
    alternateDayAfternoonOnCycle?: boolean;
  };
  nightRange?: {
    minMobileNumber: number;
    maxMobileNumber: number;
    blockSize: number;
    startNumber?: number;
  };
}

export class GenerateShiftScheduleUseCase {
  constructor(
    private readonly shiftRepo: ShiftRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    actor: User,
    command: GenerateShiftScheduleCommand,
  ): Promise<GenerateShiftScheduleResultView> {
    const targetBranchId = resolveAdminBranchId(actor, command.branchId);
    const branch = await this.branchRepo.findById(targetBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', targetBranchId);
    }

    const dates = enumerateDateRange(command.fromDate, command.toDate);
    const templates = (
      await this.shiftRepo.ensureDefaultTemplates(targetBranchId)
    ).filter((t) => t.isActive);

    const groupTemplates = templates.filter(
      (t) => t.assignmentMode === ShiftAssignmentMode.GROUP,
    );
    const rangeTemplates = templates.filter(
      (t) => t.assignmentMode === ShiftAssignmentMode.MOBILE_RANGE,
    );

    const itemsToUpsert: UpsertShiftAssignmentInput[] = [];

    // 1. Generar turnos por grupo (ej. Mañana / Tarde)
    if (groupTemplates.length > 0) {
      const allActiveGroups = await this.mobileUnitRepo.findAllGroups();
      let orderedGroups = [...allActiveGroups].sort((a, b) => {
        if (a.rangeStart !== null && b.rangeStart !== null) {
          return a.rangeStart - b.rangeStart;
        }
        if (a.rangeStart !== null) return -1;
        if (b.rangeStart !== null) return 1;
        return a.code.localeCompare(b.code);
      });

      if (command.dayGroups?.groupIds && command.dayGroups.groupIds.length > 0) {
        const byId = new Map(allActiveGroups.map((g) => [g.id, g]));
        orderedGroups = command.dayGroups.groupIds.map((id) => {
          const found = byId.get(id);
          if (!found) {
            throw new EntityNotFoundException('Grupo de móvil', id);
          }
          return found;
        });
      }

      if (orderedGroups.length === 0) {
        throw new ValidationDomainException(
          'No existen grupos de móviles activos para generar turnos.',
        );
      }

      const numGroups = orderedGroups.length;
      const slotsPerDay = groupTemplates.length;
      const startOffset =
        ((command.dayGroups?.startingGroupIndex ?? 0) % numGroups + numGroups) %
        numGroups;
      const alternateCycles =
        command.dayGroups?.alternateDayAfternoonOnCycle ?? true;

      let totalAssigned = 0;
      for (const dateStr of dates) {
        const daySlice: string[] = [];
        for (let s = 0; s < slotsPerDay; s += 1) {
          const idx = (startOffset + totalAssigned) % numGroups;
          daySlice.push(orderedGroups[idx].id);
          totalAssigned += 1;
        }

        const cycleNumber = Math.floor(
          (totalAssigned - slotsPerDay) / numGroups,
        );
        const orderedForDay =
          alternateCycles && slotsPerDay === 2 && cycleNumber % 2 === 1
            ? [daySlice[1], daySlice[0]]
            : daySlice;

        for (let s = 0; s < slotsPerDay; s += 1) {
          itemsToUpsert.push({
            branchId: targetBranchId,
            shiftTemplateId: groupTemplates[s].id,
            shiftDate: dateStr,
            mobileGroupId: orderedForDay[s],
            rangeStart: null,
            rangeEnd: null,
            notes: null,
            createdByUserId: actor.id,
          });
        }
      }
    }

    // 2. Generar turnos por rango numérico (ej. Noche: bloques de 10 móviles)
    if (rangeTemplates.length > 0 && command.nightRange) {
      const { minMobileNumber, maxMobileNumber, blockSize, startNumber } =
        command.nightRange;
      if (
        minMobileNumber < 0 ||
        maxMobileNumber < minMobileNumber ||
        blockSize < 1
      ) {
        throw new ValidationDomainException(
          'Configuración de nightRange inválida: minMobileNumber >= 0, maxMobileNumber >= minMobileNumber y blockSize >= 1.',
        );
      }

      let cursorNum = startNumber ?? minMobileNumber;
      if (cursorNum < minMobileNumber || cursorNum > maxMobileNumber) {
        throw new ValidationDomainException(
          'startNumber debe estar dentro de [minMobileNumber, maxMobileNumber].',
        );
      }

      for (const dateStr of dates) {
        for (const tpl of rangeTemplates) {
          const rangeStart = cursorNum;
          const rangeEnd = Math.min(cursorNum + blockSize - 1, maxMobileNumber);

          itemsToUpsert.push({
            branchId: targetBranchId,
            shiftTemplateId: tpl.id,
            shiftDate: dateStr,
            mobileGroupId: null,
            rangeStart,
            rangeEnd,
            notes: null,
            createdByUserId: actor.id,
          });

          cursorNum = rangeEnd + 1;
          if (cursorNum > maxMobileNumber) {
            cursorNum = minMobileNumber;
          }
        }
      }
    }

    const summary = await this.shiftRepo.bulkUpsertAssignments(
      itemsToUpsert,
      command.overwrite ?? false,
    );

    const assignments = await this.shiftRepo.findAssignmentsByDateRange(
      targetBranchId,
      command.fromDate,
      command.toDate,
    );

    return {
      branchId: targetBranchId,
      fromDate: command.fromDate,
      toDate: command.toDate,
      created: summary.created,
      updated: summary.updated,
      skipped: summary.skipped,
      assignments: assignments.map(toShiftAssignmentView),
    };
  }
}

export class CreateShiftAssignmentUseCase {
  constructor(
    private readonly shiftRepo: ShiftRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    actor: User,
    input: {
      shiftTemplateId: string;
      shiftDate: string;
      mobileGroupId?: string | null;
      rangeStart?: number | null;
      rangeEnd?: number | null;
      notes?: string | null;
      overwrite?: boolean;
    },
  ): Promise<ShiftAssignmentView> {
    if (!DATE_ONLY_REGEX.test(input.shiftDate)) {
      throw new ValidationDomainException(
        'shiftDate debe tener el formato YYYY-MM-DD.',
      );
    }

    const template = await this.shiftRepo.findTemplateById(
      input.shiftTemplateId,
    );
    if (!template || !template.isActive) {
      throw new EntityNotFoundException(
        'Plantilla de turno',
        input.shiftTemplateId,
      );
    }
    resolveAdminBranchId(actor, template.branchId);

    if (!input.overwrite) {
      const existingSlot = await this.shiftRepo.findAssignmentBySlot(
        template.branchId,
        template.id,
        input.shiftDate,
      );
      if (existingSlot) {
        throw new ConflictDomainException(
          `Ya existe una asignación para el turno "${template.name}" en la fecha ${input.shiftDate}.`,
        );
      }
    }

    let mobileGroupId: string | null = null;
    let rangeStart: number | null = null;
    let rangeEnd: number | null = null;

    if (template.assignmentMode === ShiftAssignmentMode.GROUP) {
      if (!input.mobileGroupId) {
        throw new ValidationDomainException(
          `El turno "${template.name}" es por grupo; debes indicar mobileGroupId.`,
        );
      }
      const group = await this.mobileUnitRepo.findGroupById(
        input.mobileGroupId,
      );
      if (!group || !group.isActive) {
        throw new EntityNotFoundException(
          'Grupo de móvil',
          input.mobileGroupId,
        );
      }
      mobileGroupId = group.id;
    } else {
      if (
        input.rangeStart === undefined ||
        input.rangeStart === null ||
        input.rangeEnd === undefined ||
        input.rangeEnd === null ||
        input.rangeStart < 0 ||
        input.rangeEnd < input.rangeStart
      ) {
        throw new ValidationDomainException(
          `El turno "${template.name}" es por rango de móviles; debes indicar rangeStart (>= 0) y rangeEnd (>= rangeStart).`,
        );
      }
      rangeStart = input.rangeStart;
      rangeEnd = input.rangeEnd;
    }

    const saved = await this.shiftRepo.upsertAssignment({
      branchId: template.branchId,
      shiftTemplateId: template.id,
      shiftDate: input.shiftDate,
      mobileGroupId,
      rangeStart,
      rangeEnd,
      notes: input.notes?.trim() || null,
      createdByUserId: actor.id,
    });
    return toShiftAssignmentView(saved);
  }
}

export class UpdateShiftAssignmentUseCase {
  constructor(
    private readonly shiftRepo: ShiftRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    actor: User,
    assignmentId: string,
    input: {
      shiftDate?: string;
      mobileGroupId?: string | null;
      rangeStart?: number | null;
      rangeEnd?: number | null;
      notes?: string | null;
    },
  ): Promise<ShiftAssignmentView> {
    const existing = await this.shiftRepo.findAssignmentById(assignmentId);
    if (!existing) {
      throw new EntityNotFoundException('Asignación de turno', assignmentId);
    }
    resolveAdminBranchId(actor, existing.branchId);

    if (input.shiftDate !== undefined) {
      if (!DATE_ONLY_REGEX.test(input.shiftDate)) {
        throw new ValidationDomainException(
          'shiftDate debe tener el formato YYYY-MM-DD.',
        );
      }
      if (input.shiftDate !== existing.shiftDate) {
        const collision = await this.shiftRepo.findAssignmentBySlot(
          existing.branchId,
          existing.shiftTemplateId,
          input.shiftDate,
        );
        if (collision && collision.id !== existing.id) {
          throw new ConflictDomainException(
            `Ya existe una asignación para "${existing.templateName}" en la fecha ${input.shiftDate}.`,
          );
        }
      }
    }

    let nextMobileGroupId = existing.mobileGroupId;
    let nextRangeStart = existing.rangeStart;
    let nextRangeEnd = existing.rangeEnd;

    if (existing.assignmentMode === ShiftAssignmentMode.GROUP) {
      if (input.mobileGroupId !== undefined) {
        if (!input.mobileGroupId) {
          throw new ValidationDomainException(
            `El turno "${existing.templateName}" requiere un mobileGroupId válido.`,
          );
        }
        const group = await this.mobileUnitRepo.findGroupById(
          input.mobileGroupId,
        );
        if (!group || !group.isActive) {
          throw new EntityNotFoundException(
            'Grupo de móvil',
            input.mobileGroupId,
          );
        }
        nextMobileGroupId = group.id;
      }
      nextRangeStart = null;
      nextRangeEnd = null;
    } else {
      nextMobileGroupId = null;
      if (input.rangeStart !== undefined) {
        nextRangeStart = input.rangeStart;
      }
      if (input.rangeEnd !== undefined) {
        nextRangeEnd = input.rangeEnd;
      }
      if (
        nextRangeStart === null ||
        nextRangeEnd === null ||
        nextRangeStart < 0 ||
        nextRangeEnd < nextRangeStart
      ) {
        throw new ValidationDomainException(
          'Rango inválido: rangeStart debe ser >= 0 y rangeEnd >= rangeStart.',
        );
      }
    }

    const updated = await this.shiftRepo.updateAssignment(assignmentId, {
      shiftDate: input.shiftDate,
      mobileGroupId: nextMobileGroupId,
      rangeStart: nextRangeStart,
      rangeEnd: nextRangeEnd,
      notes: input.notes !== undefined ? input.notes?.trim() || null : undefined,
    });

    if (!updated) {
      throw new EntityNotFoundException('Asignación de turno', assignmentId);
    }
    return toShiftAssignmentView(updated);
  }
}

export class DeleteShiftAssignmentUseCase {
  constructor(private readonly shiftRepo: ShiftRepositoryPort) {}

  async execute(
    actor: User,
    assignmentId: string,
  ): Promise<{ deleted: true; id: string }> {
    const existing = await this.shiftRepo.findAssignmentById(assignmentId);
    if (!existing) {
      throw new EntityNotFoundException('Asignación de turno', assignmentId);
    }
    resolveAdminBranchId(actor, existing.branchId);

    await this.shiftRepo.deleteAssignment(assignmentId);
    return { deleted: true, id: assignmentId };
  }
}

export class GetCurrentActiveShiftsUseCase {
  constructor(
    private readonly shiftRepo: ShiftRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    query: { branchId?: string; at?: string },
  ): Promise<CurrentActiveShiftsView> {
    let targetBranchId: string;
    if (actor.role === UserRole.ADMIN) {
      if (!query.branchId) {
        throw new ValidationDomainException(
          'El administrador general debe especificar branchId.',
        );
      }
      targetBranchId = query.branchId;
    } else if (
      (actor.role === UserRole.BRANCH_ADMIN ||
        actor.role === UserRole.DRIVER) &&
      actor.branchId
    ) {
      if (query.branchId && query.branchId !== actor.branchId) {
        throw new ForbiddenBranchScopeException(
          'No tienes permisos sobre los turnos de otra sucursal.',
        );
      }
      targetBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const branch = await this.branchRepo.findById(targetBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', targetBranchId);
    }

    const evaluatedDate = query.at ? new Date(query.at) : new Date();
    if (Number.isNaN(evaluatedDate.getTime())) {
      throw new ValidationDomainException(
        'El parámetro "at" debe ser una fecha/hora ISO-8601 válida.',
      );
    }

    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: BOLIVIA_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(evaluatedDate);

    const getPart = (type: string) =>
      parts.find((p) => p.type === type)?.value ?? '00';
    const localDate = `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
    const rawHour = getPart('hour') === '24' ? '00' : getPart('hour');
    const localTime = `${rawHour}:${getPart('minute')}`;
    const currentMin = parseTimeToMinutes(localTime);

    const yesterday = addDaysToDateString(localDate, -1);
    const candidates = await this.shiftRepo.findAssignmentsByDateRange(
      targetBranchId,
      yesterday,
      localDate,
    );

    const activeShifts = candidates.filter((a) => {
      const startMin = parseTimeToMinutes(a.startTime);
      const endMin = parseTimeToMinutes(a.endTime);

      if (a.shiftDate === localDate) {
        if (!a.crossesMidnight) {
          return currentMin >= startMin && currentMin < endMin;
        }
        return currentMin >= startMin;
      }

      if (a.shiftDate === yesterday && a.crossesMidnight) {
        return currentMin < endMin;
      }

      return false;
    });

    return {
      branchId: targetBranchId,
      evaluatedAt: evaluatedDate.toISOString(),
      timezone: BOLIVIA_TIMEZONE,
      localDate,
      localTime,
      activeShifts: activeShifts.map(toShiftAssignmentView),
    };
  }
}
