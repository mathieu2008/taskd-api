import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString,
  IsIn, IsInt, IsOptional, IsString, IsUUID, Length, Min,
} from "class-validator";

export class CreateTaskDto {
  @ApiProperty({ example: "Maquette des écrans" }) @IsString() @Length(5, 120)
  name!: string;

  @ApiProperty({ example: "Concevoir les maquettes des écrans principaux du site vitrine." })
  @IsString() @Length(30, 5000)
  description!: string;

  @ApiProperty({ example: "2027-01-15" }) @IsDateString()
  deadline!: string;

  @ApiProperty({ example: 50000 }) @IsInt() @Min(1)
  minBudget!: number;

  @ApiProperty({ example: 150000 }) @IsInt() @Min(1)
  maxBudget!: number;

  @ApiProperty({ enum: ["beginner", "intermediate", "confirmed", "expert"] })
  @IsIn(["beginner", "intermediate", "confirmed", "expert"])
  requiredLevel!: string;

  @ApiPropertyOptional({ example: 1, default: 1 }) @IsOptional() @IsInt() @Min(1)
  placesCount?: number;

  @ApiProperty({ type: [String], description: "1 à 8 identifiants de compétences" })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(8) @IsUUID("all", { each: true })
  skillIds!: string[];

  @ApiPropertyOptional({ default: false, description: "true = publier tout de suite" })
  @IsOptional() @IsBoolean()
  publish?: boolean;
}