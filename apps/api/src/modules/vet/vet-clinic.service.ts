import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  BUSINESS_RULES,
  computeLifecycleCarePlan,
  CreateMedicalRecordInput,
  evaluateSymptomTriageScore,
  MedicalRecordCardDto,
  MedicationDoseSlotDto,
  PetSpecies,
  RecordVaccinationInput,
  SosAlertCardDto,
  SosAlertStatus,
  SymptomTriageFlowDto,
  TriageQuestionItem,
  TriggerSosAlertInput,
  UserRole,
} from '@pawfect/shared';
import {
  AppointmentStatus as PrismaApptStatus,
  CareReminderType as PrismaReminderType,
  PawCoinTxType as PrismaCoinTxType,
  SosAlertStatus as PrismaSosStatus,
} from '@prisma/client';
import { randomBytes } from 'crypto';
import { RequestUser } from '../../common/auth/auth.decorators';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { VetSosGateway } from './vet-sos.gateway';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

@Injectable()
export class VetClinicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: VetSosGateway,
    @Optional() private readonly liveAdapter?: LiveModulesAdapterService,
  ) {}

  private isStaff(role: UserRole): boolean {
    return role !== UserRole.CUSTOMER;
  }

  private async verifyPetAccess(user: RequestUser, petId: string) {
    const pet = await this.prisma.pet.findUnique({
      where: { id: petId },
      include: {
        owner: { select: { id: true, fullName: true, phone: true } },
        coOwners: {
          where: { acceptedAt: { not: null }, userId: { not: null } },
          select: { userId: true },
        },
        allergies: true,
      },
    });

    if (!pet || !pet.isActive) {
      throw new NotFoundException('Không tìm thấy hồ sơ thú cưng');
    }

    if (!this.isStaff(user.role)) {
      const allowed =
        pet.ownerId === user.userId || pet.coOwners.some((c) => c.userId === user.userId);
      if (!allowed) {
        throw new ForbiddenException('Bạn không có quyền xem dữ liệu y tế của thú cưng khác');
      }
    }

    return pet;
  }

  async bookVetAppointment(
    user: RequestUser,
    input: { branchId: string; petId: string; scheduledAt: string; symptomNote: string },
  ) {
    const pet = await this.verifyPetAccess(user, input.petId);
    let vetService = await this.prisma.serviceCatalog.findFirst({
      where: { category: 'VET_CONSULT', isActive: true },
    });

    if (!vetService) {
      vetService = await this.prisma.serviceCatalog.create({
        data: {
          code: 'VET-GENERAL-AUTO',
          name: 'Khám Thú Y Tổng Quát & Tư Vấn Bác Sĩ',
          category: 'VET_CONSULT',
          basePriceVnd: 150000,
          baseDurationMin: 30,
          iconEmoji: '🩺',
        },
      });
    }

    const start = new Date(input.scheduledAt);
    const end = new Date(start.getTime() + vetService.baseDurationMin * 60_000);
    const bookingCode = `VET-${start.toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(2).toString('hex').toUpperCase()}`;

    return this.prisma.appointment.create({
      data: {
        bookingCode,
        branchId: input.branchId,
        customerId: this.isStaff(user.role) ? pet.ownerId : user.userId,
        petId: pet.id,
        serviceId: vetService.id,
        scheduledAt: start,
        estimatedEndAt: end,
        estimatedDurationMin: vetService.baseDurationMin,
        status: PrismaApptStatus.CONFIRMED,
        originalPriceVnd: vetService.basePriceVnd,
        finalPriceVnd: vetService.basePriceVnd,
        customerNote: input.symptomNote,
      },
    });
  }

  /**
   * Bác sĩ lập Bệnh án điện tử + Kê đơn nhắc giờ uống thuốc + Tự động tạo phiếu hỏi thăm sau 3 ngày
   */
  async createMedicalRecord(
    vetUser: RequestUser,
    input: CreateMedicalRecordInput,
  ): Promise<MedicalRecordCardDto> {
    const pet = await this.verifyPetAccess(vetUser, input.petId);
    const followUpDue = new Date();
    followUpDue.setDate(followUpDue.getDate() + 3);

    const recordId = await this.prisma.$transaction(async (tx) => {
      if (input.weightAtVisitKg) {
        await tx.pet.update({
          where: { id: pet.id },
          data: { weightKg: input.weightAtVisitKg },
        });
        await tx.petWeightLog.create({
          data: {
            petId: pet.id,
            weightKg: input.weightAtVisitKg,
            note: 'Cân tại phòng khám Bác sĩ',
          },
        });
      }

      const medRecord = await tx.medicalRecord.create({
        data: {
          petId: pet.id,
          appointmentId: input.appointmentId ?? null,
          vetUserId: vetUser.userId,
          weightAtVisitKg: input.weightAtVisitKg ?? null,
          temperatureC: input.temperatureC ?? null,
          symptoms: input.symptoms,
          diagnosis: input.diagnosis,
          treatmentNotes: input.treatmentNotes ?? null,
          attachmentUrls: input.attachmentUrls,
          nextFollowUpDate: input.nextFollowUpDate ? new Date(input.nextFollowUpDate) : null,
          followUpCheck: {
            create: {
              dueAt: followUpDue,
              promptQuestion: `Sau 3 ngày điều trị "${input.diagnosis}", hôm nay bé ${pet.name} đã ăn uống khỏe và đỡ triệu chứng hơn chưa ạ? Ba Mẹ gửi 1 tấm ảnh cho Bác sĩ kiểm tra nhé!`,
            },
          },
          ...(input.prescriptionItems.length > 0 || input.recommendedProductIds.length > 0
            ? {
                prescription: {
                  create: {
                    generalAdvice: input.generalAdvice ?? null,
                    recommendedProductIds: input.recommendedProductIds,
                    items: {
                      create: input.prescriptionItems.map((item) => ({
                        medicineName: item.medicineName,
                        dosageInstruction: item.dosageInstruction,
                        scheduleTimes: item.scheduleTimes,
                        durationDays: item.durationDays,
                      })),
                    },
                  },
                },
              }
            : {}),
        },
      });

      if (input.nextFollowUpDate) {
        await tx.careReminder.create({
          data: {
            petId: pet.id,
            type: PrismaReminderType.VET_FOLLOW_UP,
            title: `Lịch hẹn tái khám cho bé ${pet.name}`,
            description: `Tái khám theo dõi: ${input.diagnosis}`,
            dueAt: new Date(input.nextFollowUpDate),
          },
        });
      }

      return medRecord.id;
    });

    await this.notifyFamily(
      pet.ownerId,
      pet.coOwners.map((c) => c.userId!),
      `🩺 Đã cập nhật Bệnh án & Đơn thuốc của bé ${pet.name}`,
      `Chẩn đoán: ${input.diagnosis}. App đã tự động bật lịch nhắc giờ uống thuốc đồng bộ cho cả gia đình!`,
      'VET_MEDICAL_RECORD',
    );

    const dossier = await this.getPetHealthDossier(vetUser, pet.id);
    return dossier.medicalRecords.find((r) => r.id === recordId) || dossier.medicalRecords[0];
  }

  async getPetHealthDossier(user: RequestUser, petId: string) {
    const pet = await this.verifyPetAccess(user, petId);
    const todayStr = new Date().toISOString().slice(0, 10);

    const [records, vaccinations, reminders] = await Promise.all([
      this.prisma.medicalRecord.findMany({
        where: { petId },
        include: {
          vet: { select: { fullName: true } },
          followUpCheck: true,
          prescription: {
            include: {
              items: {
                include: {
                  doseLogs: {
                    where: { scheduledDate: todayStr },
                    include: { completedBy: { select: { fullName: true } } },
                  },
                },
              },
            },
          },
        },
        orderBy: { visitDate: 'desc' },
      }),
      this.prisma.vaccinationRecord.findMany({
        where: { petId },
        orderBy: { administeredAt: 'desc' },
      }),
      this.prisma.careReminder.findMany({
        where: { petId, isCompleted: false },
        orderBy: { dueAt: 'asc' },
      }),
    ]);

    const medicalRecords: MedicalRecordCardDto[] = records.map((rec) => {
      const todayDoseSchedule: MedicationDoseSlotDto[] = [];
      for (const item of rec.prescription?.items ?? []) {
        for (const timeSlot of item.scheduleTimes) {
          const matchedLog = item.doseLogs.find((l) => l.scheduledTime === timeSlot);
          todayDoseSchedule.push({
            prescriptionItemId: item.id,
            medicineName: item.medicineName,
            dosageInstruction: item.dosageInstruction,
            scheduledDate: todayStr,
            scheduledTime: timeSlot,
            isCompleted: Boolean(matchedLog),
            completedByName: matchedLog?.completedBy.fullName ?? null,
            completedAt: matchedLog?.completedAt.toISOString() ?? null,
          });
        }
      }

      return {
        id: rec.id,
        petId: rec.petId,
        petName: pet.name,
        vetName: rec.vet.fullName,
        visitDate: rec.visitDate.toISOString(),
        weightAtVisitKg: rec.weightAtVisitKg,
        temperatureC: rec.temperatureC,
        symptoms: rec.symptoms,
        diagnosis: rec.diagnosis,
        treatmentNotes: rec.treatmentNotes,
        attachmentUrls: rec.attachmentUrls,
        nextFollowUpDate: rec.nextFollowUpDate?.toISOString() ?? null,
        generalAdvice: rec.prescription?.generalAdvice ?? null,
        recommendedProductIds: rec.prescription?.recommendedProductIds ?? [],
        todayDoseSchedule,
        followUpCheck: rec.followUpCheck
          ? {
              id: rec.followUpCheck.id,
              dueAt: rec.followUpCheck.dueAt.toISOString(),
              promptQuestion: rec.followUpCheck.promptQuestion,
              ownerReplyNote: rec.followUpCheck.ownerReplyNote,
              ownerPhotoUrls: rec.followUpCheck.ownerPhotoUrls,
              vetFeedbackNote: rec.followUpCheck.vetFeedbackNote,
              repliedAt: rec.followUpCheck.repliedAt?.toISOString() ?? null,
            }
          : null,
      };
    });

    const lifecycleRecommendations = computeLifecycleCarePlan({
      species: pet.species as unknown as PetSpecies,
      birthDateIso: pet.birthDate?.toISOString() ?? null,
      isNeutered: pet.isNeutered,
      lastVaccineDateIso: vaccinations[0]?.administeredAt.toISOString() ?? null,
    });

    return {
      medicalRecords,
      vaccinations,
      savedReminders: reminders,
      lifecycleRecommendations,
    };
  }

  /**
   * Tick uống thuốc đồng bộ cả gia đình — Chống tai nạn cho bé uống kháng sinh trùng 2 lần!
   */
  async logMedicationDose(
    user: RequestUser,
    prescriptionItemId: string,
    input: { scheduledDate: string; scheduledTime: string; note?: string },
  ) {
    const item = await this.prisma.prescriptionItem.findUnique({
      where: { id: prescriptionItemId },
      include: {
        prescription: {
          include: {
            medicalRecord: { select: { petId: true } },
          },
        },
      },
    });

    if (!item) {
      throw new NotFoundException('Không tìm thấy mục thuốc trong đơn');
    }

    const petId = item.prescription.medicalRecord.petId;
    const pet = await this.verifyPetAccess(user, petId);

    const existingLog = await this.prisma.medicationDoseLog.findUnique({
      where: {
        prescriptionItemId_scheduledDate_scheduledTime: {
          prescriptionItemId,
          scheduledDate: input.scheduledDate,
          scheduledTime: input.scheduledTime,
        },
      },
      include: { completedBy: { select: { fullName: true } } },
    });

    if (existingLog) {
      const timeStr = existingLog.completedAt.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      return {
        alreadyCompleted: true,
        completedByName: existingLog.completedBy.fullName,
        completedAt: existingLog.completedAt.toISOString(),
        message: `⚠️ Dừng lại nhé! Cữ ${input.scheduledTime} (${item.medicineName}) đã được ${existingLog.completedBy.fullName} cho bé ${pet.name} uống lúc ${timeStr} rồi!`,
      };
    }

    const createdLog = await this.prisma.medicationDoseLog.create({
      data: {
        prescriptionItemId,
        scheduledDate: input.scheduledDate,
        scheduledTime: input.scheduledTime,
        completedByUserId: user.userId,
        note: input.note ?? null,
      },
      include: { completedBy: { select: { fullName: true } } },
    });

    const payload = {
      prescriptionItemId,
      medicineName: item.medicineName,
      scheduledDate: input.scheduledDate,
      scheduledTime: input.scheduledTime,
      completedByName: createdLog.completedBy.fullName,
      completedAt: createdLog.completedAt.toISOString(),
    };

    this.gateway.emitFamilyMedicationSynced(petId, payload);

    await this.notifyFamily(
      pet.ownerId,
      pet.coOwners.map((c) => c.userId!),
      `💊 Bé ${pet.name} vừa uống thuốc ngoan!`,
      `${createdLog.completedBy.fullName} đã cho bé uống cữ ${input.scheduledTime} (${item.medicineName}). Cả nhà yên tâm không cho uống lặp lại nhé!`,
      'FAMILY_MEDICATION_SYNC',
    );

    return {
      alreadyCompleted: false,
      ...payload,
      message: `🌟 Bé ${pet.name} giỏi quá! Đã báo cho cả gia đình biết cữ ${input.scheduledTime} đã hoàn thành!`,
    };
  }

  async replyFollowUpCheck(
    user: RequestUser,
    followUpId: string,
    input: { ownerReplyNote: string; ownerPhotoUrls: string[] },
  ) {
    const check = await this.prisma.followUpCheck.findUnique({
      where: { id: followUpId },
      include: { medicalRecord: true },
    });
    if (!check) {
      throw new NotFoundException('Không tìm thấy phiếu hỏi thăm hậu khám');
    }
    await this.verifyPetAccess(user, check.medicalRecord.petId);

    return this.prisma.followUpCheck.update({
      where: { id: followUpId },
      data: {
        ownerReplyNote: input.ownerReplyNote,
        ownerPhotoUrls: input.ownerPhotoUrls,
        repliedAt: new Date(),
      },
    });
  }

  async vetReviewFollowUp(vetUser: RequestUser, followUpId: string, vetFeedbackNote: string) {
    const updated = await this.prisma.followUpCheck.update({
      where: { id: followUpId },
      data: { vetFeedbackNote },
      include: {
        medicalRecord: {
          include: {
            pet: {
              include: {
                coOwners: { where: { acceptedAt: { not: null }, userId: { not: null } } },
              },
            },
          },
        },
      },
    });

    const pet = updated.medicalRecord.pet;
    await this.notifyFamily(
      pet.ownerId,
      pet.coOwners.map((c) => c.userId!),
      `💬 Bác sĩ vừa phản hồi ảnh sau 3 ngày của bé ${pet.name}`,
      vetFeedbackNote,
      'VET_FOLLOWUP_FEEDBACK',
    );

    return updated;
  }

  /**
   * Ghi nhận tiêm chủng -> Tự động thưởng +30 Paw Coins & Mở khóa huy hiệu "Dũng Sĩ Tiêm Phòng Không Khóc"
   */
  async recordVaccination(vetOrOwner: RequestUser, input: RecordVaccinationInput) {
    const pet = await this.verifyPetAccess(vetOrOwner, input.petId);
    const vetProfile = await this.prisma.user.findUnique({ where: { id: vetOrOwner.userId } });

    const bonusCoins = BUSINESS_RULES.ONTIME_VACCINE_BONUS_COINS;

    const record = await this.prisma.$transaction(async (tx) => {
      const vac = await tx.vaccinationRecord.create({
        data: {
          petId: pet.id,
          vaccineName: input.vaccineName,
          doseNumber: input.doseNumber,
          batchNumber: input.batchNumber ?? null,
          administeredAt: input.administeredAt ? new Date(input.administeredAt) : new Date(),
          nextDueAt: input.nextDueAt ? new Date(input.nextDueAt) : null,
          vetName: vetProfile?.fullName ?? 'Bác sĩ Pawfect Care',
          clinicBranchName: input.clinicBranchName ?? 'Pawfect Care Clinic',
        },
      });

      if (input.nextDueAt) {
        await tx.careReminder.create({
          data: {
            petId: pet.id,
            type: PrismaReminderType.VACCINATION,
            title: `Nhắc tiêm mũi tiếp theo: ${input.vaccineName}`,
            dueAt: new Date(input.nextDueAt),
          },
        });
      }

      // Mở khóa tự động huy hiệu Dũng Sĩ Tiêm Phòng Không Khóc
      const heroBadge = await tx.avatarBadgeCatalog.findUnique({
        where: { code: 'BRAVE_VACCINE_HERO' },
      });
      if (heroBadge) {
        await tx.petAchievementBadge.upsert({
          where: { petId_badgeId: { petId: pet.id, badgeId: heroBadge.id } },
          update: {},
          create: { petId: pet.id, badgeId: heroBadge.id },
        });
      }

      const ownerUpdated = await tx.user.update({
        where: { id: pet.ownerId },
        data: { pawCoins: { increment: bonusCoins } },
      });
      await tx.pawCoinTransaction.create({
        data: {
          userId: pet.ownerId,
          type: PrismaCoinTxType.EARN_ONTIME_VACCINE,
          pointsDelta: bonusCoins,
          balanceAfter: ownerUpdated.pawCoins,
          referenceCode: vac.id,
          note: `Thưởng dẫn bé ${pet.name} đi tiêm phòng đúng phác đồ`,
        },
      });

      return vac;
    });

    return {
      vaccination: record,
      unlockedBadgeCode: 'BRAVE_VACCINE_HERO',
      bonusCoinsAwarded: bonusCoins,
    };
  }

  // --------------------------------------------------------------------------
  // TRẮC NGHIỆM 30 GIÂY "ĐỌC VỊ TRIỆU CHỨNG LÚC NỬA ĐÊM"
  // --------------------------------------------------------------------------

  async listSymptomTriageFlows(): Promise<SymptomTriageFlowDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listSymptomTriageFlows();
    }
    const flows = await this.prisma.symptomTriageFlow.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    });

    return flows.map((f) => ({
      id: f.id,
      code: f.code,
      symptomCategory: f.symptomCategory,
      title: f.title,
      iconEmoji: f.iconEmoji,
      questions: (f.questionsJson as unknown as TriageQuestionItem[]) || [],
      greenAdvice: f.greenAdvice,
      yellowAdvice: f.yellowAdvice,
      redEmergencyAdvice: f.redEmergencyAdvice,
    }));
  }

  async evaluateTriageFlow(code: string, selectedScores: number[]) {
    const flow = await this.prisma.symptomTriageFlow.findUnique({ where: { code } });
    if (!flow) {
      throw new NotFoundException('Không tìm thấy bài trắc nghiệm triệu chứng');
    }
    return evaluateSymptomTriageScore({
      selectedScores,
      flow,
    });
  }

  // --------------------------------------------------------------------------
  // CẤP CỨU KHẨN CẤP SOS REALTIME (BÁO ĐỘNG TỚI PHÒNG KHÁM GẦN NHẤT)
  // --------------------------------------------------------------------------

  async triggerSosAlert(user: RequestUser, input: TriggerSosAlertInput): Promise<SosAlertCardDto> {
    const pet = await this.verifyPetAccess(user, input.petId);
    const branches = await this.prisma.branch.findMany({ where: { isActive: true } });
    if (branches.length === 0) {
      throw new BadRequestException('Hiện chưa có cơ sở trực cấp cứu');
    }

    let targetBranch = branches.find((b) => b.id === input.branchId) || branches[0];
    if (!input.branchId && input.customerLat != null && input.customerLng != null) {
      let minKm = Number.POSITIVE_INFINITY;
      for (const b of branches) {
        if (b.latitude != null && b.longitude != null) {
          const dist = haversineKm(
            input.customerLat,
            input.customerLng,
            b.latitude,
            b.longitude,
          );
          if (dist < minKm) {
            minKm = dist;
            targetBranch = b;
          }
        }
      }
    }

    const created = await this.prisma.sosAlert.create({
      data: {
        branchId: targetBranch.id,
        customerId: user.userId,
        petId: pet.id,
        emergencyType: input.emergencyType,
        symptomSummary: input.symptomSummary,
        customerLat: input.customerLat ?? null,
        customerLng: input.customerLng ?? null,
        etaMinutes: input.etaMinutes ?? 12,
        status: PrismaSosStatus.INCOMING,
      },
      include: {
        branch: { select: { name: true } },
        customer: { select: { fullName: true, phone: true } },
        pet: { include: { allergies: true } },
      },
    });

    const dto = this.mapSosDto(created);
    this.gateway.emitIncomingSos(dto);
    return dto;
  }

  async listSosAlerts(branchId?: string): Promise<SosAlertCardDto[]> {
    if (!this.prisma.isDatabaseConnected && this.liveAdapter) {
      return this.liveAdapter.listSosAlerts(
        {
          userId: 'system-admin',
          phone: '0900000001',
          role: UserRole.ADMIN,
          branchId: branchId ?? null,
        },
        branchId,
      );
    }
    const alerts = await this.prisma.sosAlert.findMany({
      where: {
        ...(branchId ? { branchId } : {}),
        status: { in: [PrismaSosStatus.INCOMING, PrismaSosStatus.ACKNOWLEDGED, PrismaSosStatus.ADMITTED] },
      },
      include: {
        branch: { select: { name: true } },
        customer: { select: { fullName: true, phone: true } },
        pet: { include: { allergies: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return alerts.map((a) => this.mapSosDto(a));
  }

  async acknowledgeOrUpdateSos(
    _staffUser: RequestUser,
    sosId: string,
    status: SosAlertStatus,
  ): Promise<SosAlertCardDto> {
    const updated = await this.prisma.sosAlert.update({
      where: { id: sosId },
      data: {
        status: status as unknown as PrismaSosStatus,
        acknowledgedAt: new Date(),
      },
      include: {
        branch: { select: { name: true } },
        customer: { select: { fullName: true, phone: true } },
        pet: { include: { allergies: true } },
      },
    });

    const dto = this.mapSosDto(updated);
    this.gateway.emitSosUpdated(dto);
    return dto;
  }

  private mapSosDto(alert: {
    id: string;
    branchId: string;
    branch: { name: string };
    customer: { fullName: string; phone: string };
    petId: string;
    pet: {
      name: string;
      species: string;
      breed: string;
      weightKg: number;
      allergies: { allergenName: string; severity: string }[];
    };
    emergencyType: string;
    symptomSummary: string;
    etaMinutes: number | null;
    status: string;
    acknowledgedAt: Date | null;
    createdAt: Date;
  }): SosAlertCardDto {
    return {
      id: alert.id,
      branchId: alert.branchId,
      branchName: alert.branch.name,
      customerName: alert.customer.fullName,
      customerPhone: alert.customer.phone,
      petId: alert.petId,
      petName: alert.pet.name,
      petSpecies: alert.pet.species as unknown as PetSpecies,
      petBreed: alert.pet.breed,
      petWeightKg: alert.pet.weightKg,
      criticalAllergies: alert.pet.allergies.map((a) => `${a.allergenName} (${a.severity})`),
      emergencyType: alert.emergencyType,
      symptomSummary: alert.symptomSummary,
      etaMinutes: alert.etaMinutes,
      status: alert.status as unknown as SosAlertStatus,
      acknowledgedAt: alert.acknowledgedAt?.toISOString() ?? null,
      createdAt: alert.createdAt.toISOString(),
    };
  }

  private async notifyFamily(
    ownerId: string,
    coOwnerIds: string[],
    title: string,
    body: string,
    category: string,
  ) {
    const ids = Array.from(new Set([ownerId, ...coOwnerIds.filter(Boolean)]));
    if (ids.length === 0) return;
    await this.prisma.notification.createMany({
      data: ids.map((userId) => ({ userId, title, body, category })),
    });
  }
}
