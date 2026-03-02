export interface JwtPayload {
  userId: string;
  email: string;
  role: 'ADMIN' | 'USER';
  organizationId: string | null;
}
