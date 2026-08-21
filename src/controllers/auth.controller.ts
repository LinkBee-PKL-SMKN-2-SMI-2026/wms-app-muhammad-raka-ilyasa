import bcrypt from 'bcrypt';
import { PrismaClient } from '../generated/prisma/client'; // Import dari folder generated
import { PrismaPg } from '@prisma/adapter-pg'; // Import adapter
import type { Response } from 'express';
import { signAccessToken, signRefreshToken } from '../utils/jwt';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';
import { logger } from '../utils/logger';
import type { AuthRequest, TokenPayload } from '../models/auth.model';
import type { RegisterRequest, LoginRequest } from '../models/auth.dto';

// Inisialisasi Prisma pakai Driver Adapter (SAMA PERSIS kayak di authorize.middleware.ts)
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const register = catchAsync(async (req: AuthRequest, res: Response) => {
  // ... (kode register selanjutnya tetap sama)
  const { name, email, password }: RegisterRequest = req.body;

  const userExist = await prisma.users.findUnique({ where: { email } });
  // ... lanjutan kode register
  if (userExist) {
    throw new AppError('Email sudah terdaftar', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const newUser = await prisma.users.create({
    data: { name, email, password: hashedPassword },
  });

  const payload = { userId: newUser.id, email: newUser.email };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  logger.info(`User registered: ${newUser.email} (${newUser.id})`);

  res.status(201).json({
    success: true,
    message: 'Registrasi berhasil',
    data: { accessToken, refreshToken },
  });
});

export const login = catchAsync(async (req: AuthRequest, res: Response) => {
  const { email, password }: LoginRequest = req.body;

  const user = await prisma.users.findUnique({ where: { email } });
  if (!user) {
    throw new AppError('Email atau password salah', 401);
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError('Email atau password salah', 401);
  }

  const payload = { userId: user.id, email: user.email };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  logger.info(`User logged in: ${user.email} (${user.id})`);

  res.status(200).json({
    success: true,
    message: 'Login berhasil',
    data: { accessToken, refreshToken },
  });
});

export const getMe = catchAsync(async (req: AuthRequest, res: Response) => {
  const { userId } = req.user as TokenPayload;

  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AppError('User tidak ditemukan', 404);
  }

  res.json({ 
    success: true, 
    message: 'Data user berhasil diambil', 
    data: user 
  });
});