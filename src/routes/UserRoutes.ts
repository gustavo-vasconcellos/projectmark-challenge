import { Request, Response } from "express";
import { isString } from "jet-validators";

import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import UserService from "@src/services/UserService";

import { parseReq } from "./util";

const Validators = {
  add: parseReq({
    name: isString,
    email: isString,
  }),
  update: parseReq({
    name: isString,
    email: isString,
  }),
  delete: parseReq({ id: isString }),
} as const;

async function getAll(_: Request, res: Response) {
  const users = await UserService.getAll();
  res.status(HttpStatusCodes.OK).json({ users });
}

async function getOne(req: Request, res: Response) {
  const { id } = req.params;
  const user = await UserService.getOne(id);
  res.status(HttpStatusCodes.OK).json({ user });
}

async function add(req: Request, res: Response) {
  const userData = Validators.add(req.body);
  const user = await UserService.addOne(userData);
  res.status(HttpStatusCodes.CREATED).json({ user });
}

async function update(req: Request, res: Response) {
  const { id } = req.params;
  const userData = Validators.update(req.body);
  const user = await UserService.updateOne(id, userData);
  res.status(HttpStatusCodes.OK).json({ user });
}

async function remove(req: Request, res: Response) {
  const { id } = Validators.delete(req.params);
  const user = await UserService.delete(id);
  res.status(HttpStatusCodes.OK).json({ user });
}

export default {
  getAll,
  getOne,
  add,
  update,
  delete: remove,
} as const;
