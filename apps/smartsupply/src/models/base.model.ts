import { Model } from 'objection';

export abstract class BaseModel extends Model {
  id!: string;
  created_at!: string;
  updated_at!: string;

  static get useLimitInFirst(): boolean {
    return true;
  }

  $beforeInsert(): void {
    const now = new Date().toISOString();
    if (!this.created_at) this.created_at = now;
    if (!this.updated_at) this.updated_at = now;
  }

  $beforeUpdate(): void {
    this.updated_at = new Date().toISOString();
  }
}
