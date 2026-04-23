import request, { Response } from 'supertest';
import { AppModule } from '../src/app.module';
import { TestSetup } from './test-setup';
import { CreateUserDto } from 'src/users/creat.dto';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../src/users/user.entity';
import { Repository } from 'typeorm';
import { Role } from '../src/users/role.enum';
import { PasswordService } from '../src/users/password/password.service';
import { CreateDto } from '../src/tasks/common/create.dto';
import { TaskStatus } from '../src/tasks/task.model';
import { Task } from '../src/tasks/task.entity';

describe('Tasks (e2e)', () => {
  let testSetup: TestSetup;
  let authToken: string;
  let task: Task;

  const testUser: CreateUserDto = {
    email: 'test@test.com',
    password: '123456P.m',
    name: 'test',
  };

  const testTask = {
    title: 'Test Task',
    description: 'Test Desc',
    status: TaskStatus.OPEN,
    labels: [{ name: 'test' }],
  };

  beforeEach(async () => {
    testSetup = await TestSetup.create(AppModule);
    await register(testUser);

    const loginResponse = await signIn(testUser);
    authToken = loginResponse.body.accessToken;

    const reponse = await addNewTask(testTask);
    task = reponse.body;
  });

  afterEach(async () => {
    await testSetup.cleanup();
  });

  afterAll(async () => {
    await testSetup.teardown();
  });

  it('should not allow access to other users tasks', async () => {
    const otherUser = { ...testUser, email: 'other@example.com' };

    await register(otherUser);

    const loginResponse = await signIn(otherUser);

    const otherToken = loginResponse.body.accessToken;

    const response = await getTask(task.id, otherToken);
    expect(response.status).toBe(403);

    await request(testSetup.app.getHttpServer())
      .delete(`/tasks/${task.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(testSetup.app.getHttpServer())
      .patch(`/tasks/${task.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    await request(testSetup.app.getHttpServer())
      .get(`/tasks/${task.id}/`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    return;
  });

  it('should list users tasks only', async () => {
    const response = await getTasks(authToken);
    expect(response.status).toBe(200);
    expect(response.body.meta.total).toBe(1);

    const registerResponse = await register({
      ...testUser,
      email: 'other@test.com',
    });
    await registerResponse.body.accessToken;

    const loginResponse = await signIn({
      ...testUser,
      email: 'other@test.com',
    });
    const otherToken = loginResponse.body.accessToken;

    const otherResponse = await getTasks(otherToken);
    expect(otherResponse.status).toBe(200);
    expect(otherResponse.body.meta.total).toBe(0);
  });

  const getTasks = async (token: string) => {
    return await request(testSetup.app.getHttpServer())
      .get('/tasks')
      .set('Authorization', `Bearer ${token}`);
  };

  const addNewTask = async (task: CreateDto): Promise<Response> => {
    return await request(testSetup.app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${authToken}`)
      .send(task);
  };

  const getTask = async (id: string, authToken: string): Promise<Response> => {
    return await request(testSetup.app.getHttpServer())
      .get(`/tasks/${id}`)
      .set('Authorization', `Bearer ${authToken}`);
  };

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

  const signIn = async (user: CreateUserDto): Promise<Response> => {
    return await request(testSetup.app.getHttpServer())
      .post('/auth/login')
      .send({
        email: user.email,
        password: user.password,
      });
  };

  const register = async (user: CreateUserDto): Promise<Response> => {
    return await request(testSetup.app.getHttpServer())
      .post('/auth/register')
      .send(user);
  };
});
