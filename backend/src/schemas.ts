import { z } from 'zod';

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const CreateOrganizationSchema = z.object({
  name: z.string().min(1),
});

export const CreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'USER']),
  organizationId: z.string().uuid().optional(),
});

export const CreateMeterSchema = z.object({
  name: z.string().min(1),
  organizationId: z.string().uuid(),
});

export const CreateMeterReadingSchema = z.object({
  meterId: z.string().uuid(),
  timestamp: z.string().datetime({ offset: true }).or(z.string().datetime()),
  index_kwh: z.number().nonnegative(),
});

export const MeterAssignmentSchema = z.object({
  meterId: z.string().uuid(),
  userId: z.string().uuid(),
});
