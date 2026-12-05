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
import { ChangeUserStatusUseCase } from '../../application/use-cases/users/change-user-status.use-case';
import { CreateBranchAdminUseCase } from '../../application/use-cases/users/create-branch-admin.use-case';
import { ListBranchAdminsUseCase } from '../../application/use-cases/users/list-branch-admins.use-case';
import { UpdateOwnProfileUseCase } from '../../application/use-cases/users/update-own-profile.use-case';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  ChangeUserStatusDto,
  CreateBranchAdminDto,
  ListBranchAdminsQueryDto,
  UpdateOwnProfileDto,
} from '../dto/user.dto';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(
    @Inject(CreateBranchAdminUseCase)
    private readonly createBranchAdminUseCase: CreateBranchAdminUseCase,
    @Inject(ListBranchAdminsUseCase)
    private readonly listBranchAdminsUseCase: ListBranchAdminsUseCase,
    @Inject(UpdateOwnProfileUseCase)
    private readonly updateOwnProfileUseCase: UpdateOwnProfileUseCase,
    @Inject(ChangeUserStatusUseCase)
    private readonly changeUserStatusUseCase: ChangeUserStatusUseCase,
  ) {}

  @Get('branch-admins')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Lista y busca administradores de sucursal (BRANCH_ADMIN) con paginación por cursor (solo ADMIN)',
  })
  @ApiOkResponse({
    description:
      'Listado paginado por cursor ({ data: BranchAdminListItemView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({ description: 'Filtros o cursor de paginación inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN.' })
  listBranchAdmins(
    @CurrentUser() actor: User,
    @Query() query: ListBranchAdminsQueryDto,
  ) {
    return this.listBranchAdminsUseCase.execute(actor, query);
  }

  @Post('branch-admins')
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary:
      'Crea una cuenta BRANCH_ADMIN asignada a una sucursal, genera contraseña temporal y la envía por correo (solo ADMIN)',
  })
  @ApiCreatedResponse({
    description:
      'Administrador regional creado (mustChangePassword=true) y credenciales temporales enviadas al correo.',
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos o formato incorrecto.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN.' })
  @ApiNotFoundResponse({ description: 'Sucursal no encontrada.' })
  @ApiConflictResponse({ description: 'Correo o celular ya registrado.' })
  createBranchAdmin(
    @CurrentUser() actor: User,
    @Body() dto: CreateBranchAdminDto,
  ) {
    return this.createBranchAdminUseCase.execute(actor, dto);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Actualiza nombres, apellidos o celular propios' })
  @ApiOkResponse({ description: 'Perfil actualizado (celular sincronizado con Supabase Auth).' })
  @ApiBadRequestResponse({ description: 'Datos o formato de celular inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiNotFoundResponse({ description: 'Usuario no encontrado.' })
  @ApiConflictResponse({ description: 'El nuevo celular ya pertenece a otra cuenta.' })
  updateMe(@CurrentUser() actor: User, @Body() dto: UpdateOwnProfileDto) {
    return this.updateOwnProfileUseCase.execute(actor.id, dto);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Activa, inactiva o suspende un usuario (BRANCH_ADMIN solo sobre conductores de su sucursal)',
  })
  @ApiOkResponse({ description: 'Estado del usuario actualizado y sincronizado en Auth.' })
  @ApiBadRequestResponse({ description: 'UUID o estado inválido, o intento de auto-modificación.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre el rol o sucursal del usuario objetivo.' })
  @ApiNotFoundResponse({ description: 'Usuario objetivo no encontrado.' })
  changeStatus(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeUserStatusDto,
  ) {
    return this.changeUserStatusUseCase.execute(actor, id, dto.status);
  }
}
