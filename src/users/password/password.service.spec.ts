import { Test, TestingModule } from '@nestjs/testing';
import { PasswordService } from './password.service';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('PasswordService', () => {
  let service: PasswordService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PasswordService],
    }).compile();

    service = module.get<PasswordService>(PasswordService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  const mockHash = 'hashed_password';
  const password = '123456P.m';
  it('should hash password', async () => {
    (bcrypt.hash as jest.Mock).mockResolvedValue(mockHash);

    const result = await service.hash(password);

    expect(bcrypt.hash).toHaveBeenCalledWith(password, 10);
    expect(result).toBe(mockHash);
  });

  it('should verify the password', async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await service.verify(password, mockHash);

    expect(bcrypt.compare).toHaveBeenCalledWith(password, mockHash);
    expect(result).toBe(true);
  });

  it('should fail on incorrect password', async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const result = await service.verify(password, mockHash);

    expect(bcrypt.compare).toHaveBeenCalledWith(password, mockHash);
    expect(result).toBe(false);
  });
});
