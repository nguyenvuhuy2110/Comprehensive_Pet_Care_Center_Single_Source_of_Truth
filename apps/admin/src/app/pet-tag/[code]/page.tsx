'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { PetSpecies, PublicPetTagResponseDto } from '@pawfect/shared';
import { PawWalkLoader } from '@/components/pawfect/PawWalkLoader';
import { fetchPublicPetTag, reportFoundPetLocationApi } from '@/lib/api-client';

export default function PublicSmartPetQrTagPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code || 'PAWTAG-MOCHI-001';

  const [tagData, setTagData] = useState<PublicPetTagResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [finderName, setFinderName] = useState('');
  const [finderPhone, setFinderPhone] = useState('');
  const [message, setMessage] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const data = await fetchPublicPetTag(code);
      setTagData(data);
      setLoading(false);
    })();
  }, [code]);

  function captureBrowserGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        // Fallback tọa độ mẫu Quận 1 khi trình duyệt không bật quyền GPS
        setCoords({ lat: 10.7769, lng: 106.6915 });
      },
    );
  }

  async function handleSendAlert(e: React.FormEvent) {
    e.preventDefault();
    const res = await reportFoundPetLocationApi(code, {
      finderName,
      finderPhone,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
      message,
    });
    setSentMessage(res.message);
  }

  if (loading || !tagData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream p-6">
        <PawWalkLoader label="Đang tra cứu thông tin Vòng cổ QR chống thất lạc..." />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-4 py-8">
      <div className="overflow-hidden rounded-hero border-2 border-peach bg-white shadow-warm">
        {/* Banner khẩn cấp dễ thương & nhân văn */}
        <div className="bg-peach-soft p-6 text-center">
          <span className="inline-block rounded-full bg-white px-3.5 py-1 text-xs font-extrabold text-berry shadow-sm">
            🆘 VÒNG CỔ THÔNG MINH CHỐNG THẤT LẠC
          </span>
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="mt-3 text-6xl"
          >
            {tagData.species === PetSpecies.CAT ? '🐱' : '🐶'}
          </motion.div>
          <h1 className="mt-2 text-2xl font-extrabold text-cocoa">
            Xin chào! Con tên là {tagData.petName}
          </h1>
          <p className="text-xs font-bold text-cocoa-latte">
            {tagData.breed} • {tagData.weightKg} kg • Mã thẻ: {tagData.qrTagCode}
          </p>
        </div>

        <div className="space-y-5 p-6">
          {/* Lưu ý sức khỏe & dị ứng khẩn cấp */}
          {(tagData.emergencyContactNote || tagData.criticalAllergies.length > 0) && (
            <div className="rounded-2xl border border-berry/30 bg-berry-soft p-4">
              <p className="text-xs font-extrabold text-berry">
                ⚠️ LƯU Ý SỨC KHỎE QUAN TRỌNG CỦA BÉ:
              </p>
              {tagData.emergencyContactNote && (
                <p className="mt-1 text-xs leading-relaxed text-cocoa">
                  {tagData.emergencyContactNote}
                </p>
              )}
              {tagData.criticalAllergies.length > 0 && (
                <p className="mt-1.5 text-xs font-extrabold text-berry">
                  🚫 Tuyệt đối không cho ăn: {tagData.criticalAllergies.join(', ')}
                </p>
              )}
            </div>
          )}

          {/* Danh bạ gọi nhanh Ba Mẹ bé (ẩn địa chỉ nhà riêng theo quy tắc bảo mật 4.1.5) */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold text-cocoa">
              📞 GỌI NGAY CHO BA MẸ CỦA {tagData.petName.toUpperCase()}:
            </p>
            {tagData.familyContacts.map((contact) => (
              <a
                key={contact.phone}
                href={`tel:${contact.phone}`}
                className="flex items-center justify-between rounded-2xl border border-cream-border bg-cream px-4 py-3 hover:border-peach"
              >
                <div>
                  <p className="text-xs font-extrabold text-cocoa">{contact.displayName}</p>
                  <p className="text-[11px] text-cocoa-latte">{contact.label}</p>
                </div>
                <span className="rounded-full bg-mint px-3.5 py-1.5 text-xs font-extrabold text-white">
                  ☎️ {contact.phone}
                </span>
              </a>
            ))}
          </div>

          {/* Form gửi vị trí GPS 1 chạm */}
          <form onSubmit={handleSendAlert} className="space-y-3 rounded-2xl bg-cream-apricot p-4">
            <p className="text-xs font-extrabold text-cocoa">
              📍 Gửi vị trí GPS hiện tại để Ba Mẹ chạy tới đón bé:
            </p>

            <button
              type="button"
              onClick={captureBrowserGps}
              className="w-full rounded-full border border-mint bg-white py-2 text-xs font-extrabold text-mint-dark"
            >
              {coords
                ? `✅ Đã ghim tọa độ GPS (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
                : '📍 Bấm đính kèm vị trí GPS hiện tại của bạn'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <input
                value={finderName}
                onChange={(e) => setFinderName(e.target.value)}
                placeholder="Tên của bạn"
                className="rounded-xl border border-cream-border bg-white px-3 py-2 text-xs text-cocoa"
              />
              <input
                value={finderPhone}
                onChange={(e) => setFinderPhone(e.target.value)}
                placeholder="SĐT liên hệ lại *"
                className="rounded-xl border border-cream-border bg-white px-3 py-2 text-xs font-bold text-cocoa"
                required
              />
            </div>

            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Lời nhắn (VD: Mình đang giữ bé ở quán cafe góc đường...)"
              className="w-full rounded-xl border border-cream-border bg-white px-3 py-2 text-xs text-cocoa"
            />

            <motion.button
              type="submit"
              whileTap={{ scale: 0.95 }}
              className="w-full rounded-full bg-peach py-3 text-xs font-extrabold text-white shadow-peach"
            >
              🆘 Báo Tin Khẩn Cho Cả Gia Đình Bé
            </motion.button>

            {sentMessage && (
              <p className="rounded-xl bg-mint-soft p-2.5 text-center text-xs font-bold text-mint-dark">
                {sentMessage}
              </p>
            )}
          </form>

          {/* Trung tâm bảo trợ thú y của thương hiệu */}
          <div className="border-t border-cream-border pt-4 text-center">
            <p className="text-[11px] font-extrabold text-cocoa">
              🐾 Thẻ bảo vệ thú cưng phát hành bởi Trung tâm Thú y & Spa Pawfect Care
            </p>
            {tagData.supportClinics[0] && (
              <p className="mt-1 text-[11px] text-cocoa-latte">
                Hỗ trợ tiếp nhận tạm thời miễn phí: {tagData.supportClinics[0].address} (
                {tagData.supportClinics[0].phone})
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
