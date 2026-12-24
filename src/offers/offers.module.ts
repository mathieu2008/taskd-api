import { Module } from '@nestjs/common';
import { ApplicationsController } from './applications.controller';
import { ApplicationsRepository } from './applications.repository';
import { ApplicationsService } from './applications.service';
import { OfferDetailsController } from './offer-details.controller';
import { OfferDetailsRepository } from './offer-details.repository';
import { OfferDetailsService } from './offer-details.service';
import { OffersController } from './offers.controller';
import { OffersRepository } from './offers.repository';
import { OffersService } from './offers.service';
import { OpenTasksController } from './open-tasks.controller';
import { OpenTasksRepository } from './open-tasks.repository';
import { OpenTasksService } from './open-tasks.service';
import { SelectionExpiryService } from './selection-expiry.service';
import { SkillsController } from './skills.controller';
import { SkillsRepository } from './skills.repository';
import { SkillsService } from './skills.service';
import { TasksController } from './tasks.controller';
import { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';
import { QuizzesModule } from '../quizzes/quizzes.module';

@Module({
  imports: [QuizzesModule],
  controllers: [
    OffersController,
    TasksController,
    ApplicationsController,
    SkillsController,
    OfferDetailsController,
    OpenTasksController,
  ],
  providers: [
    OffersService,
    OffersRepository,
    TasksService,
    TasksRepository,
    ApplicationsService,
    ApplicationsRepository,
    SkillsService,
    SkillsRepository,
    OfferDetailsService,
    OfferDetailsRepository,
    OpenTasksService,
    OpenTasksRepository,
    // Expires the selections left unanswered after 48 hours (US-18).
    SelectionExpiryService,
  ],
})
export class OffersModule {}
