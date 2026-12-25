import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
    };
    service = new UsersService(prisma as unknown as PrismaService);
  });

  describe('remove', () => {
    it('throws BadRequestException on self-deletion', async () => {
      await expect(service.remove(5, 5)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.user.delete).not.toHaveBeenCalled();
    });

    it('deletes another existing user cleanly', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 2, username: 'client2' });

      await service.remove(2, 5);

      expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 2 } });
    });
  });
});
