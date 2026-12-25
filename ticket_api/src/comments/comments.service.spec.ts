import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Role, TicketStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CommentsService } from './comments.service.js';

describe('CommentsService', () => {
  let service: CommentsService;
  let prisma: {
    ticket: { findUnique: ReturnType<typeof vi.fn> };
    user: { findUnique: ReturnType<typeof vi.fn> };
    comment: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  const clientUser = { id: 1, username: 'client', role: Role.CLIENT };
  const otherClient = { id: 2, username: 'client2', role: Role.CLIENT };

  beforeEach(() => {
    prisma = {
      ticket: { findUnique: vi.fn() },
      user: { findUnique: vi.fn() },
      comment: {
        create: vi.fn(),
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
    };
    service = new CommentsService(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('rejects comments on CLOSED or CANCELLED tickets', async () => {
      prisma.ticket.findUnique.mockResolvedValue({
        id: 1,
        status: TicketStatus.CLOSED,
        authorId: clientUser.id,
        assignedToId: null,
      });
      prisma.user.findUnique.mockResolvedValue({ id: clientUser.id });

      await expect(
        service.create({ ticketId: 1, content: 'Still broken?' }, clientUser),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects CLIENT commenting on another client ticket', async () => {
      prisma.ticket.findUnique.mockResolvedValue({
        id: 1,
        status: TicketStatus.OPEN,
        authorId: clientUser.id,
        assignedToId: null,
      });
      prisma.user.findUnique.mockResolvedValue({ id: otherClient.id });

      await expect(
        service.create({ ticketId: 1, content: 'Hi' }, otherClient),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('rejects deleting system activity comments', async () => {
      prisma.comment.findUnique.mockResolvedValue({
        id: 10,
        isSystem: true,
      });

      await expect(service.remove(10)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.comment.delete).not.toHaveBeenCalled();
    });
  });
});
