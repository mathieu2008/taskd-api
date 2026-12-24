import { Module } from '@nestjs/common';
import { AUTH_IMPORTS } from './quiz.deps';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizExpiryJob } from './quiz-expiry.job';
import { QuizzesController } from './quizzes.controller';
import { QuizzesRepository } from './quizzes.repository';
import { QuizzesService } from './quizzes.service';

@Module({
  imports: [...AUTH_IMPORTS],
  controllers: [QuizzesController],
  providers: [QuizzesService, QuizAttemptsService, QuizzesRepository, QuizExpiryJob],
  exports: [QuizzesService],
})
export class QuizzesModule {}
