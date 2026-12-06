import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JobProfileDto } from './dto/job-profile.dto';
import { JobProfilesService } from './job-profiles.service';

type Authed = { user: { sub: string } };

@ApiTags('job-profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users/me/job-profiles')
export class JobProfilesController {
  constructor(private readonly service: JobProfilesService) {}

  @Get()
  list(@Req() req: Authed) {
    return this.service.list(req.user.sub);
  }

  @Post()
  add(@Body() dto: JobProfileDto, @Req() req: Authed) {
    return this.service.add(req.user.sub, dto.title);
  }

  @Patch(':id')
  rename(@Param('id', ParseUUIDPipe) id: string, @Body() dto: JobProfileDto, @Req() req: Authed) {
    return this.service.rename(req.user.sub, id, dto.title);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: Authed) {
    return this.service.remove(req.user.sub, id);
  }
}