import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString, Length, Min } from "class-validator";

export class CreateOfferDto {
  @ApiProperty({ example: "Refonte du site", minLength: 5, maxLength: 120 })
  @IsString() @Length(5, 120)
  name!: string;

  @ApiProperty({ example: 100000 })
  @IsInt() @Min(1)
  minBudget!: number;

  @ApiProperty({ example: 500000 })
  @IsInt() @Min(1)
  maxBudget!: number;

  @ApiPropertyOptional({ example: "Refonte complète du site vitrine" })
  @IsOptional() @IsString()
  description?: string;
}