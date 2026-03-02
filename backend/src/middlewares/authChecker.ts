import { Action } from 'routing-controllers';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types/jwt';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

export async function authorizationChecker(action: Action, roles: string[]): Promise<boolean> {
  const authHeader = action.request.headers['authorization'];
  if (!authHeader) return false;

  const token = authHeader.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    action.request.user = decoded;

    if (roles.length === 0) return true;
    return roles.includes(decoded.role);
  } catch {
    return false;
  }
}
