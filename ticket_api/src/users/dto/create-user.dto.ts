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

export class CreateUserDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(3)
    @MaxLength(50)
    @Matches(/^[a-zA-Z0-9_]+$/)
    username: string;

    @IsString()
    @MinLength(6)
    @MaxLength(100)
    password: string;

    @IsOptional()
    @IsEnum(Role)
    role?: Role;
}