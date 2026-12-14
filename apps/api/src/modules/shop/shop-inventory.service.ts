import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  evaluateProductSafetyForPet,
  PetAgeGroup,
  PetSafetyMatchStatus,
  PetSpecies,
  ProductCategoryType,
  ShopProductCardDto,
  UpsertProductInput,
} from '@pawfect/shared';
import { PetAgeGroup as PrismaAgeGroup, PetSpecies as PrismaSpecies } from '@prisma/client';
import { LiveModulesAdapterService } from '../../common/live-center/live-modules-adapter.service';
import { PrismaService } from '../../common/prisma/prisma.service';

function slugifyVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const SAFETY_SORT_WEIGHT: Record<PetSafetyMatchStatus, number> = {
  [PetSafetyMatchStatus.VET_RECOMMENDED]: 1,
  [PetSafetyMatchStatus.SAFE_MATCH]: 2,
  [PetSafetyMatchStatus.SPECIES_MISMATCH]: 3,
  [PetSafetyMatchStatus.ALLERGY_WARNING]: 4,
};

@Injectable()
export class ShopInventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly liveAdapter: LiveModulesAdapterService,
  ) {}

  async listCategories() {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listShopCategories();
    }
    return this.prisma.productCategory.findMany({
      orderBy: { sortOrder: 'asc' },
    });
  }

  async listProducts(params: {
    branchId?: string;
    categorySlug?: string;
    search?: string;
    petId?: string;
    lowStockOnly?: boolean;
  }): Promise<ShopProductCardDto[]> {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.listShopProducts({
        search: params.search,
        lowStockOnly: params.lowStockOnly,
      });
    }
    let targetBranchId = params.branchId;
    if (!targetBranchId) {
      const firstBranch = await this.prisma.branch.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
      });
      targetBranchId = firstBranch?.id;
    }

    // Nếu có chọn Pet ID -> tải danh sách Dị ứng & Sản phẩm Bác sĩ chỉ định gần nhất của bé
    let petContext: {
      name: string;
      species: PetSpecies;
      weightKg: number;
      allergens: string[];
      vetRecommendedSkusOrIds: string[];
    } | null = null;

    if (params.petId) {
      const pet = await this.prisma.pet.findUnique({
        where: { id: params.petId },
        include: {
          allergies: true,
          medicalRecords: {
            include: { prescription: true },
            orderBy: { visitDate: 'desc' },
            take: 3,
          },
        },
      });

      if (pet) {
        const vetSkus = pet.medicalRecords.flatMap(
          (r) => r.prescription?.recommendedProductIds ?? [],
        );
        petContext = {
          name: pet.name,
          species: pet.species as unknown as PetSpecies,
          weightKg: pet.weightKg,
          allergens: pet.allergies.map((a) => a.allergenName),
          vetRecommendedSkusOrIds: Array.from(new Set(vetSkus)),
        };
      }
    }

    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        ...(params.categorySlug ? { category: { slug: params.categorySlug } } : {}),
        ...(params.search
          ? {
              OR: [
                { name: { contains: params.search, mode: 'insensitive' } },
                { brand: { contains: params.search, mode: 'insensitive' } },
                { sku: { contains: params.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        category: true,
        inventories: targetBranchId ? { where: { branchId: targetBranchId } } : true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const mapped: ShopProductCardDto[] = products.map((p) => {
      const inv = p.inventories[0];
      const stockQuantity = inv ? inv.quantity : 0;
      const lowStockThreshold = inv ? inv.lowStockThreshold : 5;
      const effectivePriceVnd = p.salePriceVnd ?? p.priceVnd;
      const targetSpecies = p.targetSpecies as unknown as PetSpecies[];

      const safetyEvaluation = petContext
        ? evaluateProductSafetyForPet({
            petName: petContext.name,
            petSpecies: petContext.species,
            petWeightKg: petContext.weightKg,
            petAllergenNames: petContext.allergens,
            vetRecommendedSkusOrIds: petContext.vetRecommendedSkusOrIds,
            product: {
              id: p.id,
              sku: p.sku,
              targetSpecies,
              ingredients: p.ingredients,
              isVetPrescription: p.isVetPrescription,
              packageWeightGrams: p.packageWeightGrams,
              dailyGramPerKg: p.dailyGramPerKg,
            },
          })
        : undefined;

      return {
        id: p.id,
        sku: p.sku,
        slug: p.slug,
        categorySlug: p.category.slug,
        categoryName: p.category.name,
        categoryType: p.category.type as unknown as ProductCategoryType,
        categoryEmoji: p.category.iconEmoji,
        name: p.name,
        brand: p.brand,
        description: p.description,
        priceVnd: p.priceVnd,
        salePriceVnd: p.salePriceVnd,
        effectivePriceVnd,
        targetSpecies,
        targetAgeGroup: p.targetAgeGroup as unknown as PetAgeGroup,
        ingredients: p.ingredients,
        isVetPrescription: p.isVetPrescription,
        packageWeightGrams: p.packageWeightGrams,
        dailyGramPerKg: p.dailyGramPerKg,
        stockQuantity,
        lowStockThreshold,
        isLowStock: stockQuantity <= lowStockThreshold,
        safetyEvaluation,
      };
    });

    const filtered = params.lowStockOnly ? mapped.filter((m) => m.isLowStock) : mapped;

    if (petContext) {
      filtered.sort(
        (a, b) =>
          SAFETY_SORT_WEIGHT[a.safetyEvaluation!.status] -
          SAFETY_SORT_WEIGHT[b.safetyEvaluation!.status],
      );
    }

    return filtered;
  }

  async upsertProduct(actorUserId: string, input: UpsertProductInput) {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.upsertShopProduct(input);
    }
    const category = await this.prisma.productCategory.findUnique({
      where: { slug: input.categorySlug },
    });
    if (!category) {
      throw new NotFoundException(`Không tìm thấy danh mục ${input.categorySlug}`);
    }

    const slug = `${slugifyVi(input.name)}-${input.sku.toLowerCase()}`;
    const product = await this.prisma.product.upsert({
      where: { sku: input.sku },
      update: {
        name: input.name,
        brand: input.brand,
        categoryId: category.id,
        description: input.description ?? null,
        priceVnd: input.priceVnd,
        salePriceVnd: input.salePriceVnd ?? null,
        targetSpecies: input.targetSpecies as unknown as PrismaSpecies[],
        targetAgeGroup: input.targetAgeGroup as unknown as PrismaAgeGroup,
        ingredients: input.ingredients,
        isVetPrescription: input.isVetPrescription,
        packageWeightGrams: input.packageWeightGrams ?? null,
        dailyGramPerKg: input.dailyGramPerKg ?? null,
      },
      create: {
        sku: input.sku,
        slug,
        name: input.name,
        brand: input.brand,
        categoryId: category.id,
        description: input.description ?? null,
        imageUrls: [],
        priceVnd: input.priceVnd,
        salePriceVnd: input.salePriceVnd ?? null,
        targetSpecies: input.targetSpecies as unknown as PrismaSpecies[],
        targetAgeGroup: input.targetAgeGroup as unknown as PrismaAgeGroup,
        ingredients: input.ingredients,
        isVetPrescription: input.isVetPrescription,
        packageWeightGrams: input.packageWeightGrams ?? null,
        dailyGramPerKg: input.dailyGramPerKg ?? null,
      },
    });

    const branches = await this.prisma.branch.findMany({ where: { isActive: true } });
    for (const br of branches) {
      await this.prisma.branchInventory.upsert({
        where: { branchId_productId: { branchId: br.id, productId: product.id } },
        update: {},
        create: {
          branchId: br.id,
          productId: product.id,
          quantity: input.initialStockPerBranch,
          lowStockThreshold: 5,
        },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'UPSERT_PRODUCT',
        entityType: 'Product',
        entityId: product.id,
        metadataJson: { sku: product.sku, priceVnd: product.priceVnd },
      },
    });

    return product;
  }

  /**
   * Nhập/Xuất điều chỉnh kho theo chi nhánh — Chống âm kho & lưu AuditLog (Rule 4.1.3)
   */
  async adjustBranchInventory(
    actorUserId: string,
    params: {
      branchId: string;
      productId: string;
      deltaQuantity: number;
      lowStockThreshold?: number;
      reason: string;
    },
  ) {
    if (!this.prisma.isDatabaseConnected) {
      return this.liveAdapter.adjustBranchInventory(params);
    }
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.branchInventory.findUnique({
        where: {
          branchId_productId: {
            branchId: params.branchId,
            productId: params.productId,
          },
        },
      });

      const currentQty = current?.quantity ?? 0;
      const nextQty = currentQty + params.deltaQuantity;
      if (nextQty < 0) {
        throw new BadRequestException(
          `Không thể xuất quá số lượng tồn hiện tại (${currentQty} sản phẩm)`,
        );
      }

      const updated = await tx.branchInventory.upsert({
        where: {
          branchId_productId: {
            branchId: params.branchId,
            productId: params.productId,
          },
        },
        update: {
          quantity: nextQty,
          ...(params.lowStockThreshold !== undefined
            ? { lowStockThreshold: params.lowStockThreshold }
            : {}),
        },
        create: {
          branchId: params.branchId,
          productId: params.productId,
          quantity: nextQty,
          lowStockThreshold: params.lowStockThreshold ?? 5,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId,
          action: 'ADJUST_BRANCH_INVENTORY',
          entityType: 'BranchInventory',
          entityId: updated.id,
          metadataJson: {
            branchId: params.branchId,
            productId: params.productId,
            before: currentQty,
            delta: params.deltaQuantity,
            after: nextQty,
            reason: params.reason,
          },
        },
      });

      return updated;
    });
  }
}
