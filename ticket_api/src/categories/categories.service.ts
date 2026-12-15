import {
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { TicketStatus, type Category } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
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
    create(dto: CreateCategoryDto): Promise<Category> {
        return this.prisma.category.create({
            data: {
                name: dto.name.trim(),
                description: dto.description?.trim(),
            },
        });
    }
    update(id: number, dto: UpdateCategoryDto): Promise<Category> {
        return this.prisma.category.update({
            where: { id },
            data: {
                name: dto.name?.trim(),
                description: dto.description?.trim()
            }
        })
    }
    async remove(id: number): Promise<void> {
        await this.findOne(id);

        const ticketCount = await this.prisma.ticket.count({
            where: { categoryId: id },
        });
        if (ticketCount > 0) {
            throw new ConflictException('Cannot delete category referenced by tickets');
        }

        await this.prisma.category.delete({ where: { id } });
    }
}
