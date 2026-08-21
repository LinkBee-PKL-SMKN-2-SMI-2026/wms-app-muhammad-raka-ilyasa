import jwt from 'jsonwebtoken';
import type { Secret, SignOptions } from 'jsonwebtoken'; // <-- Pisahkan dan pakai "import type"

const ACCESS_TOKEN_SECRET: Secret = process.env.JWT_ACCESS_SECRET || 'access_secret_dev';
const REFRESH_TOKEN_SECRET: Secret = process.env.JWT_REFRESH_SECRET || 'refresh_secret_dev';

const ACCESS_TOKEN_EXPIRY = (process.env.JWT_ACCESS_EXPIRES_IN || '15m') as any;
const REFRESH_TOKEN_EXPIRY = (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as any;

export interface JwtPayload {
  userId: string;
  email: string;
}

export const signAccessToken = (payload: JwtPayload): string => {
  const options: SignOptions = { expiresIn: ACCESS_TOKEN_EXPIRY };
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, options);
};

export const signRefreshToken = (payload: JwtPayload): string => {
  const options: SignOptions = { expiresIn: REFRESH_TOKEN_EXPIRY };
  return jwt.sign(payload, REFRESH_TOKEN_SECRET, options);
};

export const verifyAccessToken = (token: string): JwtPayload => {
  return jwt.verify(token, ACCESS_TOKEN_SECRET) as JwtPayload;
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  return jwt.verify(token, REFRESH_TOKEN_SECRET) as JwtPayload;
};