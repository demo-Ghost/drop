import { Model, ModelOptions, QueryContext } from 'objection';

/**
 * Common base for all domain models.
 * - UUID primary key (generated DB-side via gen_random_uuid()).
 * - created_at / updated_at managed by hooks.
 */
export abstract class BaseModel extends Model {
  id!: string;
  created_at!: string;
  updated_at!: string;

  static override get idColumn(): string {
    return 'id';
  }

  override $beforeInsert(_ctx: QueryContext): void {
    const now = new Date().toISOString();
    this.created_at = this.created_at ?? now;
    this.updated_at = now;
  }

  override $beforeUpdate(_opt: ModelOptions, _ctx: QueryContext): void {
    this.updated_at = new Date().toISOString();
  }
}
