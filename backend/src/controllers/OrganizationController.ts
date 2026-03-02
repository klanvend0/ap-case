import { JsonController, Get, Post, Delete, Body, Param, Authorized, Res } from 'routing-controllers';
import { Response } from 'express';
import prisma from '../prisma';
import { CreateOrganizationSchema } from '../schemas';
import { Errors, AppException } from '../errors';

@JsonController('/organizations')
export class OrganizationController {
  @Get('/')
  @Authorized('ADMIN')
  async list(@Res() res: Response) {
    const orgs = await prisma.organization.findMany({
      include: { _count: { select: { users: true, meters: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(orgs);
  }

  @Post('/')
  @Authorized('ADMIN')
  async create(@Body() body: any, @Res() res: Response) {
    const parsed = CreateOrganizationSchema.safeParse(body);
    if (!parsed.success) throw new AppException(Errors.ORG_NAME_REQUIRED, parsed.error.issues[0]?.message);

    const existing = await prisma.organization.findUnique({ where: { name: parsed.data.name } });
    if (existing) throw new AppException(Errors.ORG_ALREADY_EXISTS);

    const org = await prisma.organization.create({ data: { name: parsed.data.name } });
    return res.status(201).json(org);
  }

  @Delete('/:id')
  @Authorized('ADMIN')
  async delete(@Param('id') id: string, @Res() res: Response) {
    const org = await prisma.organization.findUnique({ where: { id } });
    if (!org) throw new AppException(Errors.ORG_NOT_FOUND);

    await prisma.organization.delete({ where: { id } });
    return res.json({ message: 'Organization deleted' });
  }
}
