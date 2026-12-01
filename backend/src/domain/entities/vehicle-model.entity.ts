export interface VehicleModelProps {
  id: string;
  brandId: string;
  brandName?: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export class VehicleModel {
  readonly id: string;
  readonly brandId: string;
  readonly brandName?: string;
  readonly name: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: VehicleModelProps) {
    this.id = props.id;
    this.brandId = props.brandId;
    this.brandName = props.brandName;
    this.name = props.name;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
