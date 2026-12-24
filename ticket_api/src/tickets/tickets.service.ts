import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role, TicketStatus } from '@prisma/client';
import type { AuthUser } from '../auth/jwt-auth.guard.js';
import { USER_SELECT } from '../common/selects/user-select.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { TicketQueryDto } from './dto/ticket-query.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';

const TICKET_INCLUDE = {
  category: true,
  author: { select: USER_SELECT },
  assignedTo: { select: USER_SELECT },
} as const;

const GROUP_STATUSES: Record<'ACTIVE' | 'COMPLETED', TicketStatus[]> = {
  ACTIVE: [
    TicketStatus.OPEN,
    TicketStatus.IN_PROGRESS,
    TicketStatus.RESOLVED,
  ],
  COMPLETED: [TicketStatus.CLOSED, TicketStatus.CANCELLED],
};

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) { }

  async findAll(query: TicketQueryDto, user: AuthUser) {
    const search = query.search?.trim();
    const authorId =
      user.role === Role.CLIENT ? user.id : query.authorId;
    const where: Prisma.TicketWhereInput = {
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.group !== undefined
        ? { AND: [{ status: { in: GROUP_STATUSES[query.group] } }] }
        : {}),
      ...(query.priority !== undefined ? { priority: query.priority } : {}),
      ...(query.categoryId !== undefined
        ? { categoryId: query.categoryId }
        : {}),
      ...(authorId !== undefined ? { authorId } : {}),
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

    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 100, 100);
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        include: TICKET_INCLUDE,
        skip,
        take: limit,
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async findOne(id: number, user?: AuthUser) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: TICKET_INCLUDE,
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket #${id} not found`);
    }
    if (user?.role === Role.CLIENT && ticket.authorId !== user.id) {
      throw new ForbiddenException('You do not have access to this ticket');
    }
    return ticket;
  }

  async create(dto: CreateTicketDto, user: AuthUser) {
    const [category, author] = await Promise.all([
      this.prisma.category.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      }),
      this.prisma.user.findUnique({
        where: { id: user.id },
        select: { id: true },
      }),
    ]);

    if (!category) {
      throw new NotFoundException(`Category #${dto.categoryId} not found`);
    }
    if (!author) {
      throw new NotFoundException(`User #${user.id} not found`);
    }

    return this.prisma.ticket.create({
      data: {
        title: dto.title.trim(),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        categoryId: dto.categoryId,
        authorId: user.id,
      },
      include: TICKET_INCLUDE,
    });
  }

  async update(id: number, dto: UpdateTicketDto, user: AuthUser) {
    const existing = await this.findOne(id, user);

    if (user.role === Role.CLIENT) {
      const onlyCancelling =
        dto.status === TicketStatus.CANCELLED &&
        dto.title === undefined &&
        dto.description === undefined &&
        dto.priority === undefined &&
        dto.categoryId === undefined &&
        dto.assignedToId === undefined;
      if (existing.status !== TicketStatus.OPEN || !onlyCancelling) {
        throw new ForbiddenException(
          'Clients can only cancel their own OPEN tickets',
        );
      }
    } else if (user.role === Role.TECHNICIAN) {
      if (
        existing.assignedToId !== null &&
        existing.assignedToId !== user.id
      ) {
        throw new ForbiddenException(
          'Ticket is assigned to another technician',
        );
      }
      if (dto.assignedToId !== undefined && dto.assignedToId !== user.id) {
        throw new ForbiddenException(
          'Technicians can only claim tickets for themselves',
        );
      }
    }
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
