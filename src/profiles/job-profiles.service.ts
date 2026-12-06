import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { JobProfilesRepository } from './job-profiles.repository';

const MAX_PROFILES = 5;

@Injectable()
export class JobProfilesService {
  constructor(private readonly profiles: JobProfilesRepository) {}

  list(collaboratorId: string) {
    return this.profiles.list(collaboratorId);
  }

  async add(collaboratorId: string, title: string) {
    const result = await this.profiles.add(collaboratorId, title, MAX_PROFILES);
    if (result.kind === 'not_collaborator') {
      throw new ForbiddenException('Seul un collaborateur peut déclarer un profil métier');
    }
    if (result.kind === 'limit_reached') {
      throw new ConflictException(`Vous pouvez déclarer ${MAX_PROFILES} profils au maximum`);
    }
    if (result.kind === 'duplicate') throw new ConflictException('Ce profil existe déjà');
    return result.profile;
  }

  async rename(collaboratorId: string, id: string, title: string) {
    const result = await this.profiles.rename(collaboratorId, id, title);
    if (result.kind === 'not_found') throw new NotFoundException('Profil introuvable');
    if (result.kind === 'duplicate') throw new ConflictException('Ce profil existe déjà');
    return result.profile;
  }

  async remove(collaboratorId: string, id: string) {
    const removed = await this.profiles.remove(collaboratorId, id);
    if (!removed) throw new NotFoundException('Profil introuvable');
  }
}