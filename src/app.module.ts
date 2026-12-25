import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { envSchema } from './config/env';
import { CvModule } from './cv/cv.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { OffersModule } from './offers/offers.module';
import { ProfilesModule } from './profiles/profiles.module';
import { UsersModule } from './users/users.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    // The service refuses to start if a variable is missing or invalid.
    ConfigModule.forRoot({ isGlobal: true, validate: (config) => envSchema.parse(config) }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    CvModule,
    ProfilesModule,
    OffersModule,
    QuizzesModule
  ],
})
export class AppModule {}
