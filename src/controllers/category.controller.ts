import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Response } from 'express';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';
import type { AuthRequest } from '../models/auth.model';
import type {
  CreateCategoryRequest,
  UpdateCategoryRequest,
  GetAllCategoryRequest,
  GetCategoryByIdRequest,
  DeleteCategoryRequest,
} from '../models/category.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createCategory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { name, description }: CreateCategoryRequest = req.body;

  const exist = await prisma.categories.findUnique({ where: { name } });
  if (exist) {
    throw new AppError('Nama kategori sudah digunakan', 409);
  }

  const category = await prisma.categories.create({
    data: { name, description },
  });

  res.status(201).json({
    success: true,
    message: 'Kategori berhasil dibuat',
    data: category,
  });
});

export const getAllCategories = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, search, sort } = req.query as unknown as GetAllCategoryRequest;

  const where = search ? { name: { contains: search, mode: 'insensitive' as const } } : {};

  const [categories, total] = await Promise.all([
    prisma.categories.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: sort === 'desc' ? 'desc' : 'asc' },
    }),
    prisma.categories.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Data kategori berhasil diambil',
    data: categories,
    meta: { total, page, limit },
  });
});

export const getCategoryById = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as GetCategoryByIdRequest;

  const category = await prisma.categories.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!category) {
    throw new AppError('Kategori tidak ditemukan', 404);
  }

  res.json({
    success: true,
    message: 'Data kategori ditemukan',
    data: category,
  });
});

export const updateCategory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as { id: string };
  const { name, description, isActive } = req.body as UpdateCategoryRequest;

  if (name) {
    const exist = await prisma.categories.findFirst({
      where: { name, NOT: { id } },
    });
    if (exist) {
      throw new AppError('Nama kategori sudah digunakan', 409);
    }
  }

  const category = await prisma.categories.update({
    where: { id },
    data: { name, description, isActive },
  });

  res.json({
    success: true,
    message: 'Kategori berhasil diupdate',
    data: category,
  });
});

export const deleteCategory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as DeleteCategoryRequest;

  const productCount = await prisma.products.count({ where: { categoryId: id } });
  if (productCount > 0) {
    throw new AppError('Kategori masih digunakan oleh produk, tidak bisa dihapus', 400);
  }

  await prisma.categories.delete({ where: { id } });
  res.json({
    success: true,
    message: 'Kategori berhasil dihapus',
  });
});
