import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { TicketQueryDto } from './dto/ticket-query.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';

const USER_SELECT = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
} as const;

const TICKET_INCLUDE = {
  category: true,
  author: { select: USER_SELECT },
  assignedTo: { select: USER_SELECT },
} as const;

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: TicketQueryDto) {
    const search = query.search?.trim();
    const where: Prisma.TicketWhereInput = {
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.priority !== undefined ? { priority: query.priority } : {}),
      ...(query.categoryId !== undefined
        ? { categoryId: query.categoryId }
        : {}),
      ...(query.authorId !== undefined ? { authorId: query.authorId } : {}),
      ...(query.assignedToId !== undefined
        ? { assignedToId: query.assignedToId }
        : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const hasPagination =
      query.page !== undefined || query.limit !== undefined;
    const limit = query.limit ?? 10;
    const page = query.page ?? 1;

    return this.prisma.ticket.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: TICKET_INCLUDE,
      ...(hasPagination ? { skip: (page - 1) * limit, take: limit } : {}),
    });
  }

  async findOne(id: number) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: TICKET_INCLUDE,
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket #${id} not found`);
    }
    return ticket;
  }

  async create(dto: CreateTicketDto) {
    const [category, author] = await Promise.all([
      this.prisma.category.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      }),
      this.prisma.user.findUnique({
        where: { id: dto.authorId },
        select: { id: true },
      }),
    ]);

    if (!category) {
      throw new NotFoundException(`Category #${dto.categoryId} not found`);
    }
    if (!author) {
      throw new NotFoundException(`User #${dto.authorId} not found`);
    }

    return this.prisma.ticket.create({
      data: {
        title: dto.title.trim(),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        categoryId: dto.categoryId,
        authorId: dto.authorId,
      },
      include: TICKET_INCLUDE,
    });
  }

  async update(id: number, dto: UpdateTicketDto) {
    const existing = await this.findOne(id);
    const systemMessages: string[] = [];

    if (
      dto.categoryId !== undefined &&
      dto.categoryId !== existing.categoryId
    ) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
        select: { id: true, name: true },
      });
      if (!category) {
        throw new NotFoundException(`Category #${dto.categoryId} not found`);
      }
      systemMessages.push(`Category changed to ${category.name}.`);
    }

    if (
      dto.assignedToId !== undefined &&
      dto.assignedToId !== existing.assignedToId
    ) {
      if (dto.assignedToId === null) {
        systemMessages.push('Ticket unassigned.');
      } else {
        const assignee = await this.prisma.user.findUnique({
          where: { id: dto.assignedToId },
          select: { id: true, username: true },
        });
        if (!assignee) {
          throw new NotFoundException(`User #${dto.assignedToId} not found`);
        }
        systemMessages.push(`Ticket assigned to ${assignee.username}.`);
      }
    }

    if (dto.priority !== undefined && dto.priority !== existing.priority) {
      systemMessages.push(`Priority changed to ${dto.priority}.`);
    }

    let closedAtUpdate: { closedAt: Date | null } | undefined;
    if (dto.status !== undefined && dto.status !== existing.status) {
      systemMessages.push(`Status changed to ${dto.status}.`);
      if (
        dto.status === TicketStatus.CLOSED ||
        dto.status === TicketStatus.CANCELLED
      ) {
        closedAtUpdate = { closedAt: new Date() };
      } else if (existing.closedAt !== null) {
        closedAtUpdate = { closedAt: null };
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description }
            : {}),
          ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.categoryId !== undefined
            ? { categoryId: dto.categoryId }
            : {}),
          ...(dto.assignedToId !== undefined
            ? { assignedToId: dto.assignedToId }
            : {}),
          ...closedAtUpdate,
        },
        include: TICKET_INCLUDE,
      });

      if (systemMessages.length > 0) {
        await tx.comment.createMany({
          data: systemMessages.map((content) => ({
            ticketId: id,
            content,
            isSystem: true,
          })),
        });
      }

      return updated;
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.ticket.delete({ where: { id } });
  }
}
