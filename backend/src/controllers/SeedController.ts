import { JsonController, Post, Authorized, Res } from 'routing-controllers';
import { Response } from 'express';
import bcryptjs from 'bcryptjs';
import prisma from '../prisma';

@JsonController('/seed-test-data')
export class SeedController {
  @Post('/')
  @Authorized('ADMIN')
  async seed(@Res() res: Response) {
    // Create organizations
    const org1 = await prisma.organization.upsert({
      where: { name: 'Acme Energy Corp' },
      update: {},
      create: { name: 'Acme Energy Corp' },
    });
    const org2 = await prisma.organization.upsert({
      where: { name: 'Green Power Ltd' },
      update: {},
      create: { name: 'Green Power Ltd' },
    });

    // Create users
    const password = await bcryptjs.hash('user123', 10);
    const user1 = await prisma.user.upsert({
      where: { email: 'alice@acme.com' },
      update: {},
      create: { email: 'alice@acme.com', password, role: 'USER', organizationId: org1.id },
    });
    const user2 = await prisma.user.upsert({
      where: { email: 'bob@greenpower.com' },
      update: {},
      create: { email: 'bob@greenpower.com', password, role: 'USER', organizationId: org2.id },
    });

    // Create meters
    const meters = [];
    for (const [name, orgId] of [
      ['Acme Main Building', org1.id],
      ['Acme Warehouse', org1.id],
      ['Green HQ', org2.id],
      ['Green Factory', org2.id],
    ] as const) {
      const existing = await prisma.meter.findFirst({ where: { name, organizationId: orgId } });
      if (existing) {
        meters.push(existing);
      } else {
        meters.push(await prisma.meter.create({ data: { name, organizationId: orgId } }));
      }
    }

    // Assign meters to users (bonus: meter-level ACL)
    for (const meter of meters.filter((m) => m.organizationId === org1.id)) {
      await prisma.meterUserAssignment.upsert({
        where: { meterId_userId: { meterId: meter.id, userId: user1.id } },
        update: {},
        create: { meterId: meter.id, userId: user1.id },
      });
    }

    // Create meter readings over the last 24 hours
    const now = Date.now();
    for (const meter of meters) {
      const existingCount = await prisma.meterReading.count({ where: { meterId: meter.id } });
      if (existingCount > 0) continue;

      let index = 1000 + Math.random() * 500;
      for (let i = 23; i >= 0; i--) {
        const consumption = 5 + Math.random() * 20;
        const prevIndex = index;
        index += consumption;

        await prisma.meterReading.create({
          data: {
            meterId: meter.id,
            timestamp: new Date(now - i * 60 * 60 * 1000),
            indexKwh: Math.round(index * 100) / 100,
            consumptionKwh: Math.round(consumption * 100) / 100,
          },
        });
      }
    }

    return res.status(201).json({
      message: 'Test data seeded successfully',
      organizations: [org1, org2],
      users: [
        { email: 'alice@acme.com', password: 'user123', org: org1.name },
        { email: 'bob@greenpower.com', password: 'user123', org: org2.name },
      ],
      meters: meters.map((m) => m.name),
    });
  }
}
