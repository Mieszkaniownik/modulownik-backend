import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";

export class CreateChatDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsBoolean()
  isGroup?: boolean;

  @IsArray()
  @IsString({ each: true })
  participantIds: string[];
}

export class SendMessageDto {
  @IsString()
  chatId: string;

  @IsString()
  @MaxLength(5000)
  content: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class MarkReadDto {
  @IsString()
  chatId: string;
}
