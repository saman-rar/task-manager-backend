export const testConfig = {
  database: {
    type: 'postgres',
    host: 'localhost',
    port: '5432',
    username: 'postgres',
    password: '930957S.f',
    database: 'task_e2e',
    synchronize: true,
  },

  app: {
    messagePrefix: '',
  },
  auth: {
    jwt: {
      secret: 'secret-123',
      expiresIn: '1M',
    },
  },
};
