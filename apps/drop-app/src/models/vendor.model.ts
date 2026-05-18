import { BaseModel } from '../common/base.model';

export class VendorModel extends BaseModel {
  static override tableName = 'vendors';

  name!: string;
  slug!: string;
  status!: 'active' | 'disabled';

  static override jsonSchema = {
    type: 'object',
    required: ['name', 'slug'],
    properties: {
      id: { type: 'string', format: 'uuid' },
      name: { type: 'string', minLength: 1, maxLength: 200 },
      slug: { type: 'string', minLength: 1, maxLength: 200 },
      status: { type: 'string', enum: ['active', 'disabled'] },
    },
  };
}
