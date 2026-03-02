import { Action } from 'routing-controllers';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types/jwt';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export async function currentUserChecker(action: Action): Promise<JwtPayload | null> {
  const authHeader = action.request.headers['authorization'];
  if (!authHeader) return null;

  const token = authHeader.replace('Bearer ', '');
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}
