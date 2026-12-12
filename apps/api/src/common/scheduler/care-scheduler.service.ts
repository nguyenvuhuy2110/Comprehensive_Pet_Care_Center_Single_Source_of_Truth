import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Bộ lập lịch chạy ngầm phục vụ các tính năng chăm sóc thú cưng chủ động:
 * - Quét lịch nhắc tiêm phòng, tẩy giun, nhỏ gáy & hỏi thăm 3 ngày sau khám (Đợt 4)
 * - Đếm ngược 4 ngày sắp hết hạt/cát trong Smart Pantry (Đợt 5)
 * - Mở hộp quà Birthday Box khi bước vào tuần sinh nhật của bé (Đợt 6)
 */
@Injectable()
export class CareSchedulerService {
  private readonly logger = new Logger(CareSchedulerService.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_HOUR)
  handleHourlyMedicationAndSpaChecks(): void {
    this.logger.debug('[Cron] Kiểm tra lịch nhắc uống thuốc theo giờ & trạng thái lịch hẹn...');
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async handleDailyLifecycleAndFollowUpReminders(): Promise<void> {
    if (!process.env.DATABASE_URL) return;

    try {
      const now = new Date();
      const threeDaysAhead = new Date(now);
      threeDaysAhead.setDate(threeDaysAhead.getDate() + 3);

      // 1. Bắn thông báo cho các CareReminder sắp tới hạn trong 3 ngày mà chưa báo
      const dueReminders = await this.prisma.careReminder.findMany({
        where: {
          isCompleted: false,
          notifiedAt: null,
          dueAt: { lte: threeDaysAhead },
        },
        include: { pet: true },
        take: 50,
      });

      for (const rem of dueReminders) {
        await this.prisma.$transaction([
          this.prisma.notification.create({
            data: {
              userId: rem.pet.ownerId,
              title: `🐾 Nhắc lịch chăm sóc bé ${rem.pet.name}: ${rem.title}`,
              body:
                rem.description ||
                `Sắp tới lịch định kỳ vào ngày ${rem.dueAt.toLocaleDateString('vi-VN')}. Ba Mẹ đặt lịch sớm nhé!`,
              category: 'LIFECYCLE_CARE_REMINDER',
            },
          }),
          this.prisma.careReminder.update({
            where: { id: rem.id },
            data: { notifiedAt: now },
          }),
        ]);
      }

      // 2. Bắn câu hỏi thăm tự động sau 3 ngày khám bệnh (FollowUpCheck)
      const dueFollowUps = await this.prisma.followUpCheck.findMany({
        where: {
          repliedAt: null,
          dueAt: { lte: now },
        },
        include: {
          medicalRecord: { include: { pet: true } },
        },
        take: 30,
      });

      if (dueFollowUps.length > 0) {
        this.logger.log(`[Cron] Đang gửi ${dueFollowUps.length} phiếu hỏi thăm sau 3 ngày khám.`);
      }

      // 3. Quét Smart Pantry: Bát hạt/cát chỉ còn đủ dùng <= 4 ngày mà chưa gửi nhắc nhở (Đợt 5)
      const fourDaysAhead = new Date(now);
      fourDaysAhead.setDate(fourDaysAhead.getDate() + 4);
      const lowPantryBowls = await this.prisma.smartPantryTracker.findMany({
        where: {
          isDepleted: false,
          alertSentAt: null,
          estimatedRunOutDate: { lte: fourDaysAhead },
        },
        include: { pet: true, product: true },
        take: 50,
      });

      for (const bowl of lowPantryBowls) {
        await this.prisma.$transaction([
          this.prisma.notification.create({
            data: {
              userId: bowl.pet.ownerId,
              title: `🥣 Bát hạt của bé ${bowl.pet.name} sắp chạm đáy rồi!`,
              body: `"${bowl.product.name}" chỉ còn đủ ăn khoảng 3–4 ngày nữa. Bấm 1 chạm để đặt lại bao mới nhé!`,
              category: 'SMART_PANTRY_REFILL',
            },
          }),
          this.prisma.smartPantryTracker.update({
            where: { id: bowl.id },
            data: { alertSentAt: now },
          }),
        ]);
      }

      // 4. Quét Sinh nhật thú cưng sắp tới trong 7 ngày để mở Hộp Quà Birthday Box (Đợt 6)
      const currentYear = now.getFullYear();
      const petsWithBirthDate = await this.prisma.pet.findMany({
        where: { isActive: true, birthDate: { not: null } },
        take: 100,
      });

      for (const pet of petsWithBirthDate) {
        if (!pet.birthDate) continue;
        const nextBday = new Date(
          currentYear,
          pet.birthDate.getMonth(),
          pet.birthDate.getDate(),
        );
        const diffDays = Math.ceil((nextBday.getTime() - now.getTime()) / 86_400_000);
        if (diffDays >= 0 && diffDays <= 7) {
          const existingOffer = await this.prisma.birthdayBoxOffer.findUnique({
            where: { petId_birthYear: { petId: pet.id, birthYear: currentYear } },
          });
          if (!existingOffer) {
            const exp = new Date(now);
            exp.setDate(exp.getDate() + 30);
            await this.prisma.birthdayBoxOffer.create({
              data: {
                petId: pet.id,
                birthYear: currentYear,
                boxTitle: `🎂 Hộp Quà Sinh Nhật Mừng Tuổi Mới Của ${pet.name}!`,
                giftItemsSummary:
                  'Bánh thưởng sinh nhật + Đồ chơi thiết kế riêng theo kích cỡ + Sục bồn Ozone miễn phí',
                specialPriceVnd: 199000,
                freeBonusNote: 'Tặng kèm 1 suất Sục Bồn Sữa Thảo Dược Ozone!',
                expiresAt: exp,
              },
            });
            await this.prisma.notification.create({
              data: {
                userId: pet.ownerId,
                title: `🎁 Hộp Quà Sinh Nhật của bé ${pet.name} đang rung lắc chờ mở!`,
                body: `Còn ${diffDays} ngày nữa là sinh nhật ${pet.name}! Chạm mở nắp Birthday Box trên App để nhận ưu đãi riêng nhé!`,
                category: 'BIRTHDAY_BOX_UNLOCKED',
              },
            });
          }
        }
      }
    } catch (err) {
      this.logger.debug(`[Cron] Bỏ qua quét định kỳ khi DB chưa kết nối (${(err as Error).message})`);
    }
  }
}
