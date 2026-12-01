import { Body, Controller, Get, Inject, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CreateBranchUseCase } from '../../application/use-cases/branches/create-branch.use-case';
import { ListBranchesUseCase } from '../../application/use-cases/branches/list-branches.use-case';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import { CreateBranchDto } from '../dto/branch.dto';

@ApiTags('Branches')
@ApiBearerAuth()
@Controller('branches')
export class BranchesController {
  constructor(
    @Inject(CreateBranchUseCase)
    private readonly createBranchUseCase: CreateBranchUseCase,
    @Inject(ListBranchesUseCase)
    private readonly listBranchesUseCase: ListBranchesUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'Lista sucursales (ADMIN/PASSENGER ven todas; BRANCH_ADMIN/DRIVER ven su sucursal)',
  })
  @ApiOkResponse({ description: 'Listado de sucursales visibles para el rol.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante, inválido o cuenta inactiva.' })
  list(@CurrentUser() user: User) {
    return this.listBranchesUseCase.execute(user);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Crea una nueva sucursal departamental (solo ADMIN)' })
  @ApiCreatedResponse({ description: 'Sucursal creada correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos inválidos o código de departamento incorrecto.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN.' })
  @ApiConflictResponse({ description: 'Ya existe una sucursal para ese departamento.' })
  create(@Body() dto: CreateBranchDto) {
    return this.createBranchUseCase.execute(dto);
  }
}
