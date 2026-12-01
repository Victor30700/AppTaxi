import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BOLIVIA_DEPARTMENTS } from '@taxiapp/shared';
import { DatabaseService } from '../infrastructure/database/database.service';
import { Public } from './decorators/auth.decorators';

@ApiTags('Health & Catalogs')
@Controller()
export class AppController {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {}

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Verifica estado del servidor y conexión a BD' })
  @ApiOkResponse({
    description: 'Estado del servicio y conectividad con PostgreSQL/PostGIS.',
  })
  async getHealth() {
    const dbStatus = await this.db.checkConnection();
    return {
      status: dbStatus.connected ? 'ok' : 'degraded',
      service: 'taxiapp-backend',
      database: dbStatus,
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Get('catalogs/bolivia-departments')
  @ApiOperation({
    summary: 'Retorna los 9 departamentos de Bolivia para Expedido de DNI/CI',
  })
  @ApiOkResponse({
    description: 'Lista de códigos y nombres de los 9 departamentos de Bolivia.',
  })
  getBoliviaDepartments() {
    return BOLIVIA_DEPARTMENTS;
  }
}
