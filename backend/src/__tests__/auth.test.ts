import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

describe('Auth Logic - Unit Tests', () => {
  describe('Password hashing', () => {
    it('should hash and verify passwords correctly', async () => {
      const password = 'admin123';
      const hashed = await bcryptjs.hash(password, 10);

      expect(hashed).not.toBe(password);
      expect(await bcryptjs.compare(password, hashed)).toBe(true);
      expect(await bcryptjs.compare('wrong', hashed)).toBe(false);
    });
  });

  describe('JWT token', () => {
    it('should generate and verify a valid token', () => {
      const payload = { userId: '123', email: 'test@test.com', role: 'ADMIN' as const, organizationId: null };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

      const decoded = jwt.verify(token, JWT_SECRET) as any;
      expect(decoded.userId).toBe('123');
      expect(decoded.email).toBe('test@test.com');
      expect(decoded.role).toBe('ADMIN');
    });

    it('should reject an invalid token', () => {
      expect(() => jwt.verify('invalid-token', JWT_SECRET)).toThrow();
    });

    it('should reject a token signed with wrong secret', () => {
      const token = jwt.sign({ userId: '1' }, 'wrong-secret');
      expect(() => jwt.verify(token, JWT_SECRET)).toThrow();
    });
  });

  describe('Consumption calculation logic', () => {
    function calculateConsumption(currentIndex: number, previousIndex: number | null): number | null {
      if (previousIndex === null) return null;
      return currentIndex - previousIndex;
    }

    it('should return null for first reading', () => {
      expect(calculateConsumption(100, null)).toBeNull();
    });

    it('should calculate consumption correctly', () => {
      expect(calculateConsumption(150, 100)).toBe(50);
      expect(calculateConsumption(200.5, 100.3)).toBeCloseTo(100.2);
    });

    it('should handle zero consumption', () => {
      expect(calculateConsumption(100, 100)).toBe(0);
    });
  });

  describe('Role authorization logic', () => {
    function isAuthorized(userRole: string, requiredRoles: string[]): boolean {
      if (requiredRoles.length === 0) return true;
      return requiredRoles.includes(userRole);
    }

    it('should allow any authenticated user when no roles specified', () => {
      expect(isAuthorized('USER', [])).toBe(true);
      expect(isAuthorized('ADMIN', [])).toBe(true);
    });

    it('should allow admin when ADMIN role required', () => {
      expect(isAuthorized('ADMIN', ['ADMIN'])).toBe(true);
    });

    it('should deny user when ADMIN role required', () => {
      expect(isAuthorized('USER', ['ADMIN'])).toBe(false);
    });
  });
});
