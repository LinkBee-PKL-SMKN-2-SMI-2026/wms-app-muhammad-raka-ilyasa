import { z } from 'zod';
import type {
  CreateLocationSchema,
  UpdateLocationSchema,
  GetAllLocationSchema,
  GetLocationByIdSchema,
  DeleteLocationSchema,
} from '../validations/location.validation';

export type CreateLocationRequest = z.infer<typeof CreateLocationSchema>['body'];
export type UpdateLocationRequest = z.infer<typeof UpdateLocationSchema>['body'];
export type GetAllLocationRequest = z.infer<typeof GetAllLocationSchema>['query'];
export type GetLocationByIdRequest = z.infer<typeof GetLocationByIdSchema>['params'];
export type DeleteLocationRequest = z.infer<typeof DeleteLocationSchema>['params'];
