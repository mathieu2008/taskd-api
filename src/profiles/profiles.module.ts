import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';
import { AuthModule } from '../auth/auth.module';
import type { Env } from '../config/env';
import { JobProfilesController } from './job-profiles.controller';
import { JobProfilesRepository } from './job-profiles.repository';
import { JobProfilesService } from './job-profiles.service';
import { PublicProfileController } from './public-profile.controller';
import { PublicProfileRepository } from './public-profile.repository';
import { PublicProfileService } from './public-profile.service';

const PROFILES_POOL = Symbol('PROFILES_POOL');

@Module({
  imports: [AuthModule],
  controllers: [JobProfilesController, PublicProfileController],
  providers: [
    {
      provide: PROFILES_POOL,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const logger = new Logger('ProfilesModule');
        const pool = new Pool({ connectionString: config.getOrThrow('DATABASE_URL') });
        pool.on('error', (error) => logger.error(`PostgreSQL pool error: ${error.message}`));
        return pool;
      },
    },
    {
      provide: JobProfilesRepository,
      inject: [PROFILES_POOL],
      useFactory: (pool: Pool) => new JobProfilesRepository(pool),
    },
    {
      provide: PublicProfileRepository,
      inject: [PROFILES_POOL],
      useFactory: (pool: Pool) => new PublicProfileRepository(pool),
    },
    JobProfilesService,
    PublicProfileService,
  ],
})
export class ProfilesModule {}