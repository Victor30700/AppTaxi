import {
  Body,
  Controller,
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
import { GetDriverDetailUseCase } from '../../application/use-cases/drivers/get-driver-detail.use-case';
import { ListDriversUseCase } from '../../application/use-cases/drivers/list-drivers.use-case';
import { RegisterDriverUseCase } from '../../application/use-cases/drivers/register-driver.use-case';
import { UpdateDriverUseCase } from '../../application/use-cases/drivers/update-driver.use-case';
import { VerifyDriverUseCase } from '../../application/use-cases/drivers/verify-driver.use-case';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  ListDriversQueryDto,
  RegisterDriverDto,
  UpdateDriverDto,
  VerifyDriverDto,
} from '../dto/driver.dto';

@ApiTags('Drivers')
@ApiBearerAuth()
@Controller('drivers')
export class DriversController {
  constructor(
    @Inject(RegisterDriverUseCase)
    private readonly registerDriverUseCase: RegisterDriverUseCase,
    @Inject(ListDriversUseCase)
    private readonly listDriversUseCase: ListDriversUseCase,
    @Inject(GetDriverDetailUseCase)
    private readonly getDriverDetailUseCase: GetDriverDetailUseCase,
    @Inject(UpdateDriverUseCase)
    private readonly updateDriverUseCase: UpdateDriverUseCase,
    @Inject(VerifyDriverUseCase)
    private readonly verifyDriverUseCase: VerifyDriverUseCase,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Registra cuenta y perfil de conductor, genera contraseña temporal y la envía por correo (mustChangePassword=true)',
  })
  @ApiCreatedResponse({
    description:
      'Conductor registrado con perfil inicial en PENDING y credenciales temporales enviadas al correo.',
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos, menor de 18 años o formato de CI/celular incorrecto.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin rol permitido o fuera de alcance de sucursal.' })
  @ApiNotFoundResponse({ description: 'Sucursal no encontrada.' })
  @ApiConflictResponse({ description: 'Celular, correo o CI ya registrado.' })
  register(@CurrentUser() actor: User, @Body() dto: RegisterDriverDto) {
    return this.registerDriverUseCase.execute(actor, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista y busca conductores con paginación por cursor (DTO liviano, sin Signed URLs de CI)',
  })
  @ApiOkResponse({
    description:
      'Respuesta paginada por cursor ({ data: DriverListItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({ description: 'Filtros o cursor de paginación inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  list(@CurrentUser() actor: User, @Query() query: ListDriversQueryDto) {
    return this.listDriversUseCase.execute(actor, query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN, UserRole.DRIVER)
  @ApiOperation({
    summary:
      'Obtiene ficha completa del conductor ({ user, profile } sin campos repetidos) con Signed URLs de CI y estado de cuota diaria (dailyQuotaPaidUntil)',
  })
  @ApiOkResponse({ description: 'Ficha administrativa/personal completa del conductor.' })
  @ApiBadRequestResponse({ description: 'El parámetro id no es un UUID válido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre este conductor o sucursal.' })
  @ApiNotFoundResponse({ description: 'Conductor no encontrado.' })
  detail(@CurrentUser() actor: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.getDriverDetailUseCase.execute(actor, id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Actualiza datos administrativos del conductor (nombre, correo, celular, CI, dirección, afiliación y sucursal para ADMIN)',
  })
  @ApiOkResponse({ description: 'Ficha completa del conductor actualizada.' })
  @ApiBadRequestResponse({ description: 'UUID o campos inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre este conductor o sucursal.' })
  @ApiNotFoundResponse({ description: 'Conductor o sucursal no encontrado.' })
  @ApiConflictResponse({ description: 'Correo, celular o CI ya registrado en otra cuenta.' })
  update(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDriverDto,
  ) {
    return this.updateDriverUseCase.execute(actor, id, dto);
  }

  @Patch(':id/verify')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Aprueba o rechaza la verificación documental del conductor',
  })
  @ApiOkResponse({ description: 'Estado de verificación documental actualizado.' })
  @ApiBadRequestResponse({ description: 'UUID o estado de verificación inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre este conductor o sucursal.' })
  @ApiNotFoundResponse({ description: 'Conductor no encontrado.' })
  verify(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VerifyDriverDto,
  ) {
    return this.verifyDriverUseCase.execute(actor, id, dto.status, dto.notes);
  }
}
