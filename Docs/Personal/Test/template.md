# Test Templates (Vitest + Supertest)

## 1. Unit Test Template (`src/<feature>/<feature>.service.spec.ts`)

```ts
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ExampleService } from './example.service.js';

describe('ExampleService', () => {
  let service: ExampleService;
  let prisma: {
    example: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    prisma = {
      example: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    service = new ExampleService(prisma as unknown as PrismaService);
  });

  describe('methodName', () => {
    it('does the expected thing on valid input', async () => {
      prisma.example.findUnique.mockResolvedValue({ id: 1 });

      const result = await service.findOne(1);

      expect(result).toEqual({ id: 1 });
      expect(prisma.example.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('throws NotFoundException when record is missing', async () => {
      prisma.example.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
```

## 2. E2E Test Template (`test/<feature>.e2e-spec.ts`)

```ts
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaExceptionFilter } from '../src/common/filters/prisma-exception.filter.js';

describe('Example (e2e)', () => {
  let app: INestApplication<App>;
  let token: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new PrismaExceptionFilter());
    await app.init();

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'client', password: '123' })
      .expect(200);
    token = loginRes.body.accessToken;
  });

  afterAll(async () => {
    // Delete any rows created during the test here
    await app.close();
  });

  it('rejects unauthenticated requests with 401', () => {
    return request(app.getHttpServer())
      .get('/api/example')
      .expect(401);
  });

  it('returns 200 with a valid Bearer token', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/example')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toBeDefined();
  });

  it('creates a resource with 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/example')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'test-item' })
      .expect(201);

    expect(res.body.id).toBeDefined();
  });
});
```
