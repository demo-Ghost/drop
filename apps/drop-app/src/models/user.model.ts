import { BaseModel } from '../common/base.model';

export class UserModel extends BaseModel {
  static override tableName = 'users';

  email!: string;
  display_name!: string | null;
  status!: 'active' | 'disabled';

  static override jsonSchema = {
    type: 'object',
    required: ['email'],
    properties: {
      id: { type: 'string', format: 'uuid' },
      email: { type: 'string', format: 'email', maxLength: 320 },
      display_name: { type: ['string', 'null'], maxLength: 120 },
      status: { type: 'string', enum: ['active', 'disabled'] },
    },
  };
}
