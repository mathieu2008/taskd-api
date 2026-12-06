import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PublicProfileRepository } from './public-profile.repository';

@Injectable()
export class PublicProfileService {
  constructor(private readonly repo: PublicProfileRepository) {}

  async get(viewerId: string, userId: string, taskId?: string) {
    const isSelf = viewerId === userId;
    if (!isSelf && !(await this.repo.isDelegator(viewerId))) {
      throw new ForbiddenException('Accès réservé aux délégueurs');
    }

    const collaborator = await this.repo.findCollaborator(userId);
    if (!collaborator) throw new NotFoundException('Profil introuvable');

    const [titles, cv, completedTasksCount] = await Promise.all([
      this.repo.listJobProfiles(userId),
      this.repo.findCv(userId),
      this.repo.countCompletedTasks(userId),
    ]);

    // Email et téléphone : seulement pour un délégueur qui a reçu une candidature de ce collaborateur
    const contactVisible = isSelf || (await this.repo.hasAppliedToViewer(viewerId, userId));
    const quizScore = taskId && !isSelf ? await this.repo.lastQuizScore(viewerId, userId, taskId) : null;

    return {
      id: collaborator.id,
      firstNames: collaborator.firstNames,
      lastName: collaborator.lastName,
      title: titles[0] ?? null,
      jobProfiles: titles,
      cv,
      completedTasksCount,
      rating: null,
      reviewsCount: 0,
      quizScore,
      contact: contactVisible ? { email: collaborator.email, phone: collaborator.phone } : null,
    };
  }
}