import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  AnalyticsPeriod,
  buildExecutiveAnalyticsCsv,
  buildVietQrTransferPayload,
  calculateOrderPricingPreview,
  CoatLength,
  computeLifecycleCarePlan,
  computeSpaQuoteForPet,
  evaluateMembershipTierByCoins,
  evaluateProductSafetyForPet,
  evaluateSymptomTriageScore,
  FIRST_AID_GUIDES_60S,
  isMascotSleepingHour,
  isWebRouteAllowedForRole,
  maskCustomerPhoneForRole,
  MembershipTier,
  OrderFulfillmentType,
  OrderStatus,
  PAWFECT_THEME,
  PaymentMethod,
  PetSafetyMatchStatus,
  PetSpecies,
  PreCheckFlag,
  resolveHomePortalForRole,
  ServiceCategory,
  SPA_STAGE_TIMELINE,
  TriageTrafficLight,
  UserRole,
} from '@pawfect/shared';
import { AuthRateLimiterService } from '../common/auth/auth-rate-limiter.service';
import { JwtTokenService } from '../common/auth/jwt-token.service';
import { ReviewsNotificationsService } from '../modules/analytics/reviews-notifications.service';
import { AuthService } from '../modules/auth/auth.service';
import { CustomerProfileService } from '../modules/auth/customer-profile.service';
import { PetsService } from '../modules/pets/pets.service';
import { ShopOrdersService } from '../modules/shop/shop-orders.service';
import { SpaOperationsService } from '../modules/spa/spa-operations.service';
import { VetClinicService } from '../modules/vet/vet-clinic.service';

