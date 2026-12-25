/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest';
import { QuizErrorFilter, notFound } from './quiz.errors';
import { QuizExpiryJob } from './quiz-expiry.job';
import { QuizzesController } from './quizzes.controller';
import { QuizzesModule } from './quizzes.module';

describe('US-23 — Quiz routes', () => {
  it('Given each route, When called, Then it delegates to a service', async () => {
    const spy = vi.fn();
    const quizzes: any = { save: spy, get: spy, remove: spy, invite: spy };
    const attempts: any = { start: spy, state: spy, answer: spy, mine: spy };
    const controller = new QuizzesController(quizzes, attempts);
    const user = { sub: 'u' };

    controller.save('t', { questions: [] }, user);
    controller.get('t', user);
    controller.remove('t', user);
    controller.invite('t', 'c', user);
    controller.start('t', {}, user);
    controller.state('a', user);
    controller.answer('a', { questionId: 'q', optionId: 'o' }, user);
    controller.mine(user);

    expect(spy).toHaveBeenCalledTimes(8);
  });

  it('Given a quiz error, When filtered, Then its status is sent', () => {
   
    const status = vi.fn().mockReturnValue({ json: vi.fn() });
    const host: any = { switchToHttp: () => ({ getResponse: () => ({ status }) }) };

    new QuizErrorFilter().catch(notFound('Quiz'), host);
    expect(status).toHaveBeenCalledWith(404);
  });

  it('Given an expired attempt, When the job runs, Then it is finalized', async () => {
    
    const repo: any = { expiredAttemptIds: vi.fn().mockResolvedValue(['a1']) };
    const attempts: any = { finalize: vi.fn() };

    await new QuizExpiryJob(repo, attempts).closeExpired();
    expect(attempts.finalize).toHaveBeenCalledWith('a1');
  });

  it('Given a database failure, When the job runs, Then it does not crash', async () => {
    
    const repo: any = { expiredAttemptIds: vi.fn().mockRejectedValue(new Error('down')) };
    const result = new QuizExpiryJob(repo, {} as any).closeExpired();

    await expect(result).resolves.toBeUndefined();
  });

  it('Given the module, When loaded, Then it is defined', () => {
   
    const module = QuizzesModule;

    expect(module).toBeDefined();
  });
});
