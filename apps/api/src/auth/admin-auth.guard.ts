import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import type { AuthenticatedAdmin } from './auth.decorators';

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<
      Request & { adminUser?: AuthenticatedAdmin }
    >();
    const cookieName = this.authService.getCookieName();
    const token = request.cookies?.[cookieName] as string | undefined;

    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Authentication required');
    }

    request.adminUser = await this.authService.verifyTokenAndLoadAdmin(token);
    return true;
  }
}
