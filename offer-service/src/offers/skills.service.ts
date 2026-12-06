import { Injectable } from "@nestjs/common";
import { SkillsRepository } from './skills.repository.js';

@Injectable()
export class SkillsService {
  constructor(private readonly skills: SkillsRepository) {}

  list() {
    return this.skills.listAll();
  }
}