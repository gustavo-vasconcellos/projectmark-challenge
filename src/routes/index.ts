import { Router } from "express";

import Paths from "@src/common/constants/Paths";
import UserRoutes from "./UserRoutes";
import TopicRoutes from "./TopicRoutes";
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

const topicRouter = Router();

topicRouter.get(
  Paths.Topics.List,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  TopicRoutes.getAll,
);
topicRouter.get(
  Paths.Topics.Get,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  TopicRoutes.getOne,
);
topicRouter.get(
  Paths.Topics.GetLatest,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  TopicRoutes.getLatest,
);
topicRouter.get(
  Paths.Topics.GetVersion,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  TopicRoutes.getVersion,
);
topicRouter.get(
  Paths.Topics.GetAllVersions,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  TopicRoutes.getAllVersions,
);
topicRouter.get(
  Paths.Topics.GetWithSubtopics,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  TopicRoutes.getWithSubtopics,
);
topicRouter.get(
  Paths.Topics.FindPath,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR, UserRole.VIEWER]),
  TopicRoutes.findShortestPath,
);
topicRouter.post(
  Paths.Topics.Add,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR]),
  TopicRoutes.add,
);
topicRouter.put(
  Paths.Topics.Update,
  ...requireAuth([UserRole.ADMIN, UserRole.EDITOR]),
  TopicRoutes.update,
);
topicRouter.delete(
  Paths.Topics.Delete,
  ...requireAuth([UserRole.ADMIN]),
  TopicRoutes.delete,
);

apiRouter.use(Paths.Topics.Base, topicRouter);

apiRouter.get(Paths.Auth.Login, AuthRoutes.login);

export default apiRouter;
