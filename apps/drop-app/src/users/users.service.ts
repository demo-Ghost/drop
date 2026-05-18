import { Injectable, NotFoundException } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { UserModel } from '../models/user.model';

@Injectable()
export class UsersService {
  constructor(private readonly repo: UsersRepository) {}

  list(): Promise<UserModel[]> {
    return this.repo.list();
  }

  create(dto: CreateUserDto): Promise<UserModel> {
    return this.repo.create(dto);
  }

  async getOrFail(id: string): Promise<UserModel> {
    const u = await this.repo.findById(id);
    if (!u) throw new NotFoundException(`User ${id} not found`);
    return u;
  }
}
