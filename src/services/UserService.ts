import { RouteError } from '@src/common/util/route-errors';
import HttpStatusCodes from '@src/common/constants/HttpStatusCodes';

import UserRepo from '@src/repos/User';
import { UserDocument, UserRole } from '@src/models/User';

export const USER_NOT_FOUND_ERR = 'User not found';

function getAll(): Promise<UserDocument[]> {
  return UserRepo.getAll();
}

async function getOne(id: string): Promise<UserDocument> {
  const user = await UserRepo.getOne(id);

  if (!user) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      USER_NOT_FOUND_ERR,
    );
  }
  return user;
}

function addOne(userData: { name: string; email: string; role?: UserRole }): Promise<UserDocument> {
  return UserRepo.add(userData);
}

async function updateOne(id: string, userData: { name?: string; email?: string; role?: UserRole }): Promise<UserDocument> {
  const user = await UserRepo.update(id, userData);
  if (!user) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      USER_NOT_FOUND_ERR,
    );
  }
  return user;
}

async function _delete(id: string): Promise<UserDocument> {
  const user = await UserRepo.delete(id);
  if (!user) {
    throw new RouteError(
      HttpStatusCodes.NOT_FOUND,
      USER_NOT_FOUND_ERR,
    );
  }
  return user;
}

export default {
  getAll,
  getOne,
  addOne,
  updateOne,
  delete: _delete,
} as const;
