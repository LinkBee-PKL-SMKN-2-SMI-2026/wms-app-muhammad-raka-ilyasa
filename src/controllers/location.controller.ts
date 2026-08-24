import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Response } from 'express';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';
import type { AuthRequest } from '../models/auth.model';
import type {
  CreateLocationRequest,
  UpdateLocationRequest,
  GetAllLocationRequest,
  GetLocationByIdRequest,
  DeleteLocationRequest,
} from '../models/location.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createLocation = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, code, description }: CreateLocationRequest = req.body;

  const existName = await prisma.locations.findUnique({ where: { name } });
  if (existName) {
    throw new AppError('Nama lokasi sudah digunakan', 409);
  }

  const existCode = await prisma.locations.findUnique({ where: { code } });
  if (existCode) {
    throw new AppError('Kode lokasi sudah digunakan', 409);
  }

  const location = await prisma.locations.create({
    data: { name, code, description },
  });

  res.status(201).json({
    success: true,
    message: 'Lokasi berhasil dibuat',
    data: location,
  });
});

export const getAllLocations = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, search, sort } = req.query as unknown as GetAllLocationRequest;

  const where = search ? { name: { contains: search, mode: 'insensitive' as const } } : {};

  const [locations, total] = await Promise.all([
    prisma.locations.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: sort === 'desc' ? 'desc' : 'asc' },
    }),
    prisma.locations.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Data lokasi berhasil diambil',
    data: locations,
    meta: { total, page, limit },
  });
});

export const getLocationById = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as GetLocationByIdRequest;

  const location = await prisma.locations.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!location) {
    throw new AppError('Lokasi tidak ditemukan', 404);
  }

  res.json({
    success: true,
    message: 'Data lokasi ditemukan',
    data: location,
  });
});

export const updateLocation = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as { id: string };
  const { name, code, description, isActive } = req.body as UpdateLocationRequest;

  if (name) {
    const exist = await prisma.locations.findFirst({
      where: { name, NOT: { id } },
    });
    if (exist) {
      throw new AppError('Nama lokasi sudah digunakan', 409);
    }
  }

  if (code) {
    const exist = await prisma.locations.findFirst({
      where: { code, NOT: { id } },
    });
    if (exist) {
      throw new AppError('Kode lokasi sudah digunakan', 409);
    }
  }

  const location = await prisma.locations.update({
    where: { id },
    data: { name, code, description, isActive },
  });

  res.json({
    success: true,
    message: 'Lokasi berhasil diupdate',
    data: location,
  });
});

export const deleteLocation = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as DeleteLocationRequest;

  const productCount = await prisma.products.count({ where: { locationId: id } });
  if (productCount > 0) {
    throw new AppError('Lokasi masih digunakan oleh produk, tidak bisa dihapus', 400);
  }

  await prisma.locations.delete({ where: { id } });
  res.json({
    success: true,
    message: 'Lokasi berhasil dihapus',
  });
});
