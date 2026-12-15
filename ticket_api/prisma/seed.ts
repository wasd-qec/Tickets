import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaClient, Role, TicketPriority, TicketStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('123', 10);
  const usersData = [
    { username: 'client', passwordHash, role: Role.CLIENT },
    { username: 'client2', passwordHash, role: Role.CLIENT },
    { username: 'tech', passwordHash, role: Role.TECHNICIAN },
    { username: 'tech2', passwordHash, role: Role.TECHNICIAN },
    { username: 'admin', passwordHash, role: Role.ADMIN },
  ];

  const users: Record<string, number> = {};
  for (const u of usersData) {
    const saved = await prisma.user.upsert({
      where: { username: u.username },
      update: { passwordHash: u.passwordHash },
      create: u,
    });
    users[u.username] = saved.id;
  }

  const categoriesData = [
    {
      name: 'Network',
      description: 'Internet, Wi-Fi, switches, and connectivity issues',
    },
    {
      name: 'Hardware',
      description: 'Monitors, keyboards, printers, and workstation components',
    },
    {
      name: 'Software',
      description: 'Operating system, enterprise tools, and license renewals',
    },
    {
      name: 'Account & Access',
      description: 'Password resets, permissions, and multi-factor auth',
    },
  ];

  const categories: Record<string, number> = {};
  for (const c of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { name: c.name },
      update: {},
      create: c,
    });
    categories[c.name] = saved.id;
  }

  const existingTickets = await prisma.ticket.count();
  if (existingTickets === 0) {
    const t1 = await prisma.ticket.create({
      data: {
        title: 'Cannot connect to campus Wi-Fi',
        description: 'The connection drops constantly every 2 minutes while in the library.',
        status: TicketStatus.CANCELLED,
        priority: TicketPriority.HIGH,
        categoryId: categories['Network'],
        authorId: users['client'],
        assignedToId: users['admin'],
        closedAt: new Date('2026-03-20T08:30:00Z'),
      },
    });

    const t2 = await prisma.ticket.create({
      data: {
        title: 'Monitor flickering randomly',
        description: 'Secondary external monitor turns black for a second then comes back on.',
        status: TicketStatus.IN_PROGRESS,
        priority: TicketPriority.MEDIUM,
        categoryId: categories['Hardware'],
        authorId: users['client'],
        assignedToId: users['tech'],
      },
    });

    const t3 = await prisma.ticket.create({
      data: {
        title: 'Need Photoshop license renewal',
        description: 'License expired yesterday, cannot open Adobe suite for design work.',
        status: TicketStatus.RESOLVED,
        priority: TicketPriority.LOW,
        categoryId: categories['Software'],
        authorId: users['client2'],
        assignedToId: users['tech'],
      },
    });

    await prisma.ticket.create({
      data: {
        title: 'VPN password reset needed',
        description: 'Locked out of remote VPN after 3 wrong attempts.',
        status: TicketStatus.CLOSED,
        priority: TicketPriority.HIGH,
        categoryId: categories['Account & Access'],
        authorId: users['client2'],
        assignedToId: users['tech2'],
        closedAt: new Date('2026-03-18T11:20:00Z'),
      },
    });

    await prisma.ticket.create({
      data: {
        title: 'Printer paper jam in Hall B',
        description: 'Printer tray 2 has paper jammed inside and LED blinking red.',
        status: TicketStatus.OPEN,
        priority: TicketPriority.MEDIUM,
        categoryId: categories['Hardware'],
        authorId: users['client'],
      },
    });

    await prisma.comment.createMany({
      data: [
        {
          ticketId: t1.id,
          authorId: users['client'],
          content: 'Issue went away after restarting my laptop.',
          isSystem: false,
        },
        {
          ticketId: t2.id,
          authorId: users['tech'],
          content: 'Ticket assigned to tech by admin.',
          isSystem: true,
        },
        {
          ticketId: t2.id,
          authorId: users['tech'],
          content: 'Please check if the HDMI cable is plugged in firmly or try a different port.',
          isSystem: false,
        },
        {
          ticketId: t2.id,
          authorId: users['client'],
          content: 'I tested another cable and it still flickers occasionally.',
          isSystem: false,
        },
        {
          ticketId: t3.id,
          authorId: users['tech'],
          content: 'Status changed to RESOLVED. License provisioned via enterprise portal.',
          isSystem: true,
        },
      ],
    });
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
