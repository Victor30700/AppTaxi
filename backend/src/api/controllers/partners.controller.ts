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
import {
  GetPartnerDetailUseCase,
  ListPartnersUseCase,
  RegisterPartnerUseCase,
  UpdatePartnerUseCase,
} from '../../application/use-cases/partners/partner.use-cases';
import { User } from '../../domain/entities/user.entity';
import { UserRole } from '../../domain/enums/user-role.enum';
import { CurrentUser, Roles } from '../decorators/auth.decorators';
import {
  ListPartnersQueryDto,
  RegisterPartnerDto,
  UpdatePartnerDto,
} from '../dto/partner.dto';

@ApiTags('Partners')
@ApiBearerAuth()
@Controller('partners')
export class PartnersController {
  constructor(
    @Inject(RegisterPartnerUseCase)
    private readonly registerPartnerUseCase: RegisterPartnerUseCase,
    @Inject(ListPartnersUseCase)
    private readonly listPartnersUseCase: ListPartnersUseCase,
    @Inject(GetPartnerDetailUseCase)
    private readonly getPartnerDetailUseCase: GetPartnerDetailUseCase,
    @Inject(UpdatePartnerUseCase)
    private readonly updatePartnerUseCase: UpdatePartnerUseCase,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary: 'Registra un socio o inquilino propietario en la sucursal',
  })
  @ApiCreatedResponse({ description: 'Socio registrado correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos, fecha o celular inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  @ApiNotFoundResponse({ description: 'Sucursal no encontrada.' })
  @ApiConflictResponse({ description: 'Celular ya registrado para otro socio en esta sucursal.' })
  register(@CurrentUser() actor: User, @Body() dto: RegisterPartnerDto) {
    return this.registerPartnerUseCase.execute(actor, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({
    summary:
      'Lista y busca socios/inquilinos con paginación por cursor (soporta search por nombre/apellido/celular)',
  })
  @ApiOkResponse({
    description:
      'Respuesta paginada por cursor ({ data: PartnerView[], pagination: { limit, nextCursor, hasMore } }).',
  })
  @ApiBadRequestResponse({ description: 'Filtros o cursor de paginación inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Requiere rol ADMIN o BRANCH_ADMIN.' })
  list(@CurrentUser() actor: User, @Query() query: ListPartnersQueryDto) {
    return this.listPartnersUseCase.execute(actor, query);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Obtiene detalle de un socio propietario' })
  @ApiOkResponse({ description: 'Detalle del socio.' })
  @ApiBadRequestResponse({ description: 'UUID inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  @ApiNotFoundResponse({ description: 'Socio no encontrado.' })
  detail(@CurrentUser() actor: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.getPartnerDetailUseCase.execute(actor, id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.BRANCH_ADMIN)
  @ApiOperation({ summary: 'Actualiza datos de un socio propietario' })
  @ApiOkResponse({ description: 'Socio actualizado correctamente.' })
  @ApiBadRequestResponse({ description: 'Datos o UUID inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token faltante o inválido.' })
  @ApiForbiddenResponse({ description: 'Sin permisos sobre la sucursal.' })
  @ApiNotFoundResponse({ description: 'Socio no encontrado.' })
  @ApiConflictResponse({ description: 'Celular ya registrado para otro socio en esta sucursal.' })
  update(
    @CurrentUser() actor: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePartnerDto,
  ) {
    return this.updatePartnerUseCase.execute(actor, id, dto);
  }
}
