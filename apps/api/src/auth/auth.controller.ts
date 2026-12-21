import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AdminAuthGuard } from './admin-auth.guard';
import { AuthenticatedAdmin, CurrentAdmin, Roles } from './auth.decorators';
import { AuthService } from './auth.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { RolesGuard } from './roles.guard';

@Controller('admin/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(
    @Body() dto: AdminLoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: AuthenticatedAdmin }> {
    const { token, user } = await this.authService.validateAndCreateSession(
      dto.email,
      dto.password,
    );

    response.cookie(
      this.authService.getCookieName(),
      token,
      this.authService.getCookieOptions(),
    );

    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) response: Response): { ok: true } {
    const options = this.authService.getCookieOptions();
    response.clearCookie(this.authService.getCookieName(), {
      httpOnly: options.httpOnly,
      secure: options.secure,
      sameSite: options.sameSite,
      path: options.path,
    });
    return { ok: true };
  }

  @Get('me')
  @UseGuards(AdminAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN')
  me(@CurrentAdmin() admin: AuthenticatedAdmin): { user: AuthenticatedAdmin } {
    return { user: admin };
  }
}
