import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthenticatedUser } from "../auth/current-user.decorator.js";
import { ListOpenTasksQuery } from "./dto/list-open-tasks.query.js";
import { OpenTasksService } from "./open-tasks.service.js";

@ApiTags("tasks")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("tasks")
export class OpenTasksController {
  constructor(private readonly openTasks: OpenTasksService) {}

  @Get()
  @ApiOkResponse({ description: "Tâches ouvertes, paginées" })
  list(@Query() query: ListOpenTasksQuery) {
    return this.openTasks.list(query);
  }

  @Get(":taskId")
  @ApiOkResponse({ description: "Détail d'une tâche ouverte" })
  get(@Param("taskId", ParseUUIDPipe) taskId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.openTasks.get(taskId, user.sub);
  }
}