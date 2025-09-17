import morgan from "morgan";
import path from "path";
import helmet from "helmet";
import express, { NextFunction, Request, Response } from "express";
import logger from "jet-logger";

import BaseRouter from "@src/routes";
import { connectDB } from "@src/database";

import Paths from "@src/common/constants/Paths";
import ENV from "@src/common/constants/ENV";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { RouteError } from "@src/common/util/route-errors";
import { NodeEnvs } from "@src/common/constants";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (ENV.NodeEnv === NodeEnvs.Dev) {
  app.use(morgan("dev"));
}

if (ENV.NodeEnv === NodeEnvs.Production) {
  if (!process.env.DISABLE_HELMET) {
    app.use(helmet());
  }
}

app.use(Paths.Base, BaseRouter);

app.use((err: Error, _: Request, res: Response, next: NextFunction) => {
  if (ENV.NodeEnv !== NodeEnvs.Test.valueOf()) {
    logger.err(err, true);
  }

  let status = HttpStatusCodes.INTERNAL_SERVER_ERROR;
  let message = err.message;

  if (err instanceof RouteError) {
    status = err.status;
    message = err.message;
  } else if (err.name === 'ValidationError') {
    status = HttpStatusCodes.BAD_REQUEST;
    message = err.message;
  } else if (err.name === 'CastError') {
    status = HttpStatusCodes.INTERNAL_SERVER_ERROR;
    message = 'Invalid ID format';
  } else if ((err as any).code === 11000) {
    status = HttpStatusCodes.BAD_REQUEST;
    message = 'Email already exists';
  }

  res.status(status).json({ error: message });
});

export default app;
