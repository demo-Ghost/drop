import { BaseModel } from './base.model';

export class MerchantModel extends BaseModel {
  static tableName = 'merchants';

  name!: string;
  code?: string | null;
}
