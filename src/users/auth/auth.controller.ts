import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Patch,
  Post,
  Put,
  Request,
  SerializeOptions,
  UseInterceptors,
} from '@nestjs/common';
import { CreateUserDto } from '../creat.dto';
import { User } from '../user.entity';
import { AuthService } from './auth.service';
import { LoginDto } from '../login.dto';
import { LoginResponse } from '../login.response';
import { UserService } from '../user/user.service';
import type { AuthRequest } from '../auth.request';
import { Public } from '../decorators/public.decorator';
import { AdminResponse } from '../admin.response';
import { Roles } from '../decorators/roles.decorator';
import { Role } from '../role.enum';
import { UpdateUserDto } from '../update.dto';
import { ChangePasswordDto } from '../change-password.dto';

@Controller('auth')
@UseInterceptors(ClassSerializerInterceptor)
@SerializeOptions({ strategy: 'excludeAll' })
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
  ) {}

  @Post('register')
  @Public()
  async register(@Body() createUserDto: CreateUserDto): Promise<User> {
    return await this.authService.register(createUserDto);
  }

  @Post('login')
  @Public()
  async login(@Body() loginDto: LoginDto): Promise<LoginResponse> {
    const accessToken = await this.authService.login(loginDto);

    return new LoginResponse({
      accessToken,
    });
  }

  @Get('/profile')
  async getUser(@Request() request: AuthRequest): Promise<User> {
    const user = await this.userService.findOne(request.user.sub);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  @Patch('/edit')
  async update(
    @Request() request: AuthRequest,
    @Body() updateDto: UpdateUserDto,
  ): Promise<User> {
    const user = await this.userService.findOne(request.user.sub);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.userService.edit(user, updateDto);
  }

  @Put('/change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @Request() request: AuthRequest,
    @Body() changeDto: ChangePasswordDto,
  ): Promise<void> {
    const user = await this.userService.findOne(request.user.sub);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.userService.changePasswordd(user, changeDto);
  }

  @Post('/delete-account')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteAccount(
    @Request() request: AuthRequest,
    @Body('password') password: string,
  ): Promise<void> {
    const user = await this.userService.findOne(request.user.sub);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.userService.delete(user, password);
  }

  @Get('admin')
  @Roles(Role.ADMIN)
  async adminOnly(): Promise<AdminResponse> {
    return new AdminResponse({
      message: 'This is for admin only',
    });
  }
}
