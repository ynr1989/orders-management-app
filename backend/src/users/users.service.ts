import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertByEmail(data: { email: string; name?: string | null; image?: string | null }) {
    const { email, name, image } = data;
    return this.prisma.user.upsert({
      where: { email },
      update: { name: name ?? undefined, image: image ?? undefined },
      create: { email, name: name ?? undefined, image: image ?? undefined }
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }
}
