import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength } from "class-validator";

export class CreateApplicationDto {
  @ApiPropertyOptional({ example: "Disponible dès lundi.", maxLength: 1000 })
  @IsOptional() @IsString() @MaxLength(1000)
  motivationMessage?: string;
}