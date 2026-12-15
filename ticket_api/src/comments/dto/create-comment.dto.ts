import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateCommentDto {
  @IsInt()
  @Min(1)
  ticketId: number;

  @IsInt()
  @Min(1)
  authorId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  content: string;
}
