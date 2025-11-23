import { Body, Controller, Post } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('auth')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('sync')
  async syncUser(
    @Body()
    body: { email: string; name?: string | null; image?: string | null }
  ) {
    const user = await this.usersService.upsertByEmail(body);
    return { id: user.id };
  }
}
