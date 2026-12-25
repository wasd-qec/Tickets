import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
    };
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prisma = {
      user: {
        create: vi.fn(),
        findUnique: vi.fn(),
      },
    };
    jwtService = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
    };
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwtService as unknown as JwtService,
    );
  });

  describe('register', () => {
    it('hashes the password, forces Role.CLIENT, and returns accessToken and user', async () => {
      const createdUser = {
        id: 1,
        username: 'alice_01',
        role: Role.CLIENT,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
      };
      prisma.user.create.mockResolvedValue(createdUser);

      const result = await service.register({
        username: 'alice_01',
        password: 'secret123',
      });

      const call = prisma.user.create.mock.calls[0][0];
      expect(call.data.username).toBe('alice_01');
      expect(call.data.role).toBe(Role.CLIENT);
      expect(call.data.passwordHash).not.toBe('secret123');
      expect(await bcrypt.compare('secret123', call.data.passwordHash)).toBe(true);
      expect(result).toEqual({
        accessToken: 'signed-jwt-token',
        user: createdUser,
      });
    });
  });

  describe('login', () => {
    it('returns accessToken and safe user for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('secret123', 10);
      const createdAt = new Date('2026-12-01T00:00:00.000Z');
      prisma.user.findUnique.mockResolvedValue({
        id: 2,
        username: 'bob',
        passwordHash,
        role: Role.TECHNICIAN,
        createdAt,
      });

      const result = await service.login({
        username: 'bob',
        password: 'secret123',
      });

      expect(result).toEqual({
        accessToken: 'signed-jwt-token',
        user: {
          id: 2,
          username: 'bob',
          role: Role.TECHNICIAN,
          createdAt,
        },
      });
    });

    it('throws UnauthorizedException for unknown username', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ username: 'nobody', password: 'secret123' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const passwordHash = await bcrypt.hash('secret123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 2,
        username: 'bob',
        passwordHash,
        role: Role.CLIENT,
        createdAt: new Date(),
      });

      await expect(
        service.login({ username: 'bob', password: 'wrongpassword' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('me', () => {
    it('returns the safe user when found', async () => {
      const user = {
        id: 1,
        username: 'alice',
        role: Role.CLIENT,
        createdAt: new Date(),
      };
      prisma.user.findUnique.mockResolvedValue(user);

      await expect(service.me(1)).resolves.toEqual(user);
    });

    it('throws NotFoundException when user does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.me(999)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
