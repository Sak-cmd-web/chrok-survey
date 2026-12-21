import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import type { AdminRole } from '@plov-chrok/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedAdmin } from './auth.decorators';

// Precomputed Argon2id hash used solely to equalize timing when email does not exist.
const DUMMY_ARGON2_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$dGhpc2lzYWR1bW15c2FsdA$K3i7v5k6s2f8m3x9b4n1q7w2e8r5t0y6u3i9o2p5a8s';

interface JwtPayload {
  sub: string;
  email: string;
  role: AdminRole;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  getCookieName(): string {
    return (
      this.configService.get<string>('AUTH_COOKIE_NAME') ||
      'plov_chrok_admin_session'
    );
  }

  getCookieOptions() {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    const secureEnv = this.configService.get<string>('COOKIE_SECURE');
    const secure = secureEnv ? secureEnv === 'true' : isProd;
    const sameSiteRaw = (
      this.configService.get<string>('COOKIE_SAME_SITE') || 'lax'
    ).toLowerCase();
    const sameSite: 'lax' | 'strict' | 'none' =
      sameSiteRaw === 'strict' || sameSiteRaw === 'none'
        ? sameSiteRaw
        : 'lax';

    return {
      httpOnly: true,
      secure: sameSite === 'none' ? true : secure,
      sameSite,
      path: '/',
      maxAge: 8 * 60 * 60 * 1000, // 8 hours
    };
  }

  async validateAndCreateSession(
    emailInput: string,
    passwordInput: string,
  ): Promise<{ token: string; user: AuthenticatedAdmin }> {
    const normalizedEmail = emailInput.trim().toLowerCase();
    const admin = await this.prisma.adminUser.findUnique({
      where: { email: normalizedEmail },
    });

    if (!admin) {
      // Equalize timing against missing account
      try {
        await argon2.verify(DUMMY_ARGON2_HASH, passwordInput);
      } catch {
        // ignore dummy verification mismatch
      }
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await argon2.verify(
      admin.passwordHash,
      passwordInput,
    );

    if (!passwordMatches) {
      this.logger.warn(`Failed admin login attempt for ${normalizedEmail}`);
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: JwtPayload = {
      sub: admin.id,
      email: admin.email,
      role: admin.role as AdminRole,
    };

    const token = await this.jwtService.signAsync(payload);

    return {
      token,
      user: {
        id: admin.id,
        email: admin.email,
        role: admin.role as AdminRole,
      },
    };
  }

  async verifyTokenAndLoadAdmin(token: string): Promise<AuthenticatedAdmin> {
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const admin = await this.prisma.adminUser.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, role: true },
      });

      if (!admin) {
        throw new UnauthorizedException('Invalid authentication session');
      }

      return {
        id: admin.id,
        email: admin.email,
        role: admin.role as AdminRole,
      };
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication session');
    }
  }
}
