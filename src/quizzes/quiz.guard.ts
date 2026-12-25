import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { QuizzesService } from './quizzes.service';

@Injectable()
export class NoQuizGuard implements CanActivate {
  constructor(private readonly quizzes: QuizzesService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { taskId } = context.switchToHttp().getRequest().params;
    if (/^[0-9a-f-]{36}$/i.test(taskId)) await this.quizzes.assertNoQuiz(taskId);
    return true;
  }
}