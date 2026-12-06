import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export class ListOpenTasksQuery {
  @ApiPropertyOptional({ description: "Recherche (2 caractères minimum)" })
  @IsOptional() @IsString()
  q?: string;

  @ApiPropertyOptional({ description: "Identifiants de compétences séparés par des virgules" })
  @IsOptional() @IsString()
  skillIds?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10, maximum: 50 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  pageSize?: number;
}