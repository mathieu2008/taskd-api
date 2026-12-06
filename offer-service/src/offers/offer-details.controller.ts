import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthenticatedUser } from "../auth/current-user.decorator.js";
import { ListCandidatesQuery } from "./dto/list-candidates.query.js";
import { OfferDetailsService } from "./offer-details.service.js";

@ApiTags("offers")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("offers")
export class OfferDetailsController {
  constructor(private readonly details: OfferDetailsService) {}

  @Get(":offerId")
  @ApiOkResponse({ description: "Détail d'une de mes offres" })
  getOffer(
    @Param("offerId", ParseUUIDPipe) offerId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.details.getOffer(user.sub, offerId);
  }

  @Get(":offerId/tasks/:taskId/applications")
  @ApiOkResponse({ description: "Candidats d'une tâche, triés par score puis par date" })
  listCandidates(
    @Param("offerId", ParseUUIDPipe) offerId: string,
    @Param("taskId", ParseUUIDPipe) taskId: string,
    @Query() query: ListCandidatesQuery,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.details.listCandidates(user.sub, offerId, taskId, query.includeRejected ?? false);
  }
}