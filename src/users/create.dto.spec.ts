import { validate } from 'class-validator';
import { CreateUserDto } from './creat.dto';

describe('CreateUserDto', () => {
  let dto = new CreateUserDto();

  beforeEach(() => {
    dto = new CreateUserDto();
    dto.email = 'test@test.com';
    dto.name = 'test';
    dto.password = '123456P.m';
  });

  it('should validate complete valid data', async () => {
    const errors = await validate(dto);

    expect(errors.length).toBe(0);
  });

  it('should fail on invalid email', async () => {
    dto.email = 'test';

    const errors = await validate(dto);

    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('email');
    expect(errors[0].constraints).toHaveProperty('isEmail');
  });

  it('should fail on invalid name', async () => {
    dto.name = '';

    const errors = await validate(dto);

    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('name');
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
  });

  it('should fail on invalid empty password', async () => {
    dto.password = '';

    const errors = await validate(dto);

    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('password');
    expect(errors[0].constraints).toHaveProperty('isNotEmpty');
  });

  it('should fail on invalid length password', async () => {
    dto.password = '12345';

    const errors = await validate(dto);

    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('password');
    expect(errors[0].constraints).toHaveProperty('minLength');
  });

  const testPassword = async (password: string, message: string) => {
    dto.password = password;
    const errors = await validate(dto);

    const passwordError = errors.find((error) => error.property === 'password');

    expect(passwordError).not.toBeUndefined();

    const messages = Object.values(passwordError?.constraints ?? {});

    expect(messages).toContain(message);
  };

  it('should fail on invalid password without at least 1 uppercase letter', async () => {
    await testPassword(
      '123456a.b',
      'Password must contain at least 1 uppercase letter',
    );
  });
  it('should fail on invalid password without at least 1 lowercase letter', async () => {
    await testPassword(
      '12345A.B',
      'Password must contain at least 1 lowercase letter',
    );
  });

  it('should fail on invalid password without at least 1 number', async () => {
    await testPassword('Abcdef', 'Password must contain at least 1 number');
  });
  it('should fail on invalid password without at least 1 special character', async () => {
    await testPassword(
      '1234Ab',
      'Password must contain at least 1 special character',
    );
  });
});
