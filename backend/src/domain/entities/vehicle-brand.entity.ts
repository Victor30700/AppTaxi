export interface VehicleBrandProps {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export class VehicleBrand {
  readonly id: string;
  readonly name: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: VehicleBrandProps) {
    this.id = props.id;
    this.name = props.name;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
