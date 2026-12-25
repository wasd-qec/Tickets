import { ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    MinLength,
} from 'class-validator';

export class UpdateUserDto {
    @ApiPropertyOptional({ example: 'tech_alex', minLength: 3, maxLength: 50 })
    @IsString()
    @IsNotEmpty()
    @MinLength(3)
    @MaxLength(50)
    @IsOptional()
    @Matches(/^[a-zA-Z0-9_]+$/)
    username?: string;

    @ApiPropertyOptional({ example: 'newsecret123', minLength: 6, maxLength: 100 })
    @IsString()
    @IsOptional()
    @MinLength(6)
    @MaxLength(100)
    password?: string;

    @ApiPropertyOptional({ enum: Role, example: Role.TECHNICIAN })
    @IsEnum(Role)
    @IsOptional()
    role?: Role;
}