import 'dotenv/config';
import { PrismaClient, Role, TicketPriority, TicketStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const client = await prisma.user.upsert({
    where: { username: 'client' },
    update: {},
    create: { username: 'client', passwordHash: '123', role: Role.CLIENT },
  });

  const client2 = await prisma.user.upsert({
    where: { username: 'client2' },
    update: {},
    create: { username: 'client2', passwordHash: '123', role: Role.CLIENT },
  });

  const tech = await prisma.user.upsert({
    where: { username: 'tech' },
    update: {},
    create: { username: 'tech', passwordHash: '123', role: Role.TECHNICIAN },
  });

  const tech2 = await prisma.user.upsert({
    where: { username: 'tech2' },
    update: {},
    create: { username: 'tech2', passwordHash: '123', role: Role.TECHNICIAN },
  });

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: { username: 'admin', passwordHash: '123', role: Role.ADMIN },
  });

  const network = await prisma.category.upsert({
    where: { name: 'Network' },
    update: {},
    create: {
      name: 'Network',
      description: 'Wi-Fi, LAN, VPN, and internet connectivity issues',
    },
  });

  const hardware = await prisma.category.upsert({
    where: { name: 'Hardware' },
    update: {},
    create: {
      name: 'Hardware',
      description: 'Monitors, printers, laptops, and peripherals',
    },
  });

  const software = await prisma.category.upsert({
    where: { name: 'Software' },
    update: {},
    create: {
      name: 'Software',
      description: 'Applications, licenses, and OS errors',
    },
  });

  const account = await prisma.category.upsert({
    where: { name: 'Account & Access' },
    update: {},
    create: {
      name: 'Account & Access',
      description: 'Password resets, MFA, and account lockouts',
    },
  });

  const existingTickets = await prisma.ticket.count();
  if (existingTickets === 0) {
    const t1 = await prisma.ticket.create({
      data: {
        title: 'Cannot connect to campus Wi-Fi',
        description:
          'The connection drops constantly every 2 minutes while in the library.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.HIGH,
        categoryId: network.id,
        authorId: client.id,
      },
    });

    const t2 = await prisma.ticket.create({
      data: {
        title: 'External monitor flickering',
        description:
          'Secondary external monitor turns black for a second then comes back on.',
        status: TicketStatus.IN_PROGRESS,
        priority: TicketPriority.MEDIUM,
        categoryId: hardware.id,
        authorId: client.id,
        assignedToId: tech.id,
      },
    });

    const t3 = await prisma.ticket.create({
      data: {
        title: 'Adobe Creative Cloud license expired',
        description:
          'License expired yesterday, cannot open Adobe suite for design work.',
        status: TicketStatus.RESOLVED,
        priority: TicketPriority.LOW,
        categoryId: software.id,
        authorId: client2.id,
        assignedToId: tech.id,
      },
    });

    const t4 = await prisma.ticket.create({
      data: {
        title: 'Locked out of remote VPN',
        description: 'Locked out of remote VPN after 3 wrong attempts.',
        status: TicketStatus.CLOSED,
        priority: TicketPriority.HIGH,
        categoryId: account.id,
        authorId: client2.id,
        assignedToId: tech2.id,
        closedAt: new Date(),
      },
    });

    await prisma.ticket.create({
      data: {
        title: 'Printer tray 2 paper jam',
        description:
          'Printer tray 2 has paper jammed inside and LED blinking red.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.MEDIUM,
        categoryId: hardware.id,
        authorId: client.id,
      },
    });

    await prisma.comment.createMany({
      data: [
        {
          ticketId: t1.id,
          authorId: client.id,
          content: 'Still happening on the 3rd floor.',
          isSystem: false,
        },
        {
          ticketId: t2.id,
          authorId: admin.id,
          content: 'Ticket assigned to tech.',
          isSystem: true,
        },
        {
          ticketId: t2.id,
          authorId: tech.id,
          content: 'Checking HDMI cable and dock firmware.',
          isSystem: false,
        },
        {
          ticketId: t3.id,
          authorId: tech.id,
          content: 'Status changed to RESOLVED.',
          isSystem: true,
        },
        {
          ticketId: t4.id,
          authorId: tech2.id,
          content: 'Status changed to CLOSED.',
          isSystem: true,
        },
      ],
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
