/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@nestjs/common';
import { conflict, forbidden, invalid, notFound } from './quiz.errors';
import { computeScore, orderFor, totalSeconds } from './quiz.rules';
import { Db, QuizzesRepository } from './quizzes.repository';

@Injectable()
export class QuizAttemptsService {
  constructor(private readonly repo: QuizzesRepository) {}

  async start(taskId: string, userId: string, message?: string) {
    const quiz = await this.repo.quizByTask(this.repo.pool, taskId);
    if (!quiz) throw notFound('Quiz');
    for (const a of await this.repo.attemptsOf(this.repo.pool, userId, quiz.id))
      if (!a.submitted_at && a.expired) await this.finalize(a.id);

    const attemptId = await this.repo.transaction(async (db) => {
      const task = await this.repo.task(db, taskId, true);
      const current = await this.repo.quizByTask(db, taskId);
      if (!task || !current) throw notFound('Quiz');
      const attempts = await this.repo.attemptsOf(db, userId, current.id);
      const open = attempts.find((a) => !a.submitted_at);
      if (open) return open.id as string; // reprise, le chrono continue

      const isOpen = ['published', 'selecting'].includes(task.status) &&
        task.before_deadline && task.selected < task.places_count;
      if (!isOpen) throw conflict('TASK_NOT_OPEN', "Cette tâche n'accepte plus de candidature");
      if (task.delegator_id === userId) throw forbidden('Tu ne peux pas postuler à ta propre tâche');
      if (!(await this.repo.hasCompleteProfile(db, userId))) throw forbidden('Complète ton profil');

      const application = await this.repo.application(db, userId, taskId);
      const firstTime = attempts.length === 0 && !application;
      const retake = attempts.length === 1 && application?.status === 'sent' &&
        !!application.retake_invited_at;
      if (!firstTime && !retake) throw conflict('ALREADY_TAKEN', 'Tu as déjà passé ce test ou postulé');

      const questions = await this.repo.questions(db, current.id);
      const seconds = totalSeconds(current.duration_minutes, questions.map((q) => q.seconds));
      const created = await this.repo.createAttempt(
        db, userId, current.id, attempts.length + 1, seconds, message);
      return created.id as string;
    });
    return this.state(attemptId, userId);
  }

  private async owned(attemptId: string, userId: string) {
    const attempt = await this.repo.attempt(this.repo.pool, attemptId);
    if (!attempt) throw notFound('Tentative');
    if (attempt.collaborator_id !== userId) throw forbidden();
    return attempt;
  }

  private async progress(db: Db, attempt: any) {
    const questions = orderFor(await this.repo.questions(db, attempt.quiz_id), attempt.id, attempt.shuffle);
    const answers = await this.repo.answers(db, attempt.id);
    const answered = new Set(answers.map((a) => a.question_id));
    return { questions, answers, current: questions.find((q) => !answered.has(q.id)) };
  }

  async state(attemptId: string, userId: string) {
    let attempt = await this.owned(attemptId, userId);
    if (!attempt.submitted_at && attempt.expired) {
      await this.finalize(attemptId);
      attempt = await this.owned(attemptId, userId);
    }
    if (attempt.submitted_at)
      return { attemptId, status: 'submitted', score: Number(attempt.score) };

    const { questions, answers, current } = await this.progress(this.repo.pool, attempt);
    if (!current) throw notFound('Question');
    return {
      attemptId,
      status: 'in_progress',
      index: answers.length + 1,
      total: questions.length,
      expiresAt: attempt.expires_at,
      question: {
        id: current.id,
        statement: current.statement,
        // jamais isCorrect ici
        options: orderFor(current.options, attempt.id, attempt.shuffle)
          .map(({ id, title }) => ({ id, title })),
      },
    };
  }

  async answer(attemptId: string, userId: string, questionId: string, optionId: string) {
    const before = await this.owned(attemptId, userId);
    if (!before.submitted_at && before.expired) {
      await this.finalize(attemptId);
      throw conflict('TIME_OVER', 'Le temps est écoulé');
    }
    await this.repo.transaction(async (db) => {
      const attempt = await this.repo.attempt(db, attemptId, true);
      if (attempt.submitted_at || attempt.expired) throw conflict('CLOSED', 'Ce quiz est terminé');
      const { questions, answers, current } = await this.progress(db, attempt);
      if (current?.id !== questionId) throw conflict('WRONG_QUESTION', "Ce n'est pas la question en cours");
      if (!current.options.some((o) => o.id === optionId)) throw invalid('Option inconnue');
      await this.repo.addAnswer(db, attemptId, questionId, optionId);
      if (answers.length + 1 === questions.length) await this.grade(db, attempt);
    });
    return this.state(attemptId, userId);
  }

  async finalize(attemptId: string) {
    await this.repo.transaction(async (db) => {
      const attempt = await this.repo.attempt(db, attemptId, true);
      if (attempt && !attempt.submitted_at) await this.grade(db, attempt);
    });
  }

  private async grade(db: Db, attempt: any) {
    const { questions, answers } = await this.progress(db, attempt);
    const good = new Set(questions.flatMap((q) => q.options.filter((o) => o.isCorrect).map((o) => o.id)));
    const correct = answers.filter((a) => good.has(a.option_id)).length;
    await this.repo.submit(db, attempt, computeScore(correct, questions.length));
  }

  mine(userId: string) {
    return this.repo.myQuizzes(userId);
  }
}
