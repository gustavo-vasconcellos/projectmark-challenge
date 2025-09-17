import { UserDocument, UserModel } from "@src/models/User";

async function getOne(id: string): Promise<UserDocument | null> {
  return await UserModel.findById(id).exec();
}

async function getAll(): Promise<UserDocument[]> {
  return await UserModel.find().exec();
}

async function add(
  userData: { name: string; email: string },
): Promise<UserDocument> {
  const user = new UserModel(userData);
  return await user.save();
}

async function update(
  id: string,
  userData: { name?: string; email?: string },
): Promise<UserDocument | null> {
  return await UserModel.findByIdAndUpdate(id, userData, {
    new: true,
    runValidators: true,
  }).exec();
}

async function remove(id: string): Promise<UserDocument | null> {
  return await UserModel.findByIdAndDelete(id).exec();
}

export default {
  getOne,
  getAll,
  add,
  update,
  delete: remove,
} as const;
