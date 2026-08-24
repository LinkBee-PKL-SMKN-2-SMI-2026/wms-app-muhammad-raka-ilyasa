import z from 'zod';

export const CreateProductSchema = z.object({
  body: z.object({
    name: z.string().min(3, 'Nama minimal 3 karakter'),
    sku: z.string().min(3, 'SKU minimal 3 karakter'),
    description: z.string().optional(),
    stock: z.number().int().min(0).default(0),
    minimumStock: z.number().int().min(0).default(10),
    categoryId: z.string().uuid('Category ID tidak valid'),
    locationId: z.string().uuid('Location ID tidak valid'),
  }),
});

export const GetAllProductSchema = z.object({
  query: z.object({
    page: z.string().optional().default('1').transform(Number),
    limit: z.string().optional().default('10').transform(Number),
    search: z.string().optional(),
    sort: z.string().optional().default('createdAt'),
    categoryId: z.string().uuid().optional(),
    locationId: z.string().uuid().optional(),
  }),
});

export const GetProductByIdSchema = z.object({
  params: z.object({
    id: z.string().uuid('Format ID tidak valid'),
  }),
});

export const UpdateProductSchema = z.object({
  params: z.object({
    id: z.string().uuid('Format ID tidak valid'),
  }),
  body: z.object({
    name: z.string().min(3).optional(),
    sku: z.string().min(3).optional(),
    description: z.string().optional(),
    minimumStock: z.number().int().min(0).optional(),
    categoryId: z.string().uuid().optional(),
    locationId: z.string().uuid().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const DeleteProductSchema = z.object({
  params: z.object({
    id: z.string().uuid('Format ID tidak valid'),
  }),
});
