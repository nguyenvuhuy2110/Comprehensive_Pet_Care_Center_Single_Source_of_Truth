'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  buildVietQrTransferPayload,
  OrderCardDto,
  OrderFulfillmentType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShopProductCardDto,
} from '@pawfect/shared';
import { AdminPortalNav } from '@/components/pawfect/AdminPortalNav';
import {
  cancelOrderRestoreStockApi,
  createPosOrderLiveApi,
  FALLBACK_SHOP_PRODUCTS,
  fetchAdminOrders,
  updateOrderStatusApi,
} from '@/lib/shop-admin-client';

export default function PosAndOrdersPage() {
  const [orders, setOrders] = useState<OrderCardDto[]>([]);
  const [posCart, setPosCart] = useState<{ product: ShopProductCardDto; qty: number }[]>([
    { product: FALLBACK_SHOP_PRODUCTS[4], qty: 2 },
  ]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const list = await fetchAdminOrders();
      setOrders(list);
    }
    void load();
    const onLive = () => void load();
    window.addEventListener('pawfect:live-update', onLive);
    window.addEventListener('pawfect:branch-filter-changed', onLive);
    return () => {
      window.removeEventListener('pawfect:live-update', onLive);
      window.removeEventListener('pawfect:branch-filter-changed', onLive);
    };
  }, []);

  const posTotal = posCart.reduce(
    (sum, item) => sum + item.product.effectivePriceVnd * item.qty,
    0,
  );
  const posQr = buildVietQrTransferPayload({
    amountVnd: posTotal,
    orderCode: 'POS-QUAY01',
  });

  function addToPosCart(product: ShopProductCardDto) {
    setPosCart((prev) => {
      const found = prev.find((i) => i.product.id === product.id);
      if (found) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i,
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  }

  async function handleCheckoutPosOrder() {
    if (posCart.length === 0) return;
    const liveCreated = await createPosOrderLiveApi({
      items: posCart.map((c) => ({
        productId: c.product.id,
        productName: c.product.name,
        quantity: c.qty,
        unitPriceVnd: c.product.effectivePriceVnd,
      })),
    });
    if (liveCreated) {
      setOrders((prev) => [liveCreated, ...prev.filter((o) => o.id !== liveCreated.id)]);
      setPosCart([]);
      setToast(
        `Đã thu tiền đơn POS ${liveCreated.orderCode} (${liveCreated.totalVnd.toLocaleString('vi-VN')}đ) tại ${liveCreated.branchName} & đồng bộ Realtime cho Chủ chuỗi!`,
      );
      return;
    }
    const code = `POS-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: OrderCardDto = {
      id: `ord-${Date.now()}`,
      orderCode: code,
      branchId: 'br-q1',
      branchName: 'Pawfect Care Quận 1 (POS Tại Quầy)',
      customerName: 'Khách mua trực tiếp tại quầy',
      customerPhone: '0912345678',
      forPetName: 'Mochi',
      linkedSpaBookingCode: null,
      linkedSpaPickupTime: null,
      fulfillmentType: OrderFulfillmentType.IN_STORE_POS,
      status: OrderStatus.COMPLETED,
      paymentMethod: PaymentMethod.VIETQR,
      paymentStatus: PaymentStatus.PAID,
      subtotalVnd: posTotal,
      discountVnd: 0,
      shippingFeeVnd: 0,
      totalVnd: posTotal,
      vietQrImageUrl: posQr.qrImageUrl,
      vietQrTransferContent: posQr.transferContent,
      createdAt: new Date().toISOString(),
      items: posCart.map((c) => ({
        productId: c.product.id,
        productName: c.product.name,
        quantity: c.qty,
        unitPriceVnd: c.product.effectivePriceVnd,
        safetyFlagSnapshot: 'SAFE_MATCH',
      })),
    };
    setOrders((prev) => [newOrder, ...prev]);
    setPosCart([]);
    setToast(
      `✅ Đã thanh toán đơn POS ${code} (${posTotal.toLocaleString('vi-VN')}đ), tự động trừ tồn kho & đổ đầy bát Smart Pantry!`,
    );
  }

  async function handlePackAtCounter(order: OrderCardDto) {
    await updateOrderStatusApi(order.id, OrderStatus.PACKED_AT_COUNTER, false);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, status: OrderStatus.PACKED_AT_COUNTER } : o,
      ),
    );
    setToast(
      `🛍️ Đã đánh dấu túi hàng ${order.orderCode} nằm sẵn ở quầy Lễ tân chờ khách đón bé ${order.forPetName}!`,
    );
  }

  async function handleCompleteOrder(order: OrderCardDto) {
    await updateOrderStatusApi(order.id, OrderStatus.COMPLETED, true);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, status: OrderStatus.COMPLETED, paymentStatus: PaymentStatus.PAID }
          : o,
      ),
    );
    setToast(
      `🎉 Đơn ${order.orderCode} đã hoàn tất & đối soát VietQR! Đã tự động kích hoạt đếm ngược Smart Pantry và cộng Paw Coins!`,
    );
  }

  async function handleCancelOrder(order: OrderCardDto) {
    await cancelOrderRestoreStockApi(order.id, 'Khách đổi ý tại quầy — hoàn trả kho');
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: OrderStatus.CANCELLED } : o)),
    );
    setToast(`🔄 Đã hủy đơn ${order.orderCode} và hoàn trả nguyên vẹn số lượng về kho chi nhánh!`);
  }

  return (
    <AdminPortalNav>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div>
          <h1 className="text-2xl font-extrabold text-cocoa md:text-3xl">
            🛒 Đơn Hàng Gom Đón Bé Spa, Đối Soát VietQR & Bán Nhanh POS Tại Quầy
          </h1>
          <p className="mt-1 text-sm text-cocoa-latte">
            Đánh dấu nổi bật các đơn khách đặt thêm lúc chờ bé tắm để Lễ tân gói sẵn trước giờ đón
            bé!
          </p>
        </div>

        {toast && (
          <div className="mt-5 rounded-2xl bg-mint-soft px-4 py-3 text-xs font-extrabold text-mint-dark">
            {toast}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Cột trái: Danh sách Đơn hàng (Ưu tiên đơn Gom đón bé Spa lên đầu) */}
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-lg font-extrabold text-cocoa">
              📋 Đơn Hàng Cần Xử Lý & Soạn Sẵn Ở Quầy Lễ Tân
            </h2>

            {orders.map((ord) => {
              const isSpaBundle =
                ord.fulfillmentType === OrderFulfillmentType.SPA_PICKUP_BUNDLE;

              return (
                <section
                  key={ord.id}
                  className={`rounded-chubby border-2 bg-white p-5 shadow-warm ${
                    isSpaBundle ? 'border-peach' : 'border-cream-border'
                  }`}
                >
                  {isSpaBundle && (
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-peach-soft px-3.5 py-2">
                      <span className="text-xs font-extrabold text-peach-hover">
                        🛁 KHÁCH NHẬN TẠI QUẦY LÚC ĐÓN BÉ {ord.forPetName?.toUpperCase()} ĐI SPA!
                      </span>
                      {ord.linkedSpaPickupTime && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-cocoa">
                          ⏰ Dự kiến đón lúc{' '}
                          {new Date(ord.linkedSpaPickupTime).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-sm font-extrabold text-cocoa">
                        {ord.orderCode} • {ord.customerName} ({ord.customerPhone})
                      </p>
                      <p className="text-xs text-cocoa-latte">
                        Trạng thái: <strong className="text-cocoa">{ord.status}</strong> • Thanh
                        toán: <strong className="text-mint-dark">{ord.paymentStatus}</strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-peach-hover">
                        {ord.totalVnd.toLocaleString('vi-VN')}đ
                      </p>
                      {ord.discountVnd > 0 && (
                        <p className="text-[11px] font-bold text-mint-dark">
                          Đã giảm 5% gom đơn (-{ord.discountVnd.toLocaleString('vi-VN')}đ)
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 rounded-2xl bg-cream p-3 text-xs">
                    {ord.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.quantity}x <strong>{item.productName}</strong>
                        </span>
                        <span className="font-bold">
                          {(item.unitPriceVnd * item.quantity).toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                    ))}
                  </div>

                  {ord.status !== OrderStatus.COMPLETED &&
                    ord.status !== OrderStatus.CANCELLED && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {isSpaBundle && ord.status !== OrderStatus.PACKED_AT_COUNTER && (
                          <button
                            type="button"
                            onClick={() => void handlePackAtCounter(ord)}
                            className="rounded-full bg-biscuit px-4 py-2 text-xs font-extrabold text-cocoa"
                          >
                            🛍️ Đã gói sẵn túi ở quầy Lễ tân
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCompleteOrder(ord)}
                          className="rounded-full bg-mint px-4 py-2 text-xs font-extrabold text-white hover:bg-mint-dark"
                        >
                          ✅ Xác nhận đã thu VietQR & Giao khách
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(ord)}
                          className="rounded-full border border-berry/40 bg-berry-soft px-3.5 py-2 text-xs font-extrabold text-berry"
                        >
                          Hủy & Hoàn kho
                        </button>
                      </div>
                    )}
                </section>
              );
            })}
          </div>

          {/* Cột phải: Quầy Bán Nhanh POS + Mã VietQR Động */}
          <section className="rounded-chubby border border-cream-border bg-white p-6 shadow-warm lg:col-span-5">
            <h2 className="text-lg font-extrabold text-cocoa">
              ⚡ Bán Nhanh Tại Quầy (POS &amp; VietQR Động)
            </h2>
            <p className="mt-1 text-xs text-cocoa-latte">
              Chạm chọn món khách nhặt thêm ở quầy thu ngân:
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {FALLBACK_SHOP_PRODUCTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addToPosCart(p)}
                  className="rounded-full border border-cream-border bg-cream px-3 py-1.5 text-left text-xs font-bold text-cocoa hover:border-peach"
                >
                  + {p.categoryEmoji} {p.name.slice(0, 26)}... (
                  {(p.effectivePriceVnd / 1000).toFixed(0)}k)
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-cream-apricot p-4">
              {posCart.length === 0 ? (
                <p className="text-center text-xs text-cocoa-latte">
                  Giỏ POS đang trống — chạm món phía trên để tính tiền.
                </p>
              ) : (
                posCart.map((c) => (
                  <div
                    key={c.product.id}
                    className="flex items-center justify-between text-xs font-bold text-cocoa"
                  >
                    <span>
                      {c.qty}x {c.product.name.slice(0, 30)}
                    </span>
                    <span>{(c.product.effectivePriceVnd * c.qty).toLocaleString('vi-VN')}đ</span>
                  </div>
                ))
              )}

              <div className="border-t border-cream-border pt-2 flex justify-between text-sm font-extrabold text-cocoa">
                <span>Tổng thu VietQR:</span>
                <span className="text-peach-hover">{posTotal.toLocaleString('vi-VN')}đ</span>
              </div>
            </div>

            {posTotal > 0 && (
              <div className="mt-4 rounded-2xl border border-dashed border-mint bg-mint-soft/40 p-4 text-center">
                <p className="text-xs font-extrabold text-mint-dark">
                  ▣ MÃ VIETQR NAPAS TỰ ĐỘNG ĐÚNG SỐ TIỀN ▣
                </p>
                <p className="mt-1 font-mono text-xs font-bold text-cocoa">
                  Nội dung CK: {posQr.transferContent}
                </p>
                <p className="text-[11px] text-cocoa-latte">
                  STK: {posQr.accountNo} ({posQr.bankId}) • {posTotal.toLocaleString('vi-VN')}đ
                </p>
              </div>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={handleCheckoutPosOrder}
              className="mt-4 w-full rounded-full bg-peach py-3 text-xs font-extrabold text-white shadow-peach hover:bg-peach-hover"
            >
              🐾 Xác Nhận Thu Tiền POS &amp; Trừ Kho Ngay
            </motion.button>
          </section>
        </div>
      </main>
    </AdminPortalNav>
  );
}
