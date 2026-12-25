import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: {
    category: {
      findUnique: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
    ticket: {
      count: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    prisma = {
      category: {
        findUnique: vi.fn(),
        delete: vi.fn(),
      },
      ticket: {
        count: vi.fn(),
      },
    };
    service = new CategoriesService(prisma as unknown as PrismaService);
  });

  describe('remove', () => {
    it('throws ConflictException when tickets still reference the category', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Network' });
      prisma.ticket.count.mockResolvedValue(2);

      await expect(service.remove(1)).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('deletes the category when no tickets reference it', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: 1, name: 'Unused' });
      prisma.ticket.count.mockResolvedValue(0);

      await service.remove(1);

      expect(prisma.category.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
