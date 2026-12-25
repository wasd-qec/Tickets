import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role, TicketPriority, TicketStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { TicketsService } from './tickets.service.js';

describe('TicketsService', () => {
  let service: TicketsService;
  let prisma: {
    ticket: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    comment: {
      createMany: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };

  const clientUser = { id: 1, username: 'client', role: Role.CLIENT };
  const otherClient = { id: 2, username: 'client2', role: Role.CLIENT };
  const techUser = { id: 3, username: 'tech', role: Role.TECHNICIAN };
  const otherTech = { id: 4, username: 'tech2', role: Role.TECHNICIAN };
  const adminUser = { id: 5, username: 'admin', role: Role.ADMIN };

  beforeEach(() => {
    prisma = {
      ticket: {
        findMany: vi.fn().mockResolvedValue([]),
        findUnique: vi.fn(),
        count: vi.fn().mockResolvedValue(0),
        update: vi.fn(),
        delete: vi.fn(),
      },
      comment: {
        createMany: vi.fn(),
      },
      $transaction: vi.fn(async (arg: unknown) => {
        if (typeof arg === 'function') {
          return arg(prisma);
        }
        return Promise.all(arg as Promise<unknown>[]);
      }),
    };
    service = new TicketsService(prisma as unknown as PrismaService);
  });

  describe('findAll', () => {
    it('forces authorId to current CLIENT id and builds search filter', async () => {
      prisma.ticket.findMany.mockResolvedValue([{ id: 10 }]);
      prisma.ticket.count.mockResolvedValue(1);

      const res = await service.findAll(
        { authorId: 99, search: 'wifi', page: 1, limit: 10 },
        clientUser,
      );

      expect(prisma.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            authorId: clientUser.id,
            OR: [
              { title: { contains: 'wifi', mode: 'insensitive' } },
              { description: { contains: 'wifi', mode: 'insensitive' } },
            ],
          }),
          skip: 0,
          take: 10,
        }),
      );
      expect(res).toEqual({
        data: [{ id: 10 }],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('caps limit at 100', async () => {
      await service.findAll({ limit: 500 }, adminUser);

      expect(prisma.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ take: 100 }),
      );
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when ticket does not exist', async () => {
      prisma.ticket.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999, clientUser)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws ForbiddenException when CLIENT accesses another client ticket', async () => {
      prisma.ticket.findUnique.mockResolvedValue({
        id: 1,
        authorId: clientUser.id,
        assignedToId: null,
      });

      await expect(service.findOne(1, otherClient)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  describe('update', () => {
    const baseTicket = {
      id: 1,
      title: 'Wi-Fi broken',
      description: 'Drops',
      status: TicketStatus.OPEN,
      priority: TicketPriority.MEDIUM,
      categoryId: 1,
      authorId: clientUser.id,
      assignedToId: null as number | null,
      closedAt: null as Date | null,
    };

    it('allows CLIENT to cancel their own OPEN ticket and logs system comment + closedAt', async () => {
      prisma.ticket.findUnique.mockResolvedValue(baseTicket);
      prisma.ticket.update.mockResolvedValue({
        ...baseTicket,
        status: TicketStatus.CANCELLED,
      });

      await service.update(1, { status: TicketStatus.CANCELLED }, clientUser);

      expect(prisma.ticket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: expect.objectContaining({
            status: TicketStatus.CANCELLED,
            closedAt: expect.any(Date),
          }),
        }),
      );
      expect(prisma.comment.createMany).toHaveBeenCalledWith({
        data: [
          {
            ticketId: 1,
            content: 'Status changed to CANCELLED.',
            isSystem: true,
          },
        ],
      });
    });

    it('throws ForbiddenException when CLIENT tries to cancel an IN_PROGRESS ticket', async () => {
      prisma.ticket.findUnique.mockResolvedValue({
        ...baseTicket,
        status: TicketStatus.IN_PROGRESS,
      });

      await expect(
        service.update(1, { status: TicketStatus.CANCELLED }, clientUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws ForbiddenException when CLIENT tries to change priority', async () => {
      prisma.ticket.findUnique.mockResolvedValue(baseTicket);

      await expect(
        service.update(1, { priority: TicketPriority.HIGH }, clientUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws ForbiddenException when TECHNICIAN updates another tech ticket', async () => {
      prisma.ticket.findUnique.mockResolvedValue({
        ...baseTicket,
        assignedToId: techUser.id,
      });

      await expect(
        service.update(1, { priority: TicketPriority.HIGH }, otherTech),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('logs system comment and sets closedAt when ADMIN closes a ticket', async () => {
      prisma.ticket.findUnique.mockResolvedValue(baseTicket);
      prisma.ticket.update.mockResolvedValue({
        ...baseTicket,
        status: TicketStatus.CLOSED,
      });

      await service.update(1, { status: TicketStatus.CLOSED }, adminUser);

      expect(prisma.ticket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: TicketStatus.CLOSED,
            closedAt: expect.any(Date),
          }),
        }),
      );
      expect(prisma.comment.createMany).toHaveBeenCalledWith({
        data: [
          {
            ticketId: 1,
            content: 'Status changed to CLOSED.',
            isSystem: true,
          },
        ],
      });
    });
  });
});
