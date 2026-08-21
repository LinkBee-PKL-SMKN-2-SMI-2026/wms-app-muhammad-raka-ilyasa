import type { Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from '../utils/AppError';
import type { AuthRequest } from '../models/auth.model';

export const authenticate = (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Token tidak ditemukan, silakan login', 401));
  }

  // Pisahkan "Bearer <token>"
  const parts = authHeader.split(' ');
  if (parts.length !== 2) {
    return next(new AppError('Format token tidak valid', 401));
  }

  const token = parts[1]!;

  try {
    const payload = verifyAccessToken(token) as { userId: string; email: string };
    
    req.user = {
      userId: payload.userId,
      email: payload.email,
    };

    next();
  } catch (err) {
    return next(new AppError('Token tidak valid atau kadaluarsa', 401));
  }
};