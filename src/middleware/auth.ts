import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import HttpStatusCodes from "@src/common/constants/HttpStatusCodes";
import { UserRole } from "@src/models/User";

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: UserRole;
  };
}

export function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(HttpStatusCodes.UNAUTHORIZED).json({
      error: "Access token required",
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "default-secret",
    ) as any;
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch (error) {
    return res.status(HttpStatusCodes.FORBIDDEN).json({
      error: "Invalid or expired token",
    });
  }
}

export function authorizeRole(roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(HttpStatusCodes.UNAUTHORIZED).json({
        error: "Authentication required",
      });
    }

    const { role } = req.user;
    const method = req.method;

    if (role === UserRole.ADMIN) {
      return next();
    }

    if (!roles.includes(role)) {
      return res.status(HttpStatusCodes.FORBIDDEN).json({
        error: `${role} role cannot perform ${method} operations`,
      });
    }

    next();
  };
}

export function requireAuth(roles: UserRole[] = []) {
  return [authenticateToken, authorizeRole(roles)];
}
