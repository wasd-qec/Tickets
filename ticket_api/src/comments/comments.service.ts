import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';

const USER_SELECT = {
  id: true,
  username: true,
  role: true,
  createdAt: true,
} as const;

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByTicket(ticketId: number) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true },
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket #${ticketId} not found`);
    }

    return this.prisma.comment.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'asc' },
      include: { author: { select: USER_SELECT } },
    });
  }

  async create(dto: CreateCommentDto) {
    const [ticket, author] = await Promise.all([
      this.prisma.ticket.findUnique({
        where: { id: dto.ticketId },
        select: { id: true, status: true },
      }),
      this.prisma.user.findUnique({
        where: { id: dto.authorId },
        select: { id: true },
      }),
    ]);

    if (!ticket) {
      throw new NotFoundException(`Ticket #${dto.ticketId} not found`);
    }
    if (!author) {
      throw new NotFoundException(`User #${dto.authorId} not found`);
    }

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
        authorId: dto.authorId,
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
