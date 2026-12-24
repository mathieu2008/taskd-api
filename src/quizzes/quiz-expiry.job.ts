import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { QuizAttemptsService } from './quiz-attempts.service';
import { QuizzesRepository } from './quizzes.repository';

@Injectable()
export class QuizExpiryJob {
  private readonly logger = new Logger(QuizExpiryJob.name);
  constructor(
    private readonly repo: QuizzesRepository,
    private readonly attempts: QuizAttemptsService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async closeExpired() {
    try {
      for (const id of await this.repo.expiredAttemptIds()) await this.attempts.finalize(id);
    } catch (error) {
      this.logger.error('Fermeture des quiz expirés impossible', error as Error);
    }
  }
}
