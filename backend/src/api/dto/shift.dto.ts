import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ShiftAssignmentMode } from '../../domain/enums/shift.enum';

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export class BranchScopeQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Sucursal (obligatorio para ADMIN; automático para BRANCH_ADMIN).',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;
}

export class CreateShiftTemplateDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ example: 'EXTRA', maxLength: 30 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code!: string;

  @ApiProperty({ example: 'Refuerzo', maxLength: 80 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @ApiProperty({ example: '18:00', description: 'Hora inicio 24h (HH:mm)' })
  @IsString()
  @Matches(TIME_REGEX, {
    message: 'startTime debe tener formato HH:mm (ej. 06:00, 21:00).',
  })
  startTime!: string;

  @ApiProperty({ example: '21:00', description: 'Hora fin 24h (HH:mm)' })
  @IsString()
  @Matches(TIME_REGEX, {
    message: 'endTime debe tener formato HH:mm (ej. 12:00, 06:00).',
  })
  endTime!: string;

  @ApiPropertyOptional({
    example: false,
    description: 'true si el turno termina al día siguiente (ej. 21:00 - 06:00).',
  })
  @IsOptional()
  @IsBoolean()
  crossesMidnight?: boolean;

  @ApiProperty({
    enum: ShiftAssignmentMode,
    example: ShiftAssignmentMode.GROUP,
  })
  @IsEnum(ShiftAssignmentMode)
  assignmentMode!: ShiftAssignmentMode;

  @ApiPropertyOptional({ example: '#3B82F6', default: '#3B82F6' })
  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR_REGEX, {
    message: 'El color debe ser un código hexadecimal válido (ej. #3B82F6).',
  })
  color?: string;

  @ApiPropertyOptional({ example: 4, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sortOrder?: number;
}

export class UpdateShiftTemplateDto {
  @ApiPropertyOptional({ example: 'Mañana', maxLength: 80 })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({ example: '06:00' })
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, {
    message: 'startTime debe tener formato HH:mm (ej. 06:00).',
  })
  startTime?: string;

  @ApiPropertyOptional({ example: '12:00' })
  @IsOptional()
  @IsString()
  @Matches(TIME_REGEX, {
    message: 'endTime debe tener formato HH:mm (ej. 12:00).',
  })
  endTime?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  crossesMidnight?: boolean;

  @ApiPropertyOptional({ enum: ShiftAssignmentMode })
  @IsOptional()
  @IsEnum(ShiftAssignmentMode)
  assignmentMode?: ShiftAssignmentMode;

  @ApiPropertyOptional({ example: '#3B82F6' })
  @IsOptional()
  @IsString()
  @Matches(HEX_COLOR_REGEX, {
    message: 'El color debe ser un código hexadecimal válido (ej. #3B82F6).',
  })
  color?: string;

  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sortOrder?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ShiftCalendarQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ example: '2026-12-01', description: 'Fecha inicial YYYY-MM-DD' })
  @IsString()
  @Matches(DATE_REGEX, {
    message: 'fromDate debe tener formato YYYY-MM-DD.',
  })
  fromDate!: string;

  @ApiProperty({ example: '2026-12-31', description: 'Fecha final YYYY-MM-DD' })
  @IsString()
  @Matches(DATE_REGEX, {
    message: 'toDate debe tener formato YYYY-MM-DD.',
  })
  toDate!: string;
}