describe('Pawfect Care v1.0.0 — Automated Business Flows & Operational Edge-Case Suite', () => {
  // ==========================================================================
  // 1. LUỒNG 1: SPA PRICING, HAPPY HOUR, 5-STEP TRACKER, SHOP BUNDLE, COINS & REVIEW
  // ==========================================================================
  describe('Flow 1: Pet ID -> Spa Quote & Happy Hour -> 5-Step Tracker -> Shop Pickup Bundle -> Paw Coins -> Review', () => {
    it('computes dynamic Spa price & tub duration by Species + Weight + Double/Long Coat', () => {
      const poodleQuote = computeSpaQuoteForPet({
        species: PetSpecies.DOG,
        weightKg: 4.5,
        coatLength: CoatLength.LONG,
        service: {
          basePriceVnd: 200_000,
          baseDurationMin: 60,
          priceTiers: [
            {
              id: 'tier-dog-s',
              species: PetSpecies.DOG,
              minWeightKg: 0,
              maxWeightKg: 5,
              coatLength: null,
              priceVnd: 250_000,
              durationMin: 75,
            },
            {
              id: 'tier-dog-l',
              species: PetSpecies.DOG,
              minWeightKg: 15,
              maxWeightKg: 35,
              coatLength: null,
              priceVnd: 520_000,
              durationMin: 120,
            },
          ],
        },
      });

      // 250k + 10% long-coat surcharge = 275k; 75m + 15m drying = 90m
      assert.equal(poodleQuote.quotedPriceVnd, 275_000);
      assert.equal(poodleQuote.estimatedDurationMin, 90);
      assert.ok(poodleQuote.coatAdjustmentNote?.includes('+15 phút'));
      assert.equal(SPA_STAGE_TIMELINE.length, 5);
    });

    it('applies -5% discount and 0đ shipping when bundling Shop order with Spa Pickup & generates VietQR', () => {
      const bundlePricing = calculateOrderPricingPreview({
        subtotalVnd: 400_000,
        fulfillmentType: OrderFulfillmentType.SPA_PICKUP_BUNDLE,
      });

      assert.equal(bundlePricing.discountVnd, 20_000);
      assert.equal(bundlePricing.shippingFeeVnd, 0);
      assert.equal(bundlePricing.totalVnd, 380_000);

      const qr = buildVietQrTransferPayload({
        bankId: 'MB',
        accountNo: '0000123456789',
        accountName: 'PAWFECT CARE CENTER',
        amountVnd: bundlePricing.totalVnd,
        orderCode: 'ORD-20261212-AB12',
      });
      assert.ok(qr.qrImageUrl.includes('380000'));
      assert.equal(qr.transferContent, 'PAWFECT ORD-20261212-AB12');
    });

    it('upgrades Membership Tier accurately as Paw Coins accumulate across Spa, Vet & Shop', () => {
      assert.equal(evaluateMembershipTierByCoins(40).tier, MembershipTier.MEMBER);
      assert.equal(evaluateMembershipTierByCoins(150).tier, MembershipTier.SILVER);
      assert.equal(evaluateMembershipTierByCoins(340).tier, MembershipTier.GOLD);
      assert.equal(evaluateMembershipTierByCoins(780).tier, MembershipTier.DIAMOND);
    });

    it('enforces Rule 4.1.4: blocks review before COMPLETED, awards +5 Paw Coins once, and blocks duplicate review', async () => {
      let storedReview: Record<string, unknown> | null = null;
      let staffRatingUpdated = false;
      let userCoins = 340;

      const mockPrisma = {
        appointment: {
          findUnique: async ({ where }: { where: { id: string } }) => {
            if (where.id === 'appt-in-progress') {
              return {
                id: 'appt-in-progress',
                customerId: 'cust-1',
                status: 'IN_PROGRESS',
                pet: { id: 'pet-mochi', name: 'Mochi', species: 'DOG', ownerId: 'cust-1', coOwners: [] },
                service: { name: 'Tắm & Cắt tỉa', category: ServiceCategory.SPA_GROOMING },
                branch: { id: 'br-q1', name: 'Pawfect Q1' },
                assignedStaff: null,
                review: null,
              };
            }
            return {
              id: 'appt-done-1',
              branchId: 'br-q1',
              customerId: 'cust-1',
              status: 'COMPLETED',
              pet: { id: 'pet-mochi', name: 'Mochi', species: 'DOG', ownerId: 'cust-1', coOwners: [] },
              service: { name: 'Tắm & Cắt tỉa', category: ServiceCategory.SPA_GROOMING },
              branch: { id: 'br-q1', name: 'Pawfect Q1' },
              assignedStaff: {
                fullName: 'Trần Khánh Linh',
                role: UserRole.GROOMER,
                staffProfile: { id: 'sp-linh', title: 'Master Groomer' },
              },
              review: storedReview,
            };
          },
        },
        $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
          const tx = {
            review: {
              create: async ({ data }: { data: Record<string, unknown> }) => {
                storedReview = {
                  id: 'rev-101',
                  ...data,
                  createdAt: new Date(),
                  customer: { fullName: 'Mẹ Thảo Vy' },
                  staffProfile: {
                    title: 'Master Groomer',
                    user: { fullName: 'Trần Khánh Linh', role: UserRole.GROOMER },
                  },
                  appointment: {
                    branchId: 'br-q1',
                    branch: { name: 'Pawfect Q1' },
                    service: { name: 'Tắm & Cắt tỉa', category: ServiceCategory.SPA_GROOMING },
                    pet: { id: 'pet-mochi', name: 'Mochi', species: 'DOG' },
                    assignedStaff: { fullName: 'Trần Khánh Linh', role: UserRole.GROOMER },
                  },
                };
                return storedReview;
              },
              aggregate: async () => ({ _avg: { rating: 4.98 }, _count: { rating: 25 } }),
            },
            staffProfile: {
              update: async () => {
                staffRatingUpdated = true;
              },
            },
            user: {
              findUniqueOrThrow: async () => ({ id: 'cust-1', pawCoins: userCoins }),
              update: async ({ data }: { data: { pawCoins: number } }) => {
                userCoins = data.pawCoins;
              },
            },
            pawCoinTransaction: { create: async () => ({}) },
            notification: { create: async () => ({}) },
          };
          return fn(tx);
        },
      };

      const reviewService = new ReviewsNotificationsService(mockPrisma as never);
      const customerUser = { userId: 'cust-1', phone: '0912345678', role: UserRole.CUSTOMER };

      // 1) Block review on IN_PROGRESS appointment
      await assert.rejects(
        () =>
          reviewService.createServiceReview(customerUser, {
            appointmentId: 'appt-in-progress',
            rating: 5,
            comment: 'Chưa tắm xong',
          }),
        /COMPLETED/,
      );

      // 2) Succeed on COMPLETED appointment -> +5 Paw Coins & updates staff rating
      const created = await reviewService.createServiceReview(customerUser, {
        appointmentId: 'appt-done-1',
        rating: 5,
        quickTags: ['Tắm sạch thơm phức 🫧'],
        comment: 'Cắt form tròn xoe siêu xinh!',
      });
      assert.equal(created.bonusCoinsEarned, 5);
      assert.equal(created.newPawCoinsBalance, 345);
      assert.equal(staffRatingUpdated, true);

      // 3) Block second review on the same appointment (Rule 4.1.4)
      await assert.rejects(
        () =>
          reviewService.createServiceReview(customerUser, {
            appointmentId: 'appt-done-1',
            rating: 5,
            comment: 'Đánh giá lần 2',
          }),
        /1 lần duy nhất/,
      );
    });
  });

  // ==========================================================================
  // 2. LUỒNG 2: 30S SYMPTOM TRIAGE, SOS, FAMILY MEDICATION SYNC & ALLERGY DIET
  // ==========================================================================
  describe('Flow 2: 30s Triage & SOS -> Family Medication Anti-Duplicate Guard -> Allergy & Vet Diet Filter', () => {
    it('evaluates 30-second Midnight Symptom Triage into Green / Yellow / Red SOS traffic lights', () => {
      const sampleFlow = {
        greenAdvice: 'Theo dõi tại nhà',
        yellowAdvice: 'Đặt lịch khám sớm',
        redEmergencyAdvice: 'Bấm SOS cấp cứu ngay lập tức!',
      };

      const green = evaluateSymptomTriageScore({ selectedScores: [0, 1, 1], flow: sampleFlow });
      const yellow = evaluateSymptomTriageScore({ selectedScores: [2, 2, 1], flow: sampleFlow });
      const red = evaluateSymptomTriageScore({ selectedScores: [4, 3, 3], flow: sampleFlow });

      assert.equal(green.trafficLight, TriageTrafficLight.GREEN);
      assert.equal(yellow.trafficLight, TriageTrafficLight.YELLOW);
      assert.equal(red.trafficLight, TriageTrafficLight.RED_SOS);
      assert.equal(red.recommendedAction, 'TRIGGER_SOS_NOW');
      assert.ok(FIRST_AID_GUIDES_60S.length >= 3);
    });

    it('prevents duplicate antibiotic dosing when Dad tries to log a dose Mom already gave ("Ba Mẹ Cùng Chăm")', async () => {
      const completedTime = new Date('2026-12-12T08:05:00.000Z');
      const mockPrisma = {
        prescriptionItem: {
          findUnique: async () => ({
            id: 'rx-item-1',
            medicineName: 'Kháng sinh Amoxicillin 250mg',
            prescription: {
              medicalRecord: { petId: 'pet-mochi' },
            },
          }),
        },
        pet: {
          findUnique: async () => ({
            id: 'pet-mochi',
            name: 'Mochi',
            ownerId: 'cust-mom',
            isActive: true,
            coOwners: [{ userId: 'cust-dad', acceptedAt: new Date() }],
          }),
        },
        medicationDoseLog: {
          findUnique: async () => ({
            id: 'dose-log-morning',
            completedAt: completedTime,
            completedBy: { fullName: 'Mẹ Thảo Vy' },
          }),
        },
      };

      const vetService = new VetClinicService(mockPrisma as never, {} as never);
      const dadUser = { userId: 'cust-dad', phone: '0912345679', role: UserRole.CUSTOMER };

      const duplicateAttempt = await vetService.logMedicationDose(dadUser, 'rx-item-1', {
        scheduledDate: '2026-12-12',
        scheduledTime: '08:00',
      });

      assert.equal(duplicateAttempt.alreadyCompleted, true);
      assert.equal(duplicateAttempt.completedByName, 'Mẹ Thảo Vy');
      assert.ok(duplicateAttempt.message.includes('Mẹ Thảo Vy'));
    });

    it('flags ALLERGY_WARNING for chicken-allergic pets, VET_RECOMMENDED for prescribed kibble & computes Smart Pantry days', () => {
      const chickenSnack = evaluateProductSafetyForPet({
        petName: 'Mochi',
        petSpecies: PetSpecies.DOG,
        petWeightKg: 4.5,
        petAllergenNames: ['Thịt gà', 'Đạm bò'],
        vetRecommendedSkusOrIds: ['RC-HYPO-2KG'],
        product: {
          id: 'prd-chicken',
          sku: 'SNACK-CHICKEN-100',
          targetSpecies: [PetSpecies.DOG],
          ingredients: ['Ức gà sấy lạnh 95%', 'Vitamin E'],
          isVetPrescription: false,
        },
      });
      assert.equal(chickenSnack.status, PetSafetyMatchStatus.ALLERGY_WARNING);
      assert.deepEqual(chickenSnack.matchedAllergens, ['Thịt gà']);

      const vetHypoKibble = evaluateProductSafetyForPet({
        petName: 'Mochi',
        petSpecies: PetSpecies.DOG,
        petWeightKg: 4.5,
        petAllergenNames: ['Thịt gà'],
        vetRecommendedSkusOrIds: ['RC-HYPO-2KG'],
        product: {
          id: 'prd-hypo',
          sku: 'RC-HYPO-2KG',
          targetSpecies: [PetSpecies.DOG],
          ingredients: ['Đạm đậu nành thủy phân', 'Dầu cá hồi Omega-3'],
          isVetPrescription: true,
          packageWeightGrams: 2000,
          dailyGramPerKg: 20, // 4.5kg * 20g = 90g/day => floor(2000 / 90) = 22 days
        },
      });
      assert.equal(vetHypoKibble.status, PetSafetyMatchStatus.VET_RECOMMENDED);
      assert.equal(vetHypoKibble.estimatedFeedingDays, 22);

      const seniorLifecycle = computeLifecycleCarePlan({
        species: PetSpecies.CAT,
        birthDateIso: '2017-01-10T00:00:00.000Z',
        isNeutered: true,
        lastVaccineDateIso: '2025-12-01T00:00:00.000Z',
      });
      assert.ok(seniorLifecycle.some((item) => item.type === 'SENIOR_BLOODWORK'));
    });
  });

  // ==========================================================================
  // 3. LUỒNG 3: CÁC CA NGOẠI LỆ VẬN HÀNH & BẢO MẬT (RULES 4.1.1 -> 4.1.5 + QR)
  // ==========================================================================
  describe('Flow 3: Operational Edge Cases (Combo Refund, Stock Restore, InternalNote Privacy & Lost-Pet QR)', () => {
    it('Rule 4.1.1: refunds 1 Combo Pass stamp automatically when cancelling a Spa appointment >= 2h before', async () => {
      let passDecremented = false;
      let usageMarkedRefunded = false;
      const futureTime = new Date(Date.now() + 6 * 3600_000); // +6h ahead (>= 2h rule)

      const baseMockAppt = {
        id: 'appt-combo-1',
        bookingCode: 'SPA-20261212-C1',
        branchId: 'br-q1',
        customerId: 'cust-1',
        petId: 'pet-mochi',
        serviceId: 'srv-bath',
        assignedStaffUserId: null,
        groomingStyleId: null,
        scheduledAt: futureTime,
        estimatedEndAt: new Date(futureTime.getTime() + 3600_000),
        estimatedDurationMin: 60,
        status: 'CONFIRMED',
        currentSpaStage: null,
        originalPriceVnd: 250_000,
        happyHourDiscountVnd: 0,
        finalPriceVnd: 0,
        customerNote: null,
        cancelReason: null,
        branch: { name: 'Pawfect Q1' },
        customer: { fullName: 'Mẹ Thảo Vy', phone: '0912345678' },
        pet: {
          id: 'pet-mochi',
          ownerId: 'cust-1',
          name: 'Mochi',
          species: 'DOG',
          breed: 'Poodle',
          weightKg: 4.5,
          coatLength: 'LONG',
          coOwners: [],
          allergies: [],
          internalNotes: [],
          groomingFormula: null,
        },
        service: { name: 'Tắm Thảo Dược', iconEmoji: '🫧' },
        assignedStaff: null,
        groomingStyle: null,
        preCheck: null,
        trackingSteps: [],
        spaReportCard: null,
      };

      const mockPrisma = {
        appointment: {
          findUnique: async () => baseMockAppt,
        },
        $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
          const tx = {
            comboUsageLog: {
              findUnique: async () => ({
                id: 'usage-1',
                comboPassId: 'pass-mochi-01',
                appointmentId: 'appt-combo-1',
                action: 'REDEEM_STAMP',
              }),
              update: async ({ data }: { data: { action: string } }) => {
                if (data.action === 'REFUND_CANCEL') usageMarkedRefunded = true;
              },
            },
            customerComboPass: {
              update: async ({ data }: { data: { usedSessions: { decrement: number } } }) => {
                if (data.usedSessions.decrement === 1) passDecremented = true;
              },
            },
            appointment: {
              update: async () => ({ ...baseMockAppt, status: 'CANCELLED', cancelReason: 'Bận đột xuất' }),
            },
          };
          return fn(tx);
        },
      };

      const spaService = new SpaOperationsService(mockPrisma as never, { emitStageUpdate: () => {} } as never);
      const customer = { userId: 'cust-1', phone: '0912345678', role: UserRole.CUSTOMER };

      const cancelled = await spaService.cancelBooking(customer, 'appt-combo-1', 'Bận đột xuất');
      assert.equal(cancelled.status, 'CANCELLED');
      assert.equal(passDecremented, true);
      assert.equal(usageMarkedRefunded, true);
    });

    it('Rule 4.1.3: restores BranchInventory stock & records AuditLog when an Order is cancelled', async () => {
      let stockRestoredQty = 0;
      let auditRecorded = false;

      const mockOrderRecord = {
        id: 'ord-99',
        orderCode: 'ORD-99',
        branchId: 'br-q1',
        customerId: 'cust-1',
        forPetId: 'pet-mochi',
        linkedAppointmentId: null,
        fulfillmentType: OrderFulfillmentType.HOME_DELIVERY,
        status: 'CONFIRMED',
        paymentMethod: PaymentMethod.COD,
        paymentStatus: 'UNPAID',
        subtotalVnd: 580_000,
        discountVnd: 0,
        shippingFeeVnd: 25_000,
        totalVnd: 605_000,
        shippingAddress: 'Quận 1, TP.HCM',
        vietQrPayload: null,
        note: null,
        createdAt: new Date(),
        branch: { name: 'Pawfect Q1' },
        customer: { fullName: 'Mẹ Thảo Vy', phone: '0912345678' },
        forPet: { name: 'Mochi' },
        linkedAppointment: null,
        items: [
          {
            id: 'oi-1',
            productId: 'prd-rc-hypo',
            quantity: 2,
            unitPriceVnd: 290_000,
            safetyFlagSnapshot: 'VET_RECOMMENDED',
            product: { name: 'Hạt Royal Canin Hypoallergenic 2kg' },
          },
        ],
      };

      const mockPrisma = {
        order: {
          findUnique: async () => mockOrderRecord,
        },
        $transaction: async (fn: (tx: unknown) => Promise<unknown>) => {
          const tx = {
            branchInventory: {
              updateMany: async ({ data }: { data: { quantity: { increment: number } } }) => {
                stockRestoredQty += data.quantity.increment;
              },
            },
            order: {
              update: async () => {
                mockOrderRecord.status = OrderStatus.CANCELLED;
              },
            },
            auditLog: {
              create: async () => {
                auditRecorded = true;
              },
            },
          };
          return fn(tx);
        },
      };

      const shopOrdersService = new ShopOrdersService(
        mockPrisma as never,
        {} as never,
        { get: (_k: string, def: string) => def } as never,
      );
      const receptionist = { userId: 'staff-rec-1', phone: '0900000002', role: UserRole.RECEPTIONIST };

      const res = await shopOrdersService.cancelOrder(receptionist, 'ord-99', 'Khách đổi sang nhận tại quầy');
      assert.equal(res.status, OrderStatus.CANCELLED);
      assert.equal(stockRestoredQty, 2);
      assert.equal(auditRecorded, true);
    });

    it('Rule 4.1.5 & Smart QR Tag: strips PetInternalNote from CUSTOMER responses while showing to GROOMER & sends GPS alert to family', async () => {
      const notificationsSent: unknown[] = [];

      const mockPetRow = {
        id: 'pet-mochi',
        ownerId: 'cust-mom',
        name: 'Mochi',
        species: 'DOG',
        breed: 'Toy Poodle',
        gender: 'FEMALE',
        birthDate: new Date('2024-06-15T00:00:00.000Z'),
        weightKg: 4.5,
        coatLength: 'LONG',
        isNeutered: true,
        avatarUrl: null,
        equippedFrameCode: 'CROWN_VIP',
        personalityTags: ['Quấn người'],
        qrTagCode: 'PAWTAG-MOCHI-01',
        emergencyContactNote: 'Bé dị ứng thịt gà, xin gọi Mẹ Thảo Vy ngay!',
        isActive: true,
        owner: { id: 'cust-mom', fullName: 'Mẹ Thảo Vy', phone: '0912345678' },
        weightLogs: [],
        allergies: [
          {
            id: 'alg-1',
            category: 'FOOD',
            allergenName: 'Thịt gà',
            severity: 'SEVERE',
            reactionNote: 'Nổi mẩn đỏ tai',
          },
        ],
        coOwners: [
          {
            id: 'co-1',
            userId: 'cust-dad',
            relationLabel: 'Ba Gia Bảo',
            role: 'FAMILY_MEMBER',
            inviteCode: 'FAM-8899',
            acceptedAt: new Date(),
            user: { fullName: 'Hoàng Gia Bảo', phone: '0912345679' },
          },
        ],
        achievements: [],
        groomingFormula: null,
        internalNotes: [
          {
            id: 'note-secret-1',
            warningTag: 'SENSITIVE_DRYER',
            content: 'Bé giật mình khi sấy gió mạnh ở tai, cần dùng loa sấy êm mức 1.',
            isPinned: true,
            createdAt: new Date(),
            author: { fullName: 'Master Groomer Linh' },
          },
        ],
      };

      const mockPrisma = {
        pet: {
          findUnique: async () => mockPetRow,
        },
        branch: {
          findMany: async () => [
            { name: 'Pawfect Flagship Q1', phone: '19006868', address: '128 Nguyễn Huệ, Q1' },
          ],
        },
        notification: {
          createMany: async ({ data }: { data: unknown[] }) => {
            notificationsSent.push(...data);
          },
        },
      };

      const petsService = new PetsService(mockPrisma as never);

      // 1) CUSTOMER must NEVER see internalNotes (Rule 4.1.5)
      const customerView = await petsService.getPetById(
        { userId: 'cust-mom', phone: '0912345678', role: UserRole.CUSTOMER },
        'pet-mochi',
      );
      assert.equal(customerView.internalNotes, undefined);

      // 2) GROOMER MUST see internalNotes for safety before bathing, BUT customer phone MUST be masked (PII protection)
      const groomerView = await petsService.getPetById(
        { userId: 'staff-linh', phone: '0900000003', role: UserRole.GROOMER },
        'pet-mochi',
      );
      assert.equal(groomerView.internalNotes?.length, 1);
      assert.equal(groomerView.internalNotes?.[0].warningTag, 'SENSITIVE_DRYER');
      assert.equal(groomerView.ownerPhone, '0912***678');

      // 3) Public Lost-Pet QR Tag scan & GPS location report alerts BOTH Mom & Dad
      const publicTag = await petsService.getPublicPetTag('pawtag-mochi-01');
      assert.equal(publicTag.petName, 'Mochi');
      assert.equal(publicTag.familyContacts.length, 2);

      const gpsReport = await petsService.reportFoundPetLocation('pawtag-mochi-01', {
        finderName: 'Anh Minh Bảo Vệ Công Viên',
        finderPhone: '0988776655',
        latitude: 10.7769,
        longitude: 106.7009,
        message: 'Bé đang ở cổng công viên Tao Đàn, rất ngoan!',
      });
      assert.equal(gpsReport.sentToFamilyCount, 2);
      assert.equal(notificationsSent.length, 2);
      assert.ok(gpsReport.mapsLink?.includes('10.7769,106.7009'));
    });

    it('verifies Pawfect Pastel & Warm Cream Design Tokens, Mascot Clock & Executive CSV UTF-8 BOM', () => {
      assert.equal(PAWFECT_THEME.colors.backgroundCream, '#FFFBF5');
      assert.equal(PAWFECT_THEME.colors.textCocoa, '#4A3728');
      assert.equal(PAWFECT_THEME.colors.primaryPeachPaw, '#FF8A7A');
      assert.equal(isMascotSleepingHour(22), true);
      assert.equal(isMascotSleepingHour(10), false);

      const csv = buildExecutiveAnalyticsCsv({
        period: '30D' as AnalyticsPeriod,
        selectedBranchId: null,
        generatedAt: '2026-12-12T10:00:00.000Z',
        summary: {
          totalRevenueVnd: 150_000_000,
          revenueGrowthPercent: 18.5,
          spaRevenueVnd: 65_000_000,
          vetRevenueVnd: 45_000_000,
          shopRevenueVnd: 40_000_000,
          comboUpfrontCashflowVnd: 20_000_000,
          spaSlotOccupancyPercent: 82.4,
          completedAppointmentsCount: 210,
          completedOrdersCount: 145,
          averageStarRating: 4.97,
          activeChurnRiskCount: 2,
          lowStockAlertCount: 1,
        },
        pillarBreakdown: [],
        dailyTrend: [],
        branchComparison: [],
        staffKpis: [],
        churnRiskCustomers: [],
        topProducts: [],
        lowStockItems: [],
      });
      assert.equal(csv.startsWith('\uFEFF'), true);
      assert.ok(csv.includes('BAO CAO QUAN TRI CHUOI PAWFECT CARE CENTER'));
    });
  });

  // ==========================================================================
  // 4. LUỒNG 4 (v1.2.0): GOOGLE OAUTH, PERSISTENT CUSTOMER PROFILE, 4-PORTAL RBAC & RATE LIMIT
  // ==========================================================================
  describe('Flow 4: Google OAuth Sign-In, Persistent Customer Profile/Addresses, 4-Portal Isolation & Brute-Force Guard', () => {
    it('enforces strict 4-Portal Web Route Isolation Matrix & PII Phone Masking for Groomers', () => {
      // Home portals are completely separated per role
      assert.equal(resolveHomePortalForRole(UserRole.ADMIN), '/portal/admin');
      assert.equal(resolveHomePortalForRole(UserRole.RECEPTIONIST), '/portal/reception');
      assert.equal(resolveHomePortalForRole(UserRole.GROOMER), '/portal/groomer');
      assert.equal(resolveHomePortalForRole(UserRole.VET), '/portal/vet');

      // Groomer is STRICTLY BLOCKED from Executive Dashboard, Staff Payroll, POS, Inventory & Vet Clinic
      assert.equal(isWebRouteAllowedForRole('/dashboard', UserRole.GROOMER), false);
      assert.equal(isWebRouteAllowedForRole('/staff-kpi', UserRole.GROOMER), false);
      assert.equal(isWebRouteAllowedForRole('/staff-accounts', UserRole.GROOMER), false);
      assert.equal(isWebRouteAllowedForRole('/pos-shop', UserRole.GROOMER), false);
      assert.equal(isWebRouteAllowedForRole('/vet-clinic', UserRole.GROOMER), false);
      assert.equal(isWebRouteAllowedForRole('/spa-board', UserRole.GROOMER), true);

      // Vet is BLOCKED from Executive Dashboard & POS; Receptionist is BLOCKED from Dashboard & Vet prescribing
      assert.equal(isWebRouteAllowedForRole('/dashboard', UserRole.VET), false);
      assert.equal(isWebRouteAllowedForRole('/vet-clinic', UserRole.VET), true);
      assert.equal(isWebRouteAllowedForRole('/dashboard', UserRole.RECEPTIONIST), false);
      assert.equal(isWebRouteAllowedForRole('/vet-clinic', UserRole.RECEPTIONIST), false);
      assert.equal(isWebRouteAllowedForRole('/pos-shop', UserRole.RECEPTIONIST), true);

      // PII Masking hides VIP customer phone numbers from Groomer while keeping visible for Receptionist/Admin
      assert.equal(maskCustomerPhoneForRole('0912345678', UserRole.GROOMER), '0912***678');
      assert.equal(maskCustomerPhoneForRole('0912345678', UserRole.RECEPTIONIST), '0912345678');
    });

    it('locks out brute-force password guessing after 5 consecutive failures (HTTP 429)', () => {
      const limiter = new AuthRateLimiterService();
      const targetKey = '203.0.113.9:admin@pawfectcare.vn';

      for (let i = 0; i < 5; i++) {
        limiter.assertNotLocked(targetKey);
        limiter.recordFailure(targetKey);
      }

      assert.throws(() => limiter.assertNotLocked(targetKey), /tạm khóa chống dò mật khẩu/);
      limiter.reset(targetKey);
      assert.doesNotThrow(() => limiter.assertNotLocked(targetKey));
    });

    it('authenticates Google Sign-In (auto-linking existing email or provisioning new customer) & persists Customer Profile + Addresses', async () => {
      let savedUser: Record<string, unknown> | null = null;
      const savedAddresses: {
        id: string;
        label: string;
        recipientName: string;
        recipientPhone: string;
        fullAddress: string;
        wardDistrict: string | null;
        city: string;
        note: string | null;
        isDefault: boolean;
      }[] = [];

      const mockConfig = {
        get: (key: string, fallback: string) => (key === 'NODE_ENV' ? 'development' : fallback),
      };

      const mockPrisma = {
        user: {
          findFirst: async ({ where }: { where?: { id?: { not?: string } } }) => {
            if (where?.id?.not && savedUser && savedUser.id === where.id.not) {
              return null;
            }
            return savedUser;
          },
          create: async ({ data }: { data: Record<string, unknown> }) => {
            savedUser = {
              id: 'cust-google-1',
              ...data,
              membershipTier: MembershipTier.MEMBER,
              defaultBranchId: null,
              notifyMedication: true,
              notifySmartPantry: true,
              notifySpaRealtime: true,
              birthDate: null,
              createdAt: new Date(),
              staffProfile: null,
            };
            return savedUser;
          },
          update: async ({ data }: { data: Record<string, unknown> }) => {
            savedUser = { ...(savedUser || {}), ...data };
            return savedUser;
          },
          findUnique: async () => ({
            ...savedUser,
            defaultBranch: { name: 'Pawfect Care Quận 1' },
            savedAddresses,
            _count: {
              ownedPets: 1,
              coOwnedPets: 0,
              customerAppointments: 3,
              orders: 2,
              comboPasses: 1,
            },
          }),
        },
        customerAddress: {
          count: async () => savedAddresses.length,
          updateMany: async () => {
            for (const a of savedAddresses) a.isDefault = false;
          },
          create: async ({ data }: { data: Record<string, unknown> }) => {
            savedAddresses.push({
              id: `addr-${savedAddresses.length + 1}`,
              label: String(data.label),
              recipientName: String(data.recipientName),
              recipientPhone: String(data.recipientPhone),
              fullAddress: String(data.fullAddress),
              wardDistrict: (data.wardDistrict as string | null) ?? null,
              city: String(data.city),
              note: (data.note as string | null) ?? null,
              isDefault: Boolean(data.isDefault),
            });
          },
        },
        $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma),
      };

      const jwtService = new JwtTokenService(mockConfig as never);
      const authService = new AuthService(
        mockPrisma as never,
        jwtService,
        new AuthRateLimiterService(),
        mockConfig as never,
      );
      const profileService = new CustomerProfileService(mockPrisma as never);

      // 1) Sign in with Google for the first time -> creates CUSTOMER with +30 welcome coins & needsPhoneOnboarding = true
      const googleSession = await authService.signInWithGoogle({
        devMockGoogleProfile: {
          googleId: 'google-uid-998877',
          email: 'khachmoi.google@gmail.com',
          fullName: 'Lê Minh Anh',
          avatarUrl: 'https://lh3.googleusercontent.com/a/default-user',
        },
      });
      assert.equal(googleSession.user.email, 'khachmoi.google@gmail.com');
      assert.equal(googleSession.user.googleLinked, true);
      assert.equal(googleSession.user.needsPhoneOnboarding, true);
      assert.equal(googleSession.user.pawCoins, 30);

      // 2) Customer completes phone onboarding & saves favorite branch + delivery address
      await profileService.updateMyProfile('cust-google-1', {
        phone: '0938123456',
        defaultBranchId: 'br-q1',
      });
      const addresses = await profileService.addSavedAddress('cust-google-1', {
        label: 'Nhà riêng',
        recipientName: 'Lê Minh Anh',
        recipientPhone: '0938123456',
        fullAddress: '88 Nguyễn Huệ, Quận 1',
        city: 'TP. Hồ Chí Minh',
        isDefault: true,
      });

      assert.equal(addresses.length, 1);
      assert.equal(addresses[0].isDefault, true);

      const fullProfile = await profileService.getMyFullProfile('cust-google-1');
      assert.equal(fullProfile.phone, '0938123456');
      assert.equal(fullProfile.needsPhoneOnboarding, false);
      assert.equal(fullProfile.savedAddresses.length, 1);
    });
  });
});
