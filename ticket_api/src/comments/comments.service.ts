import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role, TicketStatus } from '@prisma/client';
import type { AuthUser } from '../auth/jwt-auth.guard.js';
import { USER_SELECT } from '../common/selects/user-select.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) { }

  private assertTicketAccess(
    ticket: { authorId: number; assignedToId: number | null },
    user: AuthUser,
  ) {
    if (user.role === Role.CLIENT && ticket.authorId !== user.id) {
      throw new ForbiddenException('You do not have access to this ticket');
    }
    if (user.role === Role.TECHNICIAN && ticket.assignedToId !== user.id) {
      throw new ForbiddenException(
        'Technicians can only access comments on assigned tickets',
      );
    }
  }
  private assertReadTicketAccess(
    ticket: { authorId: number; assignedToId: number | null },
    user: AuthUser,
  ) {
    if (user.role === Role.CLIENT && ticket.authorId !== user.id) {
      throw new ForbiddenException('You do not have access to this ticket');
    }
  }

  async findByTicket(ticketId: number, user: AuthUser) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, authorId: true, assignedToId: true },
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket #${ticketId} not found`);
    }
    this.assertReadTicketAccess(ticket, user);

    return this.prisma.comment.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: USER_SELECT } },
    });
  }

  async create(dto: CreateCommentDto, user: AuthUser) {
    const [ticket, author] = await Promise.all([
      this.prisma.ticket.findUnique({
        where: { id: dto.ticketId },
        select: { id: true, status: true, authorId: true, assignedToId: true },
      }),
      this.prisma.user.findUnique({
        where: { id: user.id },
        select: { id: true },
      }),
    ]);

    if (!ticket) {
      throw new NotFoundException(`Ticket #${dto.ticketId} not found`);
    }
    if (!author) {
      throw new NotFoundException(`User #${user.id} not found`);
    }

    this.assertTicketAccess(ticket, user);

    if (
      ticket.status === TicketStatus.CLOSED ||
      ticket.status === TicketStatus.CANCELLED
    ) {
      throw new BadRequestException(
        'Cannot add comments to a closed or cancelled ticket',
      );
    }

    return this.prisma.comment.create({
      data: {
        ticketId: dto.ticketId,
        authorId: user.id,
        content: dto.content.trim(),
        isSystem: false,
      },
      include: { author: { select: USER_SELECT } },
    });
  }

  async remove(id: number) {
    const comment = await this.prisma.comment.findUnique({
      where: { id },
    });
    if (!comment) {
      throw new NotFoundException(`Comment #${id} not found`);
    }
    if (comment.isSystem) {
      throw new BadRequestException('System activity comments cannot be deleted');
    }
    await this.prisma.comment.delete({ where: { id } });
  }
}
