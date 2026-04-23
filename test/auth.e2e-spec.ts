import request, { Response } from 'supertest';
import { AppModule } from './../src/app.module';
import { TestSetup } from './test-setup';
import { CreateUserDto } from 'src/users/creat.dto';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './../src/users/user.entity';
import { Repository } from 'typeorm';
import { Role } from './../src/users/role.enum';
import { PasswordService } from './../src/users/password/password.service';
import { JwtService } from '@nestjs/jwt';

describe('Authentication & Authorization (e2e)', () => {
  let testSetup: TestSetup;

  beforeEach(async () => {
    testSetup = await TestSetup.create(AppModule);
  });

  afterEach(async () => {
    await testSetup.cleanup();
  });

  afterAll(async () => {
    await testSetup.teardown();
  });

  const testUser: CreateUserDto = {
    email: 'test@test.com',
    password: '123456P.m',
    name: 'test',
  };

  it('sould require auth', () => {
    return request(testSetup.app.getHttpServer()).get('/tasks').expect(401);
  });

  it('should public route access', async () => {
    const RegisterResponse = await register(testUser);
    expect(RegisterResponse.status).toBe(201);

    const SinginResponse = await signIn();
    expect(SinginResponse.status).toBe(201);

    return;
  });

  it('should include roles in JWT token', async () => {
    await saveUser(Role.ADMIN);

    const response = await signIn();

    const decoded = testSetup.app
      .get(JwtService)
      .verify(response.body.accessToken);

    expect(decoded.roles).toBeDefined();
    expect(decoded.roles).toContain(Role.ADMIN);

    return;
  });

  it('/auth/register (POST)', async () => {
    const response = await register(testUser);
    expect(response.status).toBe(201);
    expect(response.body.email).toBe(testUser.email);
    expect(response.body.name).toBe(testUser.name);
    expect(response.body).not.toHaveProperty('password');
    return;
  });

  it('/auth/register (POST) - duplicate email', async () => {
    await register(testUser);

    return await request(testSetup.app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(409);
  });

  it('/auth/login (POST)', async () => {
    await request(testSetup.app.getHttpServer())
      .post('/auth/register')
      .send(testUser);

    const response = await signIn();
    expect(response.status).toBe(201);
    expect(response.body.accessToken).toBeDefined();

    return;
  });

  it('/auth/profile (GET)', async () => {
    await register(testUser);

    const response = await signIn();

    const token = response.body.accessToken;

    await request(testSetup.app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer xxx`)
      .expect(401);

    return await request(testSetup.app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.email).toBe(testUser.email);
        expect(res.body.name).toBe(testUser.name);
        expect(res.body).not.toHaveProperty('password');
      });
  });

  it('/auth/admin (GET) - admin access', async () => {
    await saveUser(Role.ADMIN);

    const response = await signIn();

    const token = response.body.accessToken;

    return request(testSetup.app.getHttpServer())
      .get('/auth/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect((res) => {
        expect(res.body.message).toBe('This is for admin only');
      });
  });

  it('/auth/admin (GET) - user denied', async () => {
    await saveUser(Role.USER);

    const response = await signIn();

    const token = response.body.accessToken;

    return request(testSetup.app.getHttpServer())
      .get('/auth/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('/auth/register (POST) - attempting to register as an admin', async () => {
    const userAdmin = {
      ...testUser,
      roles: [Role.ADMIN],
    };

    const response = await register(userAdmin);
    expect(response.status).toBe(201);
    expect(response.body.roles).toEqual([Role.USER]);
  });

  const saveUser = async (role: Role) => {
    const userRepository: Repository<User> = testSetup.app.get(
      getRepositoryToken(User),
    );

    await userRepository.save({
      ...testUser,
      roles: [role],
      password: await testSetup.app
        .get(PasswordService)
        .hash(testUser.password),
    });
  };

  const signIn = async (): Promise<Response> => {
    return await request(testSetup.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      });
  };

  const register = async (user: CreateUserDto): Promise<Response> => {
    return await request(testSetup.app.getHttpServer())
      .post('/auth/register')
      .send(user);
  };
});
