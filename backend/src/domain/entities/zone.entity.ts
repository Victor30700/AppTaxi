export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface ZoneProps {
  id: string;
  branchId: string;
  name: string;
  color: string;
  isActive: boolean;
  coordinates: GeoPoint[];
  center: GeoPoint;
  areaSqm: number;
  createdAt: Date;
  updatedAt: Date;
}

export class Zone {
  readonly id: string;
  readonly branchId: string;
  readonly name: string;
  readonly color: string;
  readonly isActive: boolean;
  readonly coordinates: GeoPoint[];
  readonly center: GeoPoint;
  readonly areaSqm: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: ZoneProps) {
    this.id = props.id;
    this.branchId = props.branchId;
    this.name = props.name;
    this.color = props.color;
    this.isActive = props.isActive;
    this.coordinates = props.coordinates;
    this.center = props.center;
    this.areaSqm = props.areaSqm;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
