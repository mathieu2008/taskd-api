import { Injectable } from '@nestjs/common';
import { conflict, forbidden, invalid, notFound } from './quiz.errors';
import { findQuizProblem } from './quiz.rules';
import { SaveQuizDto } from './quiz.dto';
import { Db, QuizzesRepository } from './quizzes.repository';

@Injectable()
export class QuizzesService {
  constructor(private readonly repo: QuizzesRepository) {}

  private async ownedTask(db: Db, taskId: string, userId: string, lock = false) {
    const task = await this.repo.task(db, taskId, lock);
    if (!task) throw notFound('Tâche');
    if (task.delegator_id !== userId) throw forbidden();
    return task;
  }

  private async assertEditable(db: Db, taskId: string) {
    const quiz = await this.repo.quizByTask(db, taskId);
    if (quiz && (await this.repo.hasAttempts(db, quiz.id)))
      throw conflict('QUIZ_LOCKED', 'Un candidat a déjà commencé ce quiz');
    return quiz;
  }

  async save(taskId: string, userId: string, dto: SaveQuizDto) {
    const problem = findQuizProblem(dto.questions);
    if (problem) throw invalid(problem);
    await this.repo.transaction(async (db) => {
      const task = await this.ownedTask(db, taskId, userId, true);
      await this.assertEditable(db, taskId);
      if (await this.repo.hasApplications(db, taskId))
        throw conflict('HAS_APPLICATIONS', 'Cette tâche a déjà des candidatures');
      await this.repo.deleteQuiz(db, taskId);
      await this.repo.insertQuiz(db, taskId, task.name, dto);
      await this.repo.publishDraft(db, taskId);
    });
    return this.get(taskId, userId);
  }

  async get(taskId: string, userId: string) {
    await this.ownedTask(this.repo.pool, taskId, userId);
    const quiz = await this.repo.quizByTask(this.repo.pool, taskId);
    if (!quiz) throw notFound('Quiz');
    return {
      id: quiz.id,
      durationMinutes: quiz.duration_minutes,
      shuffle: quiz.shuffle,
      questions: await this.repo.questions(this.repo.pool, quiz.id),
    };
  }

  async remove(taskId: string, userId: string) {
    await this.repo.transaction(async (db) => {
      await this.ownedTask(db, taskId, userId, true);
      if (!(await this.assertEditable(db, taskId))) throw notFound('Quiz');
      await this.repo.deleteQuiz(db, taskId);
    });
  }

  async invite(taskId: string, collaboratorId: string, userId: string) {
    await this.ownedTask(this.repo.pool, taskId, userId);
    if (!(await this.repo.quizByTask(this.repo.pool, taskId))) throw notFound('Quiz');
    if (!(await this.repo.invite(taskId, collaboratorId)))
      throw conflict('INVITATION_REFUSED', 'Nouveau quiz impossible pour ce candidat');
  }

  // À appeler dans la route "postuler" existante
  async assertNoQuiz(taskId: string) {
    if (await this.repo.quizByTask(this.repo.pool, taskId))
      throw conflict('QUIZ_REQUIRED', 'Cette tâche exige de passer le quiz');
  }
}
