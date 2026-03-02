import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types/jwt';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export function generateToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

// Mock prisma for unit tests
export const mockPrisma = {
  user: { findUnique: jest.fn(), create: jest.fn(), delete: jest.fn() },
  organization: { findUnique: jest.fn(), create: jest.fn(), delete: jest.fn() },
  meter: { findUnique: jest.fn(), create: jest.fn(), delete: jest.fn(), findMany: jest.fn() },
  meterReading: { findFirst: jest.fn(), create: jest.fn() },
  meterUserAssignment: { findUnique: jest.fn(), findMany: jest.fn(), create: jest.fn(), delete: jest.fn() },
};
