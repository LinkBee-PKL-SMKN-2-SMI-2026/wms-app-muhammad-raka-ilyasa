import { PrismaClient, Prisma } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Response } from 'express';
import { AppError } from '../utils/AppError';
import { catchAsync } from '../utils/catchAsync';
import type { AuthRequest } from '../models/auth.model';
import type {
  CreateInboundRequest,
  CreateOutboundRequest,
  GetMovementHistoryRequest,
} from '../models/stock-movement.dto';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

export const createInbound = catchAsync(async (req: AuthRequest, res: Response) => {
  const { productId, quantity, notes }: CreateInboundRequest = req.body;
  const userId = req.user!.userId;

  const result = await prisma.$transaction(async (tx) => {
    // 1. Update stok produk (tambahkan quantity)
    const updatedProduct = await tx.products.update({
      where: { id: productId },
      data: { stock: { increment: quantity } },
    });

    // 2. Catat riwayat barang masuk
    const movement = await tx.stock_Movements.create({
      data: {
        type: 'INBOUND',
        quantity,
        notes,
        userId,
        productId,
      },
    });

    return { movement, updatedProduct };
  });

  res.status(201).json({
    success: true,
    message: 'Barang masuk (Inbound) berhasil dicatat',
    data: result.movement,
  });
});

export const createOutbound = catchAsync(async (req: AuthRequest, res: Response) => {
  const { productId, quantity, notes }: CreateOutboundRequest = req.body;
  const userId = req.user!.userId;

  // Cek stok terlebih dahulu
  const product = await prisma.products.findUnique({ where: { id: productId } });
  if (!product) {
    throw new AppError('Produk tidak ditemukan', 404);
  }
  if (product.stock < quantity) {
    throw new AppError('Stok tidak mencukupi', 400);
  }

  const result = await prisma.$transaction(async (tx) => {
    // 1. Update stok produk (kurangi quantity)
    const updatedProduct = await tx.products.update({
      where: { id: productId },
      data: { stock: { decrement: quantity } },
    });

    // 2. Catat riwayat barang keluar
    const movement = await tx.stock_Movements.create({
      data: {
        type: 'OUTBOUND',
        quantity,
        notes,
        userId,
        productId,
      },
    });

    return { movement, updatedProduct };
  });

  res.status(201).json({
    success: true,
    message: 'Barang keluar (Outbound) berhasil dicatat',
    data: result.movement,
  });
});

export const getMovementHistory = catchAsync(async (req: AuthRequest, res: Response) => {
  const { page, limit, productId, type, startDate, endDate } =
    req.query as unknown as GetMovementHistoryRequest;

  const where: Prisma.Stock_MovementsWhereInput = {};
  if (productId) {
    where.productId = productId;
  }
  if (type) {
    where.type = type;
  }

  // Filter berdasarkan tanggal (rentang waktu)
  if (startDate && endDate) {
    where.createdAt = {
      gte: new Date(startDate),
      lte: new Date(endDate),
    };
  }

  const [movements, total] = await Promise.all([
    prisma.stock_Movements.findMany({
      where,
      include: {
        product: { select: { name: true, sku: true } },
        user: { select: { name: true } },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' }, // Urutkan dari yang terbaru
    }),
    prisma.stock_Movements.count({ where }),
  ]);

  res.json({
    success: true,
    message: 'Riwayat pergerakan stok berhasil diambil',
    data: movements,
    meta: { total, page, limit },
  });
});
