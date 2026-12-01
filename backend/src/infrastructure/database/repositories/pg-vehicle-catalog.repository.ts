import { Inject, Injectable } from '@nestjs/common';
import { VehicleBrand } from '../../../domain/entities/vehicle-brand.entity';
import { VehicleModel } from '../../../domain/entities/vehicle-model.entity';
import { VehicleCatalogRepositoryPort } from '../../../domain/ports/vehicle-catalog-repository.port';
import { DatabaseService } from '../database.service';

interface VehicleBrandRow {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
}

interface VehicleModelRow {
  id: string;
  brand_id: string;
  brand_name?: string;
  name: string;
  created_at: Date;
  updated_at: Date;
}

function mapBrandRow(row: VehicleBrandRow): VehicleBrand {
  return new VehicleBrand({
    id: row.id,
    name: row.name,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

function mapModelRow(row: VehicleModelRow): VehicleModel {
  return new VehicleModel({
    id: row.id,
    brandId: row.brand_id,
    brandName: row.brand_name,
    name: row.name,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

@Injectable()
export class PgVehicleCatalogRepository extends VehicleCatalogRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  async findAllBrands(): Promise<VehicleBrand[]> {
    const res = await this.db.query<VehicleBrandRow>(
      `SELECT * FROM ${this.db.table('vehicle_brands')} ORDER BY LOWER(name) ASC`,
    );
    return res.rows.map(mapBrandRow);
  }

  async findBrandById(id: string): Promise<VehicleBrand | null> {
    const res = await this.db.query<VehicleBrandRow>(
      `SELECT * FROM ${this.db.table('vehicle_brands')} WHERE id = $1 LIMIT 1`,
      [id],
    );
    return res.rows[0] ? mapBrandRow(res.rows[0]) : null;
  }

  async findBrandByName(name: string): Promise<VehicleBrand | null> {
    const res = await this.db.query<VehicleBrandRow>(
      `SELECT * FROM ${this.db.table('vehicle_brands')} WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) LIMIT 1`,
      [name],
    );
    return res.rows[0] ? mapBrandRow(res.rows[0]) : null;
  }

  async createBrand(name: string): Promise<VehicleBrand> {
    const res = await this.db.query<VehicleBrandRow>(
      `
      INSERT INTO ${this.db.table('vehicle_brands')} (name)
      VALUES ($1)
      RETURNING *
      `,
      [name],
    );
    return mapBrandRow(res.rows[0]);
  }

  async findModels(brandId?: string): Promise<VehicleModel[]> {
    const params: unknown[] = [];
    const whereClause = brandId ? 'WHERE m.brand_id = $1' : '';
    if (brandId) {
      params.push(brandId);
    }

    const res = await this.db.query<VehicleModelRow>(
      `
      SELECT m.*, b.name AS brand_name
      FROM ${this.db.table('vehicle_models')} m
      INNER JOIN ${this.db.table('vehicle_brands')} b ON b.id = m.brand_id
      ${whereClause}
      ORDER BY LOWER(b.name) ASC, LOWER(m.name) ASC
      `,
      params,
    );
    return res.rows.map(mapModelRow);
  }

  async findModelById(id: string): Promise<VehicleModel | null> {
    const res = await this.db.query<VehicleModelRow>(
      `
      SELECT m.*, b.name AS brand_name
      FROM ${this.db.table('vehicle_models')} m
      INNER JOIN ${this.db.table('vehicle_brands')} b ON b.id = m.brand_id
      WHERE m.id = $1
      LIMIT 1
      `,
      [id],
    );
    return res.rows[0] ? mapModelRow(res.rows[0]) : null;
  }

  async findModelByBrandAndName(
    brandId: string,
    name: string,
  ): Promise<VehicleModel | null> {
    const res = await this.db.query<VehicleModelRow>(
      `
      SELECT m.*, b.name AS brand_name
      FROM ${this.db.table('vehicle_models')} m
      INNER JOIN ${this.db.table('vehicle_brands')} b ON b.id = m.brand_id
      WHERE m.brand_id = $1 AND LOWER(TRIM(m.name)) = LOWER(TRIM($2))
      LIMIT 1
      `,
      [brandId, name],
    );
    return res.rows[0] ? mapModelRow(res.rows[0]) : null;
  }

  async createModel(brandId: string, name: string): Promise<VehicleModel> {
    const inserted = await this.db.query<{ id: string }>(
      `
      INSERT INTO ${this.db.table('vehicle_models')} (brand_id, name)
      VALUES ($1, $2)
      RETURNING id
      `,
      [brandId, name],
    );

    const created = await this.findModelById(inserted.rows[0].id);
    if (!created) {
      throw new Error('Error recuperando el modelo de vehículo recién creado.');
    }
    return created;
  }
}
