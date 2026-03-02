import { JsonController, Post, Body, Authorized, CurrentUser, Res } from 'routing-controllers';
import { Response } from 'express';
import prisma from '../prisma';
import { JwtPayload } from '../types/jwt';
import { CreateMeterReadingSchema } from '../schemas';
import { Errors, AppException } from '../errors';

@JsonController('/meter-readings')
export class MeterReadingController {
  @Post('/')
  @Authorized()
  async create(
    @Body() body: any,
    @CurrentUser() user: JwtPayload,
    @Res() res: Response
  ) {
    const parsed = CreateMeterReadingSchema.safeParse(body);
    if (!parsed.success) throw new AppException(Errors.READING_MISSING_FIELDS, parsed.error.issues[0]?.message);

    const { meterId, timestamp, index_kwh } = parsed.data;

    const meter = await prisma.meter.findUnique({ where: { id: meterId } });
    if (!meter) throw new AppException(Errors.METER_NOT_FOUND);

    // Authorization: users can only submit readings for meters in their organization
    if (user.role === 'USER') {
      if (meter.organizationId !== user.organizationId) {
        throw new AppException(Errors.READING_METER_FORBIDDEN);
      }

      // Bonus: check meter-level assignment
      const assignments = await prisma.meterUserAssignment.findMany({ where: { userId: user.userId } });
      if (assignments.length > 0) {
        const assigned = assignments.some((a: { meterId: string }) => a.meterId === meterId);
        if (!assigned) throw new AppException(Errors.READING_METER_UNASSIGNED);
      }
    }

    // Get the last reading for this meter to calculate consumption
    const lastReading = await prisma.meterReading.findFirst({
      where: { meterId },
      orderBy: { timestamp: 'desc' },
    });

    if (lastReading && index_kwh < lastReading.indexKwh) {
      throw new AppException(Errors.READING_INDEX_TOO_LOW,
        `New reading (${index_kwh}) cannot be lower than the previous reading (${lastReading.indexKwh})`);
    }

    const parsedTimestamp = new Date(timestamp);
    const consumptionKwh = lastReading ? index_kwh - lastReading.indexKwh : null;

    const reading = await prisma.meterReading.create({
      data: { meterId, timestamp: parsedTimestamp, indexKwh: index_kwh, consumptionKwh },
    });

    return res.status(201).json(reading);
  }
}
