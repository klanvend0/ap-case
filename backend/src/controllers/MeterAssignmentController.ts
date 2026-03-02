import { JsonController, Get, Post, Delete, Body, Param, Authorized, Res } from 'routing-controllers';
import { Response } from 'express';
import prisma from '../prisma';
import { MeterAssignmentSchema } from '../schemas';
import { Errors, AppException } from '../errors';

@JsonController('/meter-assignments')
export class MeterAssignmentController {
  @Get('/')
  @Authorized('ADMIN')
  async list(@Res() res: Response) {
    const assignments = await prisma.meterUserAssignment.findMany({
      include: {
        meter: { select: { id: true, name: true, organizationId: true } },
        user: { select: { id: true, email: true } },
      },
    });
    return res.json(assignments);
  }

  @Post('/')
  @Authorized('ADMIN')
  async assign(@Body() body: any, @Res() res: Response) {
    const parsed = MeterAssignmentSchema.safeParse(body);
    if (!parsed.success) throw new AppException(Errors.ASSIGN_MISSING_FIELDS, parsed.error.issues[0]?.message);

    const { meterId, userId } = parsed.data;

    const meter = await prisma.meter.findUnique({ where: { id: meterId } });
    if (!meter) throw new AppException(Errors.METER_NOT_FOUND);

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppException(Errors.USER_NOT_FOUND);

    if (user.organizationId !== meter.organizationId) {
      throw new AppException(Errors.ASSIGN_ORG_MISMATCH);
    }

    const existing = await prisma.meterUserAssignment.findUnique({
      where: { meterId_userId: { meterId, userId } },
    });
    if (existing) throw new AppException(Errors.ASSIGN_ALREADY_EXISTS);

    const assignment = await prisma.meterUserAssignment.create({ data: { meterId, userId } });
    return res.status(201).json(assignment);
  }

  @Delete('/:meterId/:userId')
  @Authorized('ADMIN')
  async unassign(
    @Param('meterId') meterId: string,
    @Param('userId') userId: string,
    @Res() res: Response
  ) {
    const existing = await prisma.meterUserAssignment.findUnique({
      where: { meterId_userId: { meterId, userId } },
    });
    if (!existing) throw new AppException(Errors.ASSIGN_NOT_FOUND);

    await prisma.meterUserAssignment.delete({
      where: { meterId_userId: { meterId, userId } },
    });
    return res.json({ message: 'Assignment removed' });
  }
}
