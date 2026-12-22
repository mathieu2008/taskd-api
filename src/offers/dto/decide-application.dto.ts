import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from "class-validator";

export class DecideApplicationDto {
  @ApiProperty({ enum: ["selected", "rejected"] })
  @IsIn(["selected", "rejected"])
  status!: "selected" | "rejected";

  @ApiPropertyOptional({ example: 100000, description: "Obligatoire pour accepter" })
  @IsOptional() @IsInt() @Min(1)
  agreedAmount?: number;

  @ApiPropertyOptional({ example: "Profil ne correspondant pas", maxLength: 500 })
  @IsOptional() @IsString() @MaxLength(500)
  rejectionReason?: string;
}