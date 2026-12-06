import { Controller, Get, Param, ParseUUIDPipe, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PublicProfileQuery } from './dto/public-profile.query';
import { PublicProfileService } from './public-profile.service';

@ApiTags('profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class PublicProfileController {
  constructor(private readonly service: PublicProfileService) {}

  @Get(':userId/profile')
  get(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query() query: PublicProfileQuery,
    @Req() req: { user: { sub: string } },
  ) {
    return this.service.get(req.user.sub, userId, query.taskId);
  }
}