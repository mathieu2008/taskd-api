import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseFilters, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, JwtAuthGuard, userId } from './quiz.deps';
import type { AuthUser } from './quiz.deps';
import { AnswerDto, SaveQuizDto, StartAttemptDto } from './quiz.dto';
import { QuizErrorFilter } from './quiz.errors';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizzesService } from './quizzes.service';


@ApiTags('quizzes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@UseFilters(QuizErrorFilter)
@Controller()
export class QuizzesController {
  constructor(
    private readonly quizzes: QuizzesService,
    private readonly attempts: QuizAttemptsService,
  ) {}

  @Put('tasks/:taskId/quiz')
  save(@Param('taskId', ParseUUIDPipe) taskId: string, @Body() dto: SaveQuizDto,
       @CurrentUser() user: AuthUser) {
    return this.quizzes.save(taskId, userId(user), dto);
  }

  @Get('tasks/:taskId/quiz')
  get(@Param('taskId', ParseUUIDPipe) taskId: string, @CurrentUser() user: AuthUser) {
    return this.quizzes.get(taskId, userId(user));
  }

  @Delete('tasks/:taskId/quiz')
  @HttpCode(204)
  remove(@Param('taskId', ParseUUIDPipe) taskId: string, @CurrentUser() user: AuthUser) {
    return this.quizzes.remove(taskId, userId(user));
  }

  @Post('tasks/:taskId/applications/:collaboratorId/quiz-invitations')
  invite(@Param('taskId', ParseUUIDPipe) taskId: string,
         @Param('collaboratorId', ParseUUIDPipe) collaboratorId: string,
         @CurrentUser() user: AuthUser) {
    return this.quizzes.invite(taskId, collaboratorId, userId(user));
  }

  @Post('tasks/:taskId/quiz/attempts')
  start(@Param('taskId', ParseUUIDPipe) taskId: string, @Body() dto: StartAttemptDto,
        @CurrentUser() user: AuthUser) {
    return this.attempts.start(taskId, userId(user), dto.motivationMessage);
  }

  @Get('quiz-attempts/:attemptId')
  state(@Param('attemptId', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.attempts.state(id, userId(user));
  }

  @Post('quiz-attempts/:attemptId/answers')
  answer(@Param('attemptId', ParseUUIDPipe) id: string, @Body() dto: AnswerDto,
         @CurrentUser() user: AuthUser) {
    return this.attempts.answer(id, userId(user), dto.questionId, dto.optionId);
  }

  @Get('users/me/quizzes')
  mine(@CurrentUser() user: AuthUser) {
    return this.attempts.mine(userId(user));
  }
}
