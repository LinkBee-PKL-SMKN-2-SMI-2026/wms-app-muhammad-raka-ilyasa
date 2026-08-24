import { PrismaClient, Prisma } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Response } from 'express';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';
import type { AuthRequest } from '../models/auth.model';
import type {
  CreateProductRequest,
  UpdateProductRequest,
  GetAllProductRequest,
  GetProductByIdRequest,
  DeleteProductRequest,
} from '../models/product.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createProduct = catchAsync(async (req: AuthRequest, res: Response) => {
  const {
    name,
    sku,
    description,
    stock,
    minimumStock,
    categoryId,
    locationId,
  }: CreateProductRequest = req.body;

  const existSku = await prisma.products.findUnique({ where: { sku } });
  if (existSku) {
    throw new AppError('SKU sudah digunakan', 409);
  }

  const category = await prisma.categories.findUnique({ where: { id: categoryId } });
  if (!category) {
    throw new AppError('Kategori tidak ditemukan', 404);
  }

  const location = await prisma.locations.findUnique({ where: { id: locationId } });
  if (!location) {
    throw new AppError('Lokasi tidak ditemukan', 404);
  }

  const product = await prisma.products.create({
    data: { name, sku, description, stock, minimumStock, categoryId, locationId },
  });

  res.status(201).json({
    success: true,
    message: 'Produk berhasil dibuat',
    data: product,
  });
});

export const getAllProducts = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, search, sort, categoryId, locationId } =
    req.query as unknown as GetAllProductRequest;

  const where: Prisma.ProductsWhereInput = {};
  if (search) {
    where.name = { contains: search, mode: 'insensitive' as const };
  }
  if (categoryId) {
    where.categoryId = categoryId;
  }
  if (locationId) {
    where.locationId = locationId;
  }

  const [products, total] = await Promise.all([
    prisma.products.findMany({
      where,
      include: {
        category: { select: { name: true } },
        location: { select: { name: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: sort === 'desc' ? 'desc' : 'asc' },
    }),
    prisma.products.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Data produk berhasil diambil',
    data: products,
    meta: { total, page, limit },
  });
});

export const getProductById = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as GetProductByIdRequest;

  const product = await prisma.products.findUnique({
    where: { id },
    include: {
      category: true,
      location: true,
    },
  });

  if (!product) {
    throw new AppError('Produk tidak ditemukan', 404);
  }

  res.json({
    success: true,
    message: 'Data produk ditemukan',
    data: product,
  });
});

export const updateProduct = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as { id: string };
  const { name, sku, description, minimumStock, categoryId, locationId, isActive } =
    req.body as UpdateProductRequest;

  if (sku) {
    const existSku = await prisma.products.findFirst({
      where: { sku, NOT: { id } },
    });
    if (existSku) {
      throw new AppError('SKU sudah digunakan', 409);
    }
  }

  if (categoryId) {
    const category = await prisma.categories.findUnique({ where: { id: categoryId } });
    if (!category) {
      throw new AppError('Kategori tidak ditemukan', 404);
    }
  }

  if (locationId) {
    const location = await prisma.locations.findUnique({ where: { id: locationId } });
    if (!location) {
      throw new AppError('Lokasi tidak ditemukan', 404);
    }
  }

  const product = await prisma.products.update({
    where: { id },
    data: { name, sku, description, minimumStock, categoryId, locationId, isActive },
  });

  res.json({
    success: true,
    message: 'Produk berhasil diupdate',
    data: product,
  });
});

export const deleteProduct = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as DeleteProductRequest;

  const movementCount = await prisma.stock_Movements.count({ where: { productId: id } });
  if (movementCount > 0) {
    throw new AppError('Produk memiliki riwayat stock movement, tidak bisa dihapus', 400);
  }

  await prisma.products.delete({ where: { id } });
  res.json({
    success: true,
    message: 'Produk berhasil dihapus',
  });
});

export const getProductStock = catchAsync(async (req: AuthRequest, res: Response) => {
  const { id } = req.params as unknown as { id: string };

  const product = await prisma.products.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      sku: true,
      stock: true,
      minimumStock: true,
    },
  });

  if (!product) {
    throw new AppError('Produk tidak ditemukan', 404);
  }

  // Logika menentukan status stok
  let status: 'safe' | 'low' | 'out' = 'safe';
  if (product.stock <= 0) {
    status = 'out';
  } else if (product.stock <= product.minimumStock) {
    status = 'low';
  }

  res.json({
    success: true,
    message: 'Info stok produk berhasil diambil',
    data: {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      currentStock: product.stock,
      minimumStock: product.minimumStock,
      status,
    },
  });
});
