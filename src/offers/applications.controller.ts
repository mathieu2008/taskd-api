import { Body, Controller, Param, ParseUUIDPipe, Post, UseGuards, Patch, HttpCode, UseFilters } from "@nestjs/common";
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/current-user.decorator';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ApplicationsService } from './applications.service';
import { DecideApplicationDto } from './dto/decide-application.dto';
import { RespondSelectionDto } from "./dto/respond-selection.dto";
import { NoQuizGuard } from '../quizzes/quiz.guard';
import { QuizErrorFilter } from '../quizzes/quiz.errors';

@ApiTags("applications")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("tasks/:taskId/applications")
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Post()
  @ApiCreatedResponse({ description: "Candidature envoyée" })
  @UseGuards(NoQuizGuard)
  @UseFilters(QuizErrorFilter)
  apply(
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Body() dto: CreateApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.applicationsService.apply(taskId, user.sub, dto.motivationMessage);
  }

  @Post("me/response")
  @HttpCode(200)
  @ApiOkResponse({ description: "Réponse à la sélection enregistrée" })
  respond(
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Body() dto: RespondSelectionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.applicationsService.respond(taskId, user.sub, dto.decision);
  }

  @Post("me/withdrawal")
  @HttpCode(200)
  @ApiOkResponse({ description: "Candidature retirée" })
  withdraw(
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.applicationsService.withdraw(taskId, user.sub);
  }

  @Patch(":collaboratorId")
  @ApiOkResponse({ description: "Décision enregistrée" })
  decide(
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Param("collaboratorId", ParseUUIDPipe) collaboratorId: string,
    @Body() dto: DecideApplicationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.applicationsService.decide(taskId, collaboratorId, user.sub, dto);
  }
}