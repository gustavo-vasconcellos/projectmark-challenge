import { Router } from "express";

import Paths from "@src/common/constants/Paths";
import UserRoutes from "./UserRoutes";
import AuthRoutes from "./AuthRoutes";
import { requireAuth } from "@src/middleware/auth";
import { UserRole } from "@src/models/User";

const apiRouter = Router();

const userRouter = Router();

userRouter.get(
  Paths.Users.List,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  UserRoutes.getAll,
);
userRouter.get(
  Paths.Users.Get,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  UserRoutes.getOne,
);
userRouter.put(
  Paths.Users.Update,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR]),
  UserRoutes.update,
);
userRouter.delete(
  Paths.Users.Delete,
  ...requireAuth([UserRole.ADMIN]),
  UserRoutes.delete,
);
userRouter.post(Paths.Users.Add, UserRoutes.add);

apiRouter.use(Paths.Users.Base, userRouter);

apiRouter.get(Paths.Auth.Login, AuthRoutes.login);

export default apiRouter;
