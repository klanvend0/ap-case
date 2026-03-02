import { JsonController, Get, Post, Delete, Body, Param, Authorized, CurrentUser, Res } from 'routing-controllers';
import { Response } from 'express';
import prisma from '../prisma';
import { CreateMeterSchema } from '../schemas';
import { Errors, AppException } from '../errors';
import { JwtPayload } from '../types/jwt';

@JsonController('/meters')
export class MeterController {
  @Get('/')
  @Authorized()
  async list(@CurrentUser() user: JwtPayload, @Res() res: Response) {
    let where: any = {};
    if (user.role === 'USER' && user.organizationId) {
      where.organizationId = user.organizationId;
    }
    const meters = await prisma.meter.findMany({
      where,
      include: { organization: { select: { name: true } }, assignedUsers: { include: { user: { select: { id: true, email: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(meters);
  }

  @Post('/')
  @Authorized('ADMIN')
  async create(@Body() body: any, @Res() res: Response) {
    const parsed = CreateMeterSchema.safeParse(body);
    if (!parsed.success) throw new AppException(Errors.METER_MISSING_FIELDS, parsed.error.issues[0]?.message);

    const { name, organizationId } = parsed.data;
    const org = await prisma.organization.findUnique({ where: { id: organizationId } });
    if (!org) throw new AppException(Errors.ORG_NOT_FOUND);

    const meter = await prisma.meter.create({ data: { name, organizationId } });
    return res.status(201).json(meter);
  }

  @Delete('/:id')
  @Authorized('ADMIN')
  async delete(@Param('id') id: string, @Res() res: Response) {
    const meter = await prisma.meter.findUnique({ where: { id } });
    if (!meter) throw new AppException(Errors.METER_NOT_FOUND);

    await prisma.meter.delete({ where: { id } });
    return res.json({ message: 'Meter deleted' });
  }
}
