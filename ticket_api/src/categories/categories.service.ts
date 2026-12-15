import {
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { TicketStatus, type Category } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
const CATEGORY_INCLUDE = {
    _count: {
        select: {
            tickets: {
                where: {
                    status: {
                        notIn: [TicketStatus.CLOSED, TicketStatus.CANCELLED],
                    },
                },
            },
        },
    },
};
@Injectable()
export class CategoriesService {
    constructor(private readonly prisma: PrismaService) { }

    findAll() {
        return this.prisma.category.findMany({
            orderBy: { id: 'asc' },
            include: CATEGORY_INCLUDE,
        });
    }

    async findOne(id: number) {
        const category = await this.prisma.category.findUnique({
            where: { id },
            include: CATEGORY_INCLUDE,
        });
        if (!category) {
            throw new NotFoundException(`Category #${id} not found`);
        }
        return category;
    }
}
