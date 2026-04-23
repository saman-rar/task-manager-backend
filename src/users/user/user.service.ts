import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../user.entity';
import { PasswordService } from '../password/password.service';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateUserDto } from '../creat.dto';
import { UpdateUserDto } from '../update.dto';
import { ChangePasswordDto } from '../change-password.dto';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly passwordService: PasswordService,
  ) {}

  public async findOneByEmail(email: string): Promise<User | null> {
    return await this.userRepository.findOneBy({ email });
  }

  public async findOne(id: string): Promise<User | null> {
    return await this.userRepository.findOneBy({ id });
  }

  public async create(createUserDto: CreateUserDto): Promise<User> {
    const hashedPassword = await this.passwordService.hash(
      createUserDto.password,
    );

    const user = this.userRepository.create({
      ...createUserDto,
      password: hashedPassword,
    });

    return await this.userRepository.save(user);
  }

  public async edit(user: User, updateDto: UpdateUserDto): Promise<User> {
    Object.assign(user, updateDto);

    return await this.userRepository.save(user);
  }

  public async changePasswordd(
    user: User,
    changePasswordDto: ChangePasswordDto,
  ): Promise<void> {
    const isOldPasswordValid = await this.passwordService.verify(
      changePasswordDto.oldPassword,
      user.password,
    );

    if (!isOldPasswordValid) {
      throw new UnauthorizedException('Old password is incorrect!');
    }

    const newPassword = await this.passwordService.hash(
      changePasswordDto.newPassword,
    );

    user.password = newPassword;

    await this.userRepository.save(user);
  }

  public async delete(user: User, password: string): Promise<void> {
    const isPasswordValid = await this.passwordService.verify(
      password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Old password is incorrect!');
    }

    await this.userRepository.remove(user);
  }
}
