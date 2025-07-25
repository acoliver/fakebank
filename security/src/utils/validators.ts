import { z } from 'zod';

export const loginRequestSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1)
});

export const createUserRequestSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(8).max(100),
  role: z.enum(['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION'] as const)
});

export const updateUserRequestSchema = z.object({
  username: z.string().min(1).max(100).optional(),
  password: z.string().min(8).max(100).optional(),
  role: z.enum(['CUSTOMER_SERVICE', 'BRANCH_MANAGER', 'SUPERVISOR', 'INFORMATION'] as const).optional(),
  isActive: z.boolean().optional()
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided for update'
});

export const tokenVerificationRequestSchema = z.object({
  token: z.string().min(1)
});

export function validateRequest<T>(schema: z.ZodSchema<T>, data: unknown): T {
  return schema.parse(data);
}