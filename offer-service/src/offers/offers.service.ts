import { Injectable } from "@nestjs/common";
import { InvalidBudgetError } from "../common/domain-error.js";
import { OffersRepository, Offer } from "./offers.repository.js";

@Injectable()
export class OffersService {
  async listMine(
    delegatorId: string,
    query: { q?: string; status?: string; page?: number; pageSize?: number },
  ) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 5;

    // Recherche sans accents ni majuscules, ignorée sous 2 caractères
    const cleaned = (query.q ?? "")
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[\\%_]/g, "\\$&");
    const search = cleaned.length >= 2 ? cleaned : undefined;

    const { items, total } = await this.offers.listByDelegator(delegatorId, {
      search, status: query.status, page, pageSize,
    });
    return { items, page, pageSize, total };
  }
  constructor(private readonly offers: OffersRepository) {}

  async create(
    delegatorId: string,
    input: { name: string; minBudget: number; maxBudget: number; description?: string },
  ): Promise<Offer> {
    if (input.minBudget >= input.maxBudget) throw new InvalidBudgetError();
    return this.offers.create({ ...input, delegatorId });
  }
}