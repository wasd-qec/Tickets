import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp } from './test-app.js';

describe('Auth, Roles, Tickets & Comments (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  const runId = String(Date.now()).slice(-6);
  const clientAName = `e2e_${runId}_a`;
  const clientBName = `e2e_${runId}_b`;
  const password = 'password123';
  const categoryName = `E2E_Cat_${runId}`;
  const unusedCategoryName = `E2E_Unused_${runId}`;
  const searchKeyword = `E2EKey${runId}`;

  let clientAToken = '';
  let clientBToken = '';
  let adminToken = '';
  let techToken = '';

  let categoryId = 0;
  let ticketAId = 0;
  let ticketBId = 0;
  let systemCommentId = 0;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);

    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'admin', password: '123' })
      .expect(200);
    adminToken = adminLogin.body.accessToken;

    const techLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 'tech', password: '123' })
      .expect(200);
    techToken = techLogin.body.accessToken;
  });

  afterAll(async () => {
    await prisma.ticket.deleteMany({
      where: { title: { contains: searchKeyword } },
    });
    await prisma.category.deleteMany({
      where: { name: { in: [categoryName, unusedCategoryName] } },
    });
    await prisma.user.deleteMany({
      where: { username: { in: [clientAName, clientBName] } },
    });
    await app.close();
  });

  describe('Auth flow', () => {
    it('registers Client A and Client B with 201', async () => {
      const resA = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: clientAName, password })
        .expect(201);
      expect(resA.body.accessToken).toBeDefined();
      expect(resA.body.user.role).toBe('CLIENT');
      clientAToken = resA.body.accessToken;

      const resB = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: clientBName, password })
        .expect(201);
      clientBToken = resB.body.accessToken;
    });

    it('rejects duplicate username with 409', () => {
      return request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: clientAName, password })
        .expect(409);
    });

    it('rejects short password with 400', () => {
      return request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ username: `short_${runId}`, password: '123' })
        .expect(400);
    });

    it('logs in with valid credentials (200) and rejects wrong password (401)', async () => {
      const ok = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ username: clientAName, password })
        .expect(200);
      expect(ok.body.accessToken).toBeDefined();

      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ username: clientAName, password: 'wrongpassword' })
        .expect(401);
    });

    it('returns current user on GET /api/auth/me (200) and rejects missing token (401)', async () => {
      await request(app.getHttpServer()).get('/api/auth/me').expect(401);

      const me = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${clientAToken}`)
        .expect(200);
      expect(me.body.username).toBe(clientAName);
    });
  });

  describe('Role & ownership authorization', () => {
    it('restricts GET /api/users to ADMIN', async () => {
      await request(app.getHttpServer())
        .get('/api/users')
        .set('Authorization', `Bearer ${clientAToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/users')
        .set('Authorization', `Bearer ${techToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('restricts category mutations to ADMIN and deletes unused category with 204', async () => {
      await request(app.getHttpServer())
        .post('/api/categories')
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({ name: categoryName })
        .expect(403);

      const catRes = await request(app.getHttpServer())
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: categoryName, description: 'E2E test category' })
        .expect(201);
      categoryId = catRes.body.id;

      const unusedRes = await request(app.getHttpServer())
        .post('/api/categories')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: unusedCategoryName })
        .expect(201);

      await request(app.getHttpServer())
        .delete(`/api/categories/${unusedRes.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);
    });

    it('creates tickets and enforces CLIENT ownership on GET and PATCH', async () => {
      const resA = await request(app.getHttpServer())
        .post('/api/tickets')
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({
          title: `Ticket A ${searchKeyword}`,
          description: 'First ticket',
          priority: 'HIGH',
          categoryId,
        })
        .expect(201);
      ticketAId = resA.body.id;

      const resB = await request(app.getHttpServer())
        .post('/api/tickets')
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({
          title: `Ticket B ${searchKeyword}`,
          description: 'Second ticket',
          priority: 'MEDIUM',
          categoryId,
        })
        .expect(201);
      ticketBId = resB.body.id;

      await request(app.getHttpServer())
        .get(`/api/tickets/${ticketAId}`)
        .set('Authorization', `Bearer ${clientBToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/tickets/${ticketAId}`)
        .set('Authorization', `Bearer ${clientBToken}`)
        .send({ status: 'CANCELLED' })
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/tickets/${ticketAId}`)
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({ priority: 'LOW' })
        .expect(403);
    });
  });

  describe('Search, filter, and pagination', () => {
    it('filters by search keyword and priority with limit=10', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/tickets?search=${searchKeyword}&priority=HIGH&page=1&limit=10`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].id).toBe(ticketAId);
      expect(res.body.limit).toBe(10);
      expect(res.body.total).toBe(1);
    });
  });

  describe('Comments & ticket lifecycle', () => {
    it('allows commenting on active ticket (201), blocks on CLOSED/CANCELLED (400), and blocks deleting system comments (400)', async () => {
      await request(app.getHttpServer())
        .post('/api/comments')
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({ ticketId: ticketAId, content: 'Active comment' })
        .expect(201);

      await request(app.getHttpServer())
        .patch(`/api/tickets/${ticketAId}`)
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({ status: 'CANCELLED' })
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/comments')
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({ ticketId: ticketAId, content: 'After cancel' })
        .expect(400);

      const commentsRes = await request(app.getHttpServer())
        .get(`/api/comments?ticketId=${ticketAId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      const sysComment = commentsRes.body.find(
        (c: { isSystem: boolean }) => c.isSystem,
      );
      expect(sysComment).toBeDefined();
      systemCommentId = sysComment.id;

      await request(app.getHttpServer())
        .delete(`/api/comments/${systemCommentId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);

      await request(app.getHttpServer())
        .patch(`/api/tickets/${ticketBId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);

      await request(app.getHttpServer())
        .patch(`/api/tickets/${ticketBId}`)
        .set('Authorization', `Bearer ${clientAToken}`)
        .send({ status: 'CANCELLED' })
        .expect(403);
    });
  });
});
