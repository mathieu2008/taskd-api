import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsBoolean, IsInt, IsOptional, IsString, IsUUID,
  Length, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';

export class OptionDto {
  @IsString() @Length(1, 500) title!: string;
  @IsBoolean() isCorrect!: boolean;
}
export class QuestionDto {
  @IsString() @Length(10, 500) statement!: string;
  @ArrayMinSize(2) @ArrayMaxSize(6) @ValidateNested({ each: true }) @Type(() => OptionDto)
  options!: OptionDto[];
}
export class SaveQuizDto {
  @IsOptional() @IsInt() @Min(1) @Max(60) durationMinutes?: number;
  @IsOptional() @IsBoolean() shuffle?: boolean;
  @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => QuestionDto)
  questions!: QuestionDto[];
}
export class StartAttemptDto {
  @IsOptional() @IsString() @MaxLength(1000) motivationMessage?: string;
}
export class AnswerDto {
  @IsUUID() questionId!: string;
  @IsUUID() optionId!: string;
}
