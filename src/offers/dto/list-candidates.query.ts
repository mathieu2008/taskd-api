import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsBoolean, IsOptional } from "class-validator";

export class ListCandidatesQuery {
  @ApiPropertyOptional({ default: false, description: "Afficher aussi les candidatures refusées" })
  @IsOptional()
  @Transform(({ value }) => value === true || value === "true")
  @IsBoolean()
  includeRejected?: boolean;
}