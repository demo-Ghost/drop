import { Injectable } from '@nestjs/common';
import { UserModel } from '../models/user.model';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersRepository {
  findById(id: string): Promise<UserModel | undefined> {
    return UserModel.query().findById(id);
  }

  findByEmail(email: string): Promise<UserModel | undefined> {
    return UserModel.query().findOne({ email });
  }

  list(): Promise<UserModel[]> {
    return UserModel.query().orderBy('created_at', 'desc').limit(100);
  }

  create(dto: CreateUserDto): Promise<UserModel> {
    return UserModel.query().insertAndFetch({
      email: dto.email,
      display_name: dto.display_name ?? null,
      status: 'active',
    });
  }
}
