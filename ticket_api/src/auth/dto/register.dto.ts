import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'alice_01', minLength: 3, maxLength: 25 })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(25)
  @Matches(/^[a-zA-Z0-9_]+$/)
  username: string;

  @ApiProperty({ example: 'secret123', minLength: 6, maxLength: 25 })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(25)
  password: string;
}
