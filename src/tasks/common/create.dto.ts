import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { TaskStatus } from '../task.model';
import { CreateLabelDto } from './create-label.dto';
import { Type } from 'class-transformer';

export class CreateDto {
  @IsNotEmpty()
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsNotEmpty()
  @IsEnum(TaskStatus)
  status: TaskStatus;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateLabelDto)
  labels?: CreateLabelDto[];
}
