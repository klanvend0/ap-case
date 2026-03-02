import { JsonController, Post, Body, Res } from 'routing-controllers';
import { Response } from 'express';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';
import prisma from '../prisma';
import { JwtPayload } from '../types/jwt';
import { LoginSchema } from '../schemas';
import { Errors, AppException } from '../errors';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

@JsonController('/auth')
export class AuthController {
  @Post('/login')
  async login(@Body() body: any, @Res() res: Response) {
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppException(Errors.AUTH_MISSING_FIELDS, parsed.error.issues[0]?.message);
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new AppException(Errors.AUTH_INVALID_CREDENTIALS);

    const valid = await bcryptjs.compare(password, user.password);
    if (!valid) throw new AppException(Errors.AUTH_INVALID_CREDENTIALS);

    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    return res.json({
      token,
      user: { id: user.id, email: user.email, role: user.role, organizationId: user.organizationId },
    });
  }
}
