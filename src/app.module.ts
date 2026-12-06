import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env';
import { DatabaseModule} from './database/database.module'
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule} from './users/users.module'
import { CvModule } from './cv/cv.module';  
import { ProfilesModule } from './profiles/profiles.module';

@Module({
  imports: [
    // The service refuses to start if a variable is missing or invalid.
    ConfigModule.forRoot({ isGlobal: true, validate: (config) => envSchema.parse(config), 

    }),
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    CvModule,
    ProfilesModule
  ],
})
export class AppModule {}