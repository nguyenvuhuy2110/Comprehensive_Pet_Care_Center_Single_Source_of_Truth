'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  PetAgeGroup,
  PetSpecies,
  ProductCategoryType,
  ShopProductCardDto,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import { FALLBACK_BRANCHES } from '@/lib/api-client';
import { getAdminBranchFilter } from '@/lib/live-admin-sync';
import {
  adjustInventoryApi,
  createProductApi,
  fetchAdminProducts,
} from '@/lib/shop-admin-client';

export default function InventoryManagementPage() {
  const [products, setProducts] = useState<ShopProductCardDto[]>([]);
  const [branchId, setBranchId] = useState(() => getAdminBranchFilter() || FALLBACK_BRANCHES[0].id);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // State thêm sản phẩm mới
  const [sku, setSku] = useState('TY-PLUSH-BONE-09');
  const [name, setName] = useState('Gối Ôm Khúc Xương Bông Mềm Pastel Cho Cún & Mèo');
  const [brand, setBrand] = useState('Pawfect Boutique');
  const [priceVnd, setPriceVnd] = useState(125000);
  const [ingredientsText, setIngredientsText] = useState('Bông gòn kháng khuẩn, Vải nhung mềm');

  useEffect(() => {
    void loadInventory();
    const onLive = () => void loadInventory();
    const onBranch = () => {
      const next = getAdminBranchFilter();
      if (next) setBranchId(next);
    };
    window.addEventListener('pawfect:live-update', onLive);
    window.addEventListener('pawfect:branch-filter-changed', onBranch);
    return () => {
      window.removeEventListener('pawfect:live-update', onLive);
      window.removeEventListener('pawfect:branch-filter-changed', onBranch);
    };
  }, [branchId, lowStockOnly]);

  async function loadInventory() {
    const list = await fetchAdminProducts({ branchId, lowStockOnly });
    setProducts(list);
  }

  async function handleStockDelta(prod: ShopProductCardDto, delta: number, reason: string) {
    if (prod.stockQuantity + delta < 0) return;
    await adjustInventoryApi(branchId, prod.id, delta, reason);
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== prod.id) return p;
        const nextQty = p.stockQuantity + delta;
        return {
          ...p,
          stockQuantity: nextQty,
          isLowStock: nextQty <= p.lowStockThreshold,
        };
      }),
    );
    setToast(
      `📦 Đã ${delta > 0 ? `nhập thêm +${delta}` : `xuất ${delta}`} cho "${prod.name}" (Đã lưu AuditLog)!`,
    );
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const ingredients = ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await createProductApi({
      sku,
      name,
      brand,
      categorySlug: 'do-choi-phu-kien-xinh',
      priceVnd,
      targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients,
      isVetPrescription: false,
      initialStockPerBranch: 20,
    });

    const added: ShopProductCardDto = {
      id: `prd-${Date.now()}`,
      sku,
      slug: sku.toLowerCase(),
      categorySlug: 'do-choi-phu-kien-xinh',
      categoryName: 'Đồ Chơi & Phụ Kiện Xinh',
      categoryType: ProductCategoryType.TOYS,
      categoryEmoji: '🧸',
      name,
      brand,
      description: null,
      priceVnd,
      salePriceVnd: null,
      effectivePriceVnd: priceVnd,
      targetSpecies: [PetSpecies.DOG, PetSpecies.CAT],
      targetAgeGroup: PetAgeGroup.ALL_AGES,
      ingredients,
      isVetPrescription: false,
      packageWeightGrams: null,
      dailyGramPerKg: null,
      stockQuantity: 20,
      lowStockThreshold: 5,
      isLowStock: false,
    };
    setProducts((prev) => [added, ...prev]);
    setShowAddForm(false);
    setToast(`✨ Đã thêm sản phẩm "${name}" và khởi tạo 20 đơn vị tồn kho cho toàn chuỗi!`);
  }

  const lowStockCount = products.filter((p) => p.isLowStock).length;

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
              📦 Quản Lý Sản Phẩm, Thành Phần Dị Ứng & Xuất-Nhập-Tồn Kho
            </h1>
            <p className="mt-1 text-sm text-cocoa-latte">
              Khai báo thành phần nguyên liệu để App tự động chặn sản phẩm gây dị ứng và đếm ngược
              ngày hết hạt Smart Pantry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="rounded-full border border-cream-border bg-white px-4 py-2 text-xs font-extrabold text-cocoa"
            >
              {FALLBACK_BRANCHES.map((b) => (
                <option key={b.id} value={b.id}>
                  🏥 Kho {b.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLowStockOnly((v) => !v)}
              className={`rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
                lowStockOnly
                  ? 'bg-berry text-white shadow-sm'
                  : 'border border-berry/40 bg-berry-soft text-berry'
              }`}
            >
              🚨 Sắp hết hàng ({lowStockCount})
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setShowAddForm((v) => !v)}
              className="rounded-full bg-peach px-4 py-2 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              {showAddForm ? 'Đóng form' : '+ Thêm sản phẩm mới'}
            </motion.button>
          </div>
        </div>

        {toast && (
          <div className="mt-5 rounded-2xl bg-mint-soft px-4 py-3 text-xs font-extrabold text-mint-dark">
            {toast}
          </div>
        )}

        {showAddForm && (
          <form
            onSubmit={handleCreateProduct}
            className="mt-6 grid gap-4 rounded-chubby border border-cream-border bg-white p-6 shadow-warm md:grid-cols-3"
          >
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Mã SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-bold text-cocoa">Tên sản phẩm</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Thương hiệu</label>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs text-cocoa"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">Giá bán (VNĐ)</label>
              <input
                type="number"
                value={priceVnd}
                onChange={(e) => setPriceVnd(Number(e.target.value))}
                className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs font-bold text-cocoa"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-cocoa">
                Thành phần (ngăn cách dấu phẩy)
              </label>
              <input
                value={ingredientsText}
                onChange={(e) => setIngredientsText(e.target.value)}
                className="w-full rounded-xl border border-cream-border bg-cream px-3 py-2 text-xs text-cocoa"
              />
            </div>
            <div className="md:col-span-3 flex justify-end">
              <button
                type="submit"
                className="rounded-full bg-mint px-6 py-2.5 text-xs font-extrabold text-white hover:bg-mint-dark"
              >
                🐾 Lưu Sản Phẩm & Khởi Tạo Tồn Kho
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {products.map((prod) => (
            <div
              key={prod.id}
              className={`rounded-chubby border bg-white p-5 shadow-warm ${
                prod.isLowStock ? 'border-berry' : 'border-cream-border'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-cream px-2.5 py-0.5 font-mono text-[11px] font-bold text-cocoa">
                      {prod.sku}
                    </span>
                    {prod.isVetPrescription && (
                      <span className="rounded-full bg-mint-soft px-2.5 py-0.5 text-[11px] font-extrabold text-mint-dark">
                        💚 Thức ăn y tế kê đơn
                      </span>
                    )}
                    {prod.isLowStock && (
                      <span className="rounded-full bg-berry-soft px-2.5 py-0.5 text-[11px] font-extrabold text-berry">
                        🚨 Sắp hết kho!
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-base font-extrabold text-cocoa">
                    {prod.categoryEmoji} {prod.name}
                  </h2>
                  <p className="text-xs font-bold text-peach-hover">
                    {prod.effectivePriceVnd.toLocaleString('vi-VN')}đ • {prod.brand}
                  </p>
                </div>

                <div className="rounded-2xl bg-cream px-4 py-2 text-center">
                  <p
                    className={`text-xl font-extrabold ${
                      prod.isLowStock ? 'text-berry' : 'text-cocoa'
                    }`}
                  >
                    {prod.stockQuantity}
                  </p>
                  <p className="text-[10px] font-bold text-cocoa-latte">Tồn kho</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {prod.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="rounded-full bg-cream-apricot px-2.5 py-0.5 text-[11px] font-semibold text-cocoa"
                  >
                    🧪 {ing}
                  </span>
                ))}
                {prod.dailyGramPerKg && (
                  <span className="rounded-full bg-lavender-soft px-2.5 py-0.5 text-[11px] font-bold text-cocoa">
                    🥣 Smart Pantry: {prod.dailyGramPerKg}g/kg/ngày
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-cream-border pt-3">
                <button
                  type="button"
                  onClick={() => void handleStockDelta(prod, -1, 'Xuất lẻ kiểm kê tại quầy')}
                  className="rounded-full border border-cream-border bg-cream px-3.5 py-1.5 text-xs font-extrabold text-cocoa hover:border-berry"
                >
                  -1 Xuất kho
                </button>
                <button
                  type="button"
                  onClick={() => void handleStockDelta(prod, 10, 'Nhập lô hàng mới về chi nhánh')}
                  className="rounded-full bg-mint px-4 py-1.5 text-xs font-extrabold text-white hover:bg-mint-dark"
                >
                  +10 Nhập thêm hàng
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </AdminPortalNav>
  );
}
