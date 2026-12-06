import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export const OFFER_STATUSES = ["waiting", "in_progress", "finished"] as const;

export class ListOffersQuery {
  @ApiPropertyOptional({ description: "Recherche dans le nom et la description (2 caractères minimum)" })
  @IsOptional() @IsString()
  q?: string;

  @ApiPropertyOptional({ enum: OFFER_STATUSES })
  @IsOptional() @IsIn(OFFER_STATUSES)
  status?: (typeof OFFER_STATUSES)[number];

  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 5, maximum: 50 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  pageSize?: number;
}