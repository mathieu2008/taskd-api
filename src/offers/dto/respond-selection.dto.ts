import { ApiProperty } from "@nestjs/swagger";
import { IsIn } from "class-validator";

export class RespondSelectionDto {
  @ApiProperty({ enum: ["accepted", "declined"] })
  @IsIn(["accepted", "declined"])
  decision!: "accepted" | "declined";
}