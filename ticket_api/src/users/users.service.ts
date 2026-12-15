import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { Role, type User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { USER_SELECT } from '../common/selects/user-select.js';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) { }

    findMany() {
        return this.prisma.user.findMany({
            orderBy: { id: 'asc' },
            select: USER_SELECT,
        });
    }

    async findOne(id: number) {
        const user = await this.prisma.user.findUnique({
            where: { id },
            select: USER_SELECT,
        });
        if (!user) {
            throw new NotFoundException(`User #${id} not found`);
        }
        return user;
    }
    async create(dto: CreateUserDto) {
        const passwordHash = await bcrypt.hash(dto.password, 10);
        return this.prisma.user.create({
            data: {
                username: dto.username.trim(),
                passwordHash,
                role: dto.role,
            },
            select: USER_SELECT,
        });
    }
    async update(id: number, dto: UpdateUserDto) {
        await this.findOne(id)
        return this.prisma.user.update({
            where: { id },
            data: {
                username: dto.username?.trim(),
                role: dto.role,
            },
            select: USER_SELECT,
        });

    }
    async remove(id: number, currentUserId: number): Promise<void> {
        if (id === currentUserId) {
            throw new BadRequestException('Cannot delete your own account');
        }
        await this.findOne(id);
        await this.prisma.user.delete({ where: { id } });
    }
}