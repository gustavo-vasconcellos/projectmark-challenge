import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';

import { UserModel } from '@src/models/User';
import HttpStatusCodes from '@src/common/constants/HttpStatusCodes';

interface LoginRequest extends Request {
  query: {
    email?: string;
  };
}

async function login(req: LoginRequest, res: Response) {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(HttpStatusCodes.BAD_REQUEST).json({
        error: 'Email querystring parameter is required'
      });
    }

    const user = await UserModel.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(HttpStatusCodes.UNAUTHORIZED).json({
        error: 'User not found'
      });
    }

    const authToken = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET || 'default-secret',
      { expiresIn: '24h' }
    );

    return res.status(HttpStatusCodes.OK).json({
      authToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    return res.status(HttpStatusCodes.INTERNAL_SERVER_ERROR).json({
      error: 'Internal server error'
    });
  }
}

export default {
  login,
} as const;