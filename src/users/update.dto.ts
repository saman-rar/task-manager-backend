import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './creat.dto';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class UpdateUserDto {
  @IsEmail()
  email: string;

  @IsNotEmpty()
  name: string;
}
