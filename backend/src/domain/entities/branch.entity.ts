import {
  BOLIVIA_DEPARTMENT_CODES,
  ExpedidoCode,
  TariffStrategy,
} from '../enums/user-role.enum';
import { ValidationDomainException } from '../exceptions/domain.exception';

export interface BranchProps {
  id: string;
  departmentCode: ExpedidoCode;
  name: string;
  tariffStrategy: TariffStrategy;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class Branch {
  readonly id: string;
  readonly departmentCode: ExpedidoCode;
  readonly name: string;
  readonly tariffStrategy: TariffStrategy;
  readonly isActive: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: BranchProps) {
    const normalizedDept = props.departmentCode.trim().toUpperCase() as ExpedidoCode;
    if (!BOLIVIA_DEPARTMENT_CODES.includes(normalizedDept)) {
      throw new ValidationDomainException(
        `Código de departamento boliviano inválido: "${props.departmentCode}".`,
      );
    }
    this.id = props.id;
    this.departmentCode = normalizedDept;
    this.name = props.name.trim();
    this.tariffStrategy = props.tariffStrategy;
    this.isActive = props.isActive;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
