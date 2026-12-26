import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationType, Prisma } from '@prisma/client';
import { Bot } from 'grammy';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private bot: Bot | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit(): void {
    const token = this.configService.get<string>('TELEGRAM_BOT_TOKEN', '');
    if (
      !token ||
      token.includes('replace-with-your') ||
      process.env.SKIP_TELEGRAM_BOT === 'true'
    ) {
      this.logger.log('Telegram bot token not configured; bot polling disabled');
      return;
    }

    try {
      this.bot = new Bot(token);
      this.bot.command('start', async (ctx) => {
        const payload = ctx.match?.trim();
        if (!payload) {
          await ctx.reply(
            'Assalomu alaykum! TIU Amaliyot platformasi botiga xush kelibsiz.\n' +
              'Hisobingizni bog‘lash uchun veb-kabinetdagi "Telegram ulash" havolasidan foydalaning.',
          );
          return;
        }

        const linkToken = await this.prisma.telegramLinkToken.findUnique({
          where: { token: payload },
          include: { user: true },
        });

        if (
          !linkToken ||
          linkToken.usedAt ||
          linkToken.expiresAt < new Date()
        ) {
          await ctx.reply('Havola eskirgan yoki noto‘g‘ri. Qaytadan yarating.');
          return;
        }

        await this.prisma.$transaction([
          this.prisma.user.update({
            where: { id: linkToken.userId },
            data: {
              telegramId: String(ctx.from?.id ?? ''),
              telegramUsername: ctx.from?.username ?? null,
            },
          }),
          this.prisma.telegramLinkToken.update({
            where: { id: linkToken.id },
            data: { usedAt: new Date() },
          }),
        ]);

        await ctx.reply(
          `Tabriklaymiz, ${linkToken.user.firstName}! Hisobingiz muvaffaqiyatli bog‘landi.`,
        );
      });

      this.bot.start({
        onStart: () => this.logger.log('Grammy Telegram bot started'),
      });
    } catch (err) {
      this.logger.warn(
        `Failed to start Telegram bot: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.bot) {
      await this.bot.stop();
    }
  }

  async notify(params: {
    userId: string;
    type?: NotificationType;
    title: string;
    message: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    let sentViaTelegram = false;
    const user = await this.prisma.user.findUnique({
      where: { id: params.userId },
      select: { telegramId: true },
    });

    if (this.bot && user?.telegramId) {
      try {
        await this.bot.api.sendMessage(
          user.telegramId,
          `🔔 *${params.title}*\n\n${params.message}`,
          { parse_mode: 'Markdown' },
        );
        sentViaTelegram = true;
      } catch (err) {
        this.logger.warn(
          `Telegram send failed for ${params.userId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return this.prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type ?? NotificationType.INFO,
        title: params.title,
        message: params.message,
        metadata: params.metadata,
        sentViaTelegram,
      },
    });
  }

  findForUser(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  markRead(userId: string, id: string) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }
}
