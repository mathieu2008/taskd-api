import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SkillsService } from "./skills.service";

@ApiTags("skills")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("skills")
export class SkillsController {
  constructor(private readonly skillsService: SkillsService) {}

  @Get()
  @ApiOkResponse({ description: "Référentiel des compétences" })
  list() {
    return this.skillsService.list();
  }
}