import { JsonController, Get, Authorized, CurrentUser, Req, Res } from 'routing-controllers';
import { Request, Response } from 'express';
import prisma from '../prisma';
import { JwtPayload } from '../types/jwt';
import { Errors, AppException } from '../errors';

@JsonController('/report')
export class ReportController {
  @Get('/')
  @Authorized()
  async getReport(
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
    @Res() res: Response
  ) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const raw = req.query.meterIds;
    const meterIdsParam = typeof raw === 'string' ? raw : undefined;
    const meterIds = meterIdsParam ? meterIdsParam.split(',').filter(Boolean) : undefined;

    let meterWhere: any = {};

    if (user.role === 'USER') {
      if (!user.organizationId) throw new AppException(Errors.REPORT_NO_ORG);

      const assignments = await prisma.meterUserAssignment.findMany({ where: { userId: user.userId } });

      if (assignments.length > 0) {
        const assignedMeterIds = assignments.map((a: { meterId: string }) => a.meterId);
        meterWhere.id = { in: meterIds ? meterIds.filter((id) => assignedMeterIds.includes(id)) : assignedMeterIds };
      } else {
        meterWhere.organizationId = user.organizationId;
        if (meterIds) meterWhere.id = { in: meterIds };
      }
    } else {
      if (meterIds) meterWhere.id = { in: meterIds };
    }

    const meters = await prisma.meter.findMany({
      where: meterWhere,
      include: {
        organization: { select: { id: true, name: true } },
        readings: {
          where: { timestamp: { gte: since }, consumptionKwh: { not: null } },
          orderBy: { timestamp: 'asc' },
          select: { id: true, timestamp: true, indexKwh: true, consumptionKwh: true },
        },
      },
    });

    // Aggregate by meter
    const meterReport = meters.map((meter: any) => {
      const totalConsumption = meter.readings.reduce((sum: number, r: any) => sum + (r.consumptionKwh || 0), 0);
      return {
        meterId: meter.id,
        meterName: meter.name,
        organizationId: meter.organization.id,
        organizationName: meter.organization.name,
        totalConsumptionKwh: Math.round(totalConsumption * 100) / 100,
        readings: meter.readings,
      };
    });

    // Aggregate by organization
    const orgMap = new Map<string, { name: string; totalConsumptionKwh: number }>();
    for (const m of meterReport) {
      const entry = orgMap.get(m.organizationId) || { name: m.organizationName, totalConsumptionKwh: 0 };
      entry.totalConsumptionKwh += m.totalConsumptionKwh;
      orgMap.set(m.organizationId, entry);
    }

    const organizationReport = Array.from(orgMap.entries()).map(([id, data]) => ({
      organizationId: id,
      organizationName: data.name,
      totalConsumptionKwh: Math.round(data.totalConsumptionKwh * 100) / 100,
    }));

    return res.json({ meters: meterReport, organizations: organizationReport });
  }
}
