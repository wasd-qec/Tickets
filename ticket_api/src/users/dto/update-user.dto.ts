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
    @IsString()
    @IsNotEmpty()
    @MinLength(3)
    @MaxLength(50)
    @IsOptional()
    @Matches(/^[a-zA-Z0-9_]+$/)
    username?: string;

    @IsString()
    @IsOptional()
    @MinLength(6)
    @MaxLength(100)
    password?: string;

    @IsEnum(Role)
    @IsOptional()
    role?: Role;
}