import { Injectable, Logger } from "@nestjs/common";
import type { OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { ApplicationsRepository } from "./applications.repository";

const TEN_MINUTES = 10 * 60 * 1000;

@Injectable()
export class SelectionExpiryService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(SelectionExpiryService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly applications: ApplicationsRepository) {}

  onApplicationBootstrap() {
    void this.run();
    this.timer = setInterval(() => void this.run(), TEN_MINUTES);
    this.timer.unref(); // ne bloque pas l'arrêt du service
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async run() {
    try {
      const count = await this.applications.expireOverdueSelections();
      if (count > 0) this.logger.log(`${count} sélection(s) expirée(s)`);
    } catch (error) {
  this.logger.error(
    "Expiration échouée",
    error instanceof Error ? error.stack : String(error),
  );
}
  }
}