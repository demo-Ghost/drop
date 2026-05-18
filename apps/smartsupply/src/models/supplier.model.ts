import { BaseModel } from './base.model';

export class SupplierModel extends BaseModel {
  static tableName = 'suppliers';

  name!: string;
  code?: string | null;
}
