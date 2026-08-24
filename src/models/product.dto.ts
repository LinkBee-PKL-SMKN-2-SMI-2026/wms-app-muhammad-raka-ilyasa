import { z } from 'zod';
import type {
  CreateProductSchema,
  UpdateProductSchema,
  GetAllProductSchema,
  GetProductByIdSchema,
  DeleteProductSchema,
} from '../validations/product.validation';

export type CreateProductRequest = z.infer<typeof CreateProductSchema>['body'];
export type UpdateProductRequest = z.infer<typeof UpdateProductSchema>['body'];
export type GetAllProductRequest = z.infer<typeof GetAllProductSchema>['query'];
export type GetProductByIdRequest = z.infer<typeof GetProductByIdSchema>['params'];
export type DeleteProductRequest = z.infer<typeof DeleteProductSchema>['params'];
