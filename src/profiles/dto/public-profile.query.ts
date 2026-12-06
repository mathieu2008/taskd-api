import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class PublicProfileQuery {
  @ApiPropertyOptional({ description: 'Tâche dont on veut le score du quiz' })
  @IsOptional()
  @IsUUID()
  taskId?: string;
}