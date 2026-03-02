import { JsonController, Post, Delete, Body, Param, Authorized, Res } from 'routing-controllers';
import { Response } from 'express';
import bcryptjs from 'bcryptjs';
import prisma from '../prisma';
import { CreateUserSchema } from '../schemas';
import { Errors, AppException } from '../errors';

@JsonController('/users')
export class UserController {
  @Post('/')
  @Authorized('ADMIN')
  async create(@Body() body: any, @Res() res: Response) {
    const parsed = CreateUserSchema.safeParse(body);
    if (!parsed.success) throw new AppException(Errors.USER_MISSING_FIELDS, parsed.error.issues[0]?.message);

    const { email, password, role, organizationId } = parsed.data;

    if (role === 'USER' && !organizationId) throw new AppException(Errors.USER_NEEDS_ORG);

    if (organizationId) {
      const org = await prisma.organization.findUnique({ where: { id: organizationId } });
      if (!org) throw new AppException(Errors.ORG_NOT_FOUND);
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new AppException(Errors.USER_ALREADY_EXISTS);

    const hashedPassword = await bcryptjs.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, role, organizationId: organizationId || null },
    });

    return res.status(201).json({ id: user.id, email: user.email, role: user.role, organizationId: user.organizationId });
  }

  @Delete('/:id')
  @Authorized('ADMIN')
  async delete(@Param('id') id: string, @Res() res: Response) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new AppException(Errors.USER_NOT_FOUND);

    await prisma.user.delete({ where: { id } });
    return res.json({ message: 'User deleted' });
  }
}
