import { Module } from "@nestjs/common";
import { OffersController } from "./offers.controller.js";
import { OffersService } from "./offers.service.js";
import { OffersRepository } from "./offers.repository.js";
import { TasksRepository } from "./tasks.repository.js";
import { TasksService } from "./tasks.service.js";
import { TasksController } from './tasks.controller.js';
import { ApplicationsController } from './applications.controller.js';
import { ApplicationsService } from './applications.service.js';
import { ApplicationsRepository } from './applications.repository.js';
import { SkillsController } from "./skills.controller.js";
import { SkillsService } from "./skills.service.js";
import { SkillsRepository } from "./skills.repository.js";
import { OfferDetailsController } from "./offer-details.controller.js";
import { OpenTasksController } from "./open-tasks.controller.js";
import { OfferDetailsService } from "./offer-details.service.js";
import { OfferDetailsRepository } from "./offer-details.repository.js";
import { OpenTasksService } from "./open-tasks.service.js";
import { OpenTasksRepository } from "./open-tasks.repository.js";

@Module({
  controllers: [OffersController, TasksController, ApplicationsController, SkillsController,
    OfferDetailsController, OpenTasksController
  ],
  providers: [OffersService, OffersRepository, TasksService, TasksRepository, ApplicationsService, 
    ApplicationsRepository, SkillsRepository, SkillsRepository, SkillsService, OfferDetailsService,
    OfferDetailsRepository, OpenTasksService, OpenTasksRepository,


  ],
})
export class OffersModule {}
