import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  CreateShiftAssignmentUseCase,
  CreateShiftTemplateUseCase,
  DeleteShiftAssignmentUseCase,
  GenerateShiftScheduleUseCase,
  GetCurrentActiveShiftsUseCase,
  GetShiftCalendarUseCase,
  ListShiftTemplatesUseCase,
  UpdateShiftAssignmentUseCase,
  UpdateShiftTemplateUseCase,
} from '../../application/use-cases/shifts/shift.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  BranchScopeQueryDto,
  CreateShiftAssignmentDto,
  CreateShiftTemplateDto,
  CurrentActiveShiftsQueryDto,
  GenerateShiftScheduleDto,
  ShiftCalendarQueryDto,
  UpdateShiftAssignmentDto,
  UpdateShiftTemplateDto,
} from '../dto/shift.dto';

@ApiTags('Shifts')
@ApiBearerAuth()
@Controller('shifts')
export class ShiftsController {
  constructor(
    @Inject(ListShiftTemplatesUseCase)
    private readonly listTemplatesUseCase: ListShiftTemplatesUseCase,
    @Inject(CreateShiftTemplateUseCase)
    private readonly createTemplateUseCase: CreateShiftTemplateUseCase,
    @Inject(UpdateShiftTemplateUseCase)
    private readonly updateTemplateUseCase: UpdateShiftTemplateUseCase,
    @Inject(GetShiftCalendarUseCase)
    private readonly getCalendarUseCase: GetShiftCalendarUseCase,
    @Inject(GenerateShiftScheduleUseCase)
    private readonly generateScheduleUseCase: GenerateShiftScheduleUseCase,
    @Inject(CreateShiftAssignmentUseCase)
    private readonly createAssignmentUseCase: CreateShiftAssignmentUseCase,
    @Inject(UpdateShiftAssignmentUseCase)
    private readonly updateAssignmentUseCase: UpdateShiftAssignmentUseCase,
    @Inject(DeleteShiftAssignmentUseCase)
    private readonly deleteAssignmentUseCase: DeleteShiftAssignmentUseCase,
    @Inject(GetCurrentActiveShiftsUseCase)
    private readonly getCurrentActiveUseCase: GetCurrentActiveShiftsUseCase,
  ) {}

  @Get('templates')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista las plantillas de turnos de la sucursal (siembra DÍA, TARDE y NOCHE automáticamente si aún no existen)',
  })
  @ApiOkResponse({ description: 'Listado de plantillas de turno.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  listTemplates(
    @CurrentUser() actor: User,
    @Query() query: BranchScopeQueryDto,
  ) {
    return this.listTemplatesUseCase.execute(actor, query.branchId);
  }

  @Post('templates')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Crea una plantilla de turno personalizada en la sucursal' })
  @ApiCreatedResponse({ description: 'Plantilla creada correctamente.' })
  @ApiBadRequestResponse({ description: 'Horario o configuración inválida.' })
  @ApiConflictResponse({ description: 'Ya existe una plantilla con ese código.' })
  createTemplate(
    @CurrentUser() actor: User,
    @Body() dto: CreateShiftTemplateDto,
  ) {
    return this.createTemplateUseCase.execute(actor, dto);
  }

  @Patch('templates/:id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Edita horarios, color, orden, modo o estado de una plantilla de turno',
  })
  @ApiOkResponse({ description: 'Plantilla actualizada.' })
  @ApiNotFoundResponse({ description: 'Plantilla no encontrada.' })
  updateTemplate(
    @CurrentUser() actor: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateShiftTemplateDto,
  ) {
    return this.updateTemplateUseCase.execute(actor, id, dto);
  }

  @Get('calendar')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Obtiene el calendario de turnos (plantillas + asignaciones) para un rango de fechas (Mes / Semana / Agenda)',
  })
  @ApiOkResponse({
    description:
      'Plantillas y asignaciones con endDate, color y displayLabel listos para renderizar.',
  })
  @ApiBadRequestResponse({ description: 'Rango de fechas inválido (máx. 93 días).' })
  getCalendar(
    @CurrentUser() actor: User,
    @Query() query: ShiftCalendarQueryDto,
  ) {
    return this.getCalendarUseCase.execute(actor, query);
  }

  @Post('generate')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Genera automáticamente la rotación de turnos de un mes/rango (grupos para Día/Tarde y bloques numéricos para Noche)',
  })
  @ApiCreatedResponse({
    description:
      'Resumen de generación (created, updated, skipped) y asignaciones resultantes.',
  })
  @ApiBadRequestResponse({ description: 'Parámetros de generación inválidos.' })
  generateSchedule(
    @CurrentUser() actor: User,
    @Body() dto: GenerateShiftScheduleDto,
  ) {
    return this.generateScheduleUseCase.execute(actor, dto);
  }

  @Post('assignments')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Crea (o sobrescribe con overwrite=true) una asignación manual de turno',
  })
  @ApiCreatedResponse({ description: 'Asignación guardada.' })
  @ApiConflictResponse({
    description: 'Ya existe una asignación en esa fecha y turno (usa overwrite=true).',
  })
  createAssignment(
    @CurrentUser() actor: User,
    @Body() dto: CreateShiftAssignmentDto,
  ) {
    return this.createAssignmentUseCase.execute(actor, dto);
  }

  @Patch('assignments/:id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Edita una asignación puntual del calendario (grupo, rango numérico, fecha o notas)',
  })
  @ApiOkResponse({ description: 'Asignación actualizada.' })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada.' })
  @ApiConflictResponse({ description: 'Ya existe un turno en la fecha destino.' })
  updateAssignment(
    @CurrentUser() actor: User,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateShiftAssignmentDto,
  ) {
    return this.updateAssignmentUseCase.execute(actor, id, dto);
  }

  @Delete('assignments/:id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Elimina una asignación puntual del calendario' })
  @ApiOkResponse({ description: 'Asignación eliminada ({ deleted: true, id }).' })
  @ApiNotFoundResponse({ description: 'Asignación no encontrada.' })
  deleteAssignment(
    @CurrentUser() actor: User,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.deleteAssignmentUseCase.execute(actor, id);
  }

  @Get('current')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN, UserRole.DRIVER)
  @ApiOperation({
    summary:
      'Devuelve el turno o turnos activos en el momento actual (hora Bolivia America/La_Paz, soporta turnos que cruzan medianoche)',
  })
  @ApiOkResponse({ description: 'Turnos vigentes en el instante evaluado.' })
  getCurrentActive(
    @CurrentUser() actor: User,
    @Query() query: CurrentActiveShiftsQueryDto,
  ) {
    return this.getCurrentActiveUseCase.execute(actor, query);
  }
}
