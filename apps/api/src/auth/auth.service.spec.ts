import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import type { PrismaService } from '../prisma/prisma.service';

describe('AuthService', () => {
  it('validates Argon2id password and returns signed token + user', async () => {
    const password = 'StrongTestPassword!123';
    const hash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 16384,
      timeCost: 2,
      parallelism: 1,
    });

    const prismaMock = {
      adminUser: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          email: 'admin@plovchrok.org',
          passwordHash: hash,
          role: 'ADMIN',
        }),
      },
    } as unknown as PrismaService;

    const jwtService = new JwtService({ secret: 'test-jwt-secret-key-at-least-32-chars' });
    const configService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'NODE_ENV') return 'test';
        return undefined;
      }),
    } as unknown as ConfigService;

    const authService = new AuthService(prismaMock, jwtService, configService);
    const result = await authService.validateAndCreateSession(
      'ADMIN@PLOVCHROK.ORG',
      password,
    );

    expect(result.user).toEqual({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      email: 'admin@plovchrok.org',
      role: 'ADMIN',
    });
    expect(typeof result.token).toBe('string');
    expect(result.token.length).toBeGreaterThan(20);
  });

  it('rejects wrong password with UnauthorizedException', async () => {
    const hash = await argon2.hash('CorrectPassword!123', {
      type: argon2.argon2id,
      memoryCost: 16384,
      timeCost: 2,
      parallelism: 1,
    });

    const prismaMock = {
      adminUser: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          email: 'admin@plovchrok.org',
          passwordHash: hash,
          role: 'ADMIN',
        }),
      },
    } as unknown as PrismaService;

    const jwtService = new JwtService({ secret: 'test-jwt-secret-key-at-least-32-chars' });
    const configService = { get: jest.fn() } as unknown as ConfigService;
    const authService = new AuthService(prismaMock, jwtService, configService);

    await expect(
      authService.validateAndCreateSession('admin@plovchrok.org', 'WrongPass!123'),
    ).rejects.toThrow(UnauthorizedException);
  });
});