export class GenerateDayGroupsConfigDto {
  @ApiPropertyOptional({
    type: [String],
    description:
      'Orden específico de UUIDs de mobile_groups a rotar. Si se omite, usa todos los grupos activos ordenados por rango/código.',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  groupIds?: string[];

  @ApiPropertyOptional({
    example: 0,
    default: 0,
    minimum: 0,
    description: 'Índice inicial en la lista de grupos.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  startingGroupIndex?: number;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description:
      'Cuando hay 2 turnos de grupo (Mañana/Tarde), invierte el orden en cada vuelta completa para repartir equitativamente.',
  })
  @IsOptional()
  @IsBoolean()
  alternateDayAfternoonOnCycle?: boolean;
}

export class GenerateNightRangeConfigDto {
  @ApiProperty({ example: 0, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  minMobileNumber!: number;

  @ApiProperty({ example: 210, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxMobileNumber!: number;

  @ApiProperty({
    example: 10,
    minimum: 1,
    description: 'Cantidad de móviles por turno nocturno (ej. 10 -> 129-138).',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  blockSize!: number;

  @ApiPropertyOptional({
    example: 129,
    minimum: 0,
    description: 'Número inicial del primer día (default: minMobileNumber).',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  startNumber?: number;
}

export class GenerateShiftScheduleDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiProperty({ example: '2026-12-01' })
  @IsString()
  @Matches(DATE_REGEX, { message: 'fromDate debe tener formato YYYY-MM-DD.' })
  fromDate!: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsString()
  @Matches(DATE_REGEX, { message: 'toDate debe tener formato YYYY-MM-DD.' })
  toDate!: string;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description:
      'true sobrescribe asignaciones existentes en el rango; false omite fechas ya asignadas.',
  })
  @IsOptional()
  @IsBoolean()
  overwrite?: boolean;

  @ApiPropertyOptional({ type: GenerateDayGroupsConfigDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => GenerateDayGroupsConfigDto)
  dayGroups?: GenerateDayGroupsConfigDto;

  @ApiPropertyOptional({ type: GenerateNightRangeConfigDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => GenerateNightRangeConfigDto)
  nightRange?: GenerateNightRangeConfigDto;
}

export class CreateShiftAssignmentDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  shiftTemplateId!: string;

  @ApiProperty({ example: '2026-12-08' })
  @IsString()
  @Matches(DATE_REGEX, { message: 'shiftDate debe tener formato YYYY-MM-DD.' })
  shiftDate!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'Requerido si el turno es de tipo GROUP.',
  })
  @IsOptional()
  @IsUUID()
  mobileGroupId?: string | null;

  @ApiPropertyOptional({
    example: 129,
    minimum: 0,
    nullable: true,
    description: 'Requerido si el turno es de tipo MOBILE_RANGE.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rangeStart?: number | null;

  @ApiPropertyOptional({
    example: 138,
    minimum: 0,
    nullable: true,
    description: 'Requerido si el turno es de tipo MOBILE_RANGE.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rangeEnd?: number | null;

  @ApiPropertyOptional({ example: 'Cambio por feriado', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string | null;

  @ApiPropertyOptional({
    example: false,
    default: false,
    description: 'true reemplaza si ya existe asignación en esa fecha y turno.',
  })
  @IsOptional()
  @IsBoolean()
  overwrite?: boolean;
}

export class UpdateShiftAssignmentDto {
  @ApiPropertyOptional({ example: '2026-12-09' })
  @IsOptional()
  @IsString()
  @Matches(DATE_REGEX, { message: 'shiftDate debe tener formato YYYY-MM-DD.' })
  shiftDate?: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  mobileGroupId?: string | null;

  @ApiPropertyOptional({ example: 139, minimum: 0, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rangeStart?: number | null;

  @ApiPropertyOptional({ example: 148, minimum: 0, nullable: true })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  rangeEnd?: number | null;

  @ApiPropertyOptional({ example: 'Ajuste manual', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  notes?: string | null;
}

export class CurrentActiveShiftsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Sucursal (obligatorio para ADMIN; automático para BRANCH_ADMIN y DRIVER).',
  })
  @IsOptional()
  @IsUUID()
  branchId?: string;

  @ApiPropertyOptional({
    example: '2026-12-02T02:30:00-04:00',
    description:
      'Fecha/hora ISO-8601 opcional para simular/consultar el turno activo en un momento dado (default: ahora en America/La_Paz).',
  })
  @IsOptional()
  @IsDateString()
  at?: string;
}
