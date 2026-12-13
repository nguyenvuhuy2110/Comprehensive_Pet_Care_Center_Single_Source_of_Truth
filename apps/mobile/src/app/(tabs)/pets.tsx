import React, { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PAWFECT_THEME, PetSpecies } from '@pawfect/shared';
import {
  AnimatedSegmentedTabs,
  QIAOMU_TOKENS,
  StaggerReveal,
  TactilePressable,
} from '@/components/pawfect/AnimateUiPrimitives';
import { PetBubbleSwitcher } from '@/components/pawfect/PetBubbleSwitcher';
import { PetVectorIcon } from '@/components/pawfect/PetBrandIcons';
import { PetIdFlipCard3D } from '@/components/pawfect/PetIdFlipCard3D';
import { PetSoundboardPanel } from '@/components/pawfect/PetSoundboardPanel';
import { usePawfectMobile } from '@/context/PawfectAppContext';

export default function MyPetsTab() {
  const {
    pets,
    selectedPet,
    selectPet,
    createNewPet,
    logNewWeight,
    addFoodAllergy,
    generateFamilyInviteCode,
    joinFamilyByInviteCode,
  } = usePawfectMobile();

  const [newWeightText, setNewWeightText] = useState('');
  const [newAllergyText, setNewAllergyText] = useState('');
  const [relationLabel, setRelationLabel] = useState('Ba');
  const [generatedInvite, setGeneratedInvite] = useState<string | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinStatus, setJoinStatus] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newPetName, setNewPetName] = useState('');
  const [newPetBreed, setNewPetBreed] = useState('');
  const [newPetWeight, setNewPetWeight] = useState('3.5');
  const [newPetSpecies, setNewPetSpecies] = useState<PetSpecies>(PetSpecies.DOG);

  const maxWeight = Math.max(...selectedPet.weightLogs.map((w) => w.weightKg), 1);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <View style={styles.headerIconCircle}>
              <PetVectorIcon
                name="pet-id-collar"
                size={23}
                color={QIAOMU_TOKENS.palette.inkPrimary}
                secondaryColor={QIAOMU_TOKENS.palette.coralPrimary}
              />
            </View>
            <View>
              <Text style={styles.eyebrow}>HỒ SƠ ĐỊNH DANH 3D</Text>
              <Text style={styles.pageTitle}>Căn Cước Hologram</Text>
            </View>
          </View>
          <TactilePressable
            scaleTo={0.93}
            haptic="selection"
            onPress={() => setShowAddModal((v) => !v)}
            style={styles.addBtn}
          >
            <Text style={styles.addBtnText}>{showAddModal ? 'Đóng' : '+ Thêm bé'}</Text>
          </TactilePressable>
        </View>

        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        {/* FORM THÊM BÉ CƯNG MỚI */}
        {showAddModal && (
          <StaggerReveal index={0} style={[styles.cleanCard, { backgroundColor: '#FFF6EE' }]}>
            <Text style={styles.cardTitle}>Tạo Thẻ Căn Cước Cho Bé Mới</Text>
            <Text style={styles.helperText}>
              Bấm âm thanh gọi Boss dưới đây lúc chụp ảnh để bé vểnh tai nhìn thẳng camera nhé!
            </Text>
            <View style={{ marginVertical: 10 }}>
              <PetSoundboardPanel compact />
            </View>

            <AnimatedSegmentedTabs
              options={[
                { key: PetSpecies.DOG, label: 'Bé Cún' },
                { key: PetSpecies.CAT, label: 'Bé Mèo' },
              ]}
              value={newPetSpecies}
              onChange={setNewPetSpecies}
              style={{ marginBottom: 10 }}
            />

            <TextInput
              value={newPetName}
              onChangeText={setNewPetName}
              placeholder="Tên gọi ở nhà của bé (VD: Pudding)"
              placeholderTextColor="#B29B8A"
              style={styles.input}
            />
            <TextInput
              value={newPetBreed}
              onChangeText={setNewPetBreed}
              placeholder="Giống loài (VD: Corgi, Ragdoll...)"
              placeholderTextColor="#B29B8A"
              style={styles.input}
            />
            <TextInput
              value={newPetWeight}
              onChangeText={setNewPetWeight}
              keyboardType="decimal-pad"
              placeholder="Cân nặng hiện tại (kg)"
              placeholderTextColor="#B29B8A"
              style={styles.input}
            />

            <TactilePressable
              haptic="medium"
              onPress={async () => {
                if (!newPetName.trim()) return;
                await createNewPet({
                  name: newPetName.trim(),
                  species: newPetSpecies,
                  breed: newPetBreed.trim() || 'Thú cưng đáng yêu',
                  weightKg: Number(newPetWeight) || 3.5,
                });
                setNewPetName('');
                setNewPetBreed('');
                setShowAddModal(false);
              }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>Tạo Hồ Sơ &amp; Sinh Mã Vòng Cổ QR</Text>
            </TactilePressable>
          </StaggerReveal>
        )}

        {/* THẺ CĂN CƯỚC PET ID LẬT 3D 2 MẶT HOLOGRAM */}
        <StaggerReveal index={1}>
          <PetIdFlipCard3D pet={selectedPet} />
        </StaggerReveal>

        {/* BIỂU ĐỒ TĂNG TRƯỞNG CÂN NẶNG */}
        <StaggerReveal index={2} style={styles.cleanCard}>
          <Text style={styles.cardTitle}>Biểu đồ cân nặng của {selectedPet.name}</Text>
          <View style={styles.chartRow}>
            {selectedPet.weightLogs.map((log) => {
              const barHeight = Math.max(24, Math.round((log.weightKg / maxWeight) * 84));
              return (
                <View key={log.id} style={styles.barCol}>
                  <Text style={styles.barValue}>{log.weightKg}kg</Text>
                  <View style={[styles.barFill, { height: barHeight }]} />
                  <Text style={styles.barDate}>
                    {new Date(log.recordedAt).toLocaleDateString('vi-VN', {
                      month: '2-digit',
                      year: '2-digit',
                    })}
                  </Text>
                </View>
              );
            })}
          </View>

          <View style={styles.inlineForm}>
            <TextInput
              value={newWeightText}
              onChangeText={setNewWeightText}
              keyboardType="decimal-pad"
              placeholder="Nhập số kg mới (VD: 4.1)"
              placeholderTextColor="#B29B8A"
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <Pressable
              onPress={() => {
                const kg = Number(newWeightText);
                if (kg > 0) {
                  void logNewWeight(selectedPet.id, kg);
                  setNewWeightText('');
                }
              }}
              style={styles.smallActionBtn}
            >
              <Text style={styles.smallActionText}>+ Lưu kg</Text>
            </Pressable>
          </View>
        </StaggerReveal>

        {/* KHAI BÁO DỊ ỨNG THỨC ĂN / THUỐC */}
        <StaggerReveal index={3} style={styles.cleanCard}>
          <Text style={styles.cardTitle}>Cảnh báo Dị ứng (Tự động lọc ở Cửa hàng)</Text>
          {selectedPet.allergies.map((al) => (
            <View key={al.id} style={styles.allergyChip}>
              <Text style={styles.allergyChipText}>
                Chặn dị ứng: {al.allergenName} ({al.severity})
              </Text>
            </View>
          ))}
          <View style={[styles.inlineForm, { marginTop: 10 }]}>
            <TextInput
              value={newAllergyText}
              onChangeText={setNewAllergyText}
              placeholder="VD: Thịt bò, Hải sản, Phấn hoa..."
              placeholderTextColor="#B29B8A"
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <Pressable
              onPress={() => {
                if (newAllergyText.trim()) {
                  void addFoodAllergy(selectedPet.id, newAllergyText.trim());
                  setNewAllergyText('');
                }
              }}
              style={[styles.smallActionBtn, { backgroundColor: '#E0485C' }]}
            >
              <Text style={styles.smallActionText}>+ Cảnh báo</Text>
            </Pressable>
          </View>
        </StaggerReveal>

        {/* ĐỒNG SỞ HỮU GIA ĐÌNH "BA MẸ CÙNG CHĂM" */}
        <StaggerReveal index={4} style={styles.cleanCard}>
          <Text style={styles.cardTitle}>Đồng sở hữu &quot;Ba Mẹ Cùng Chăm&quot;</Text>
          <Text style={styles.helperText}>
            Mời người nhà cùng nhận thông báo Live Spa, dùng chung Sổ tắm QR và chống cho bé uống
            thuốc trùng 2 lần.
          </Text>

          {selectedPet.coOwners.map((co) => (
            <View key={co.id} style={styles.coOwnerItem}>
              <Text style={styles.coOwnerText}>
                • {co.relationLabel}: {co.memberName || `Mã mời ${co.inviteCode}`}
              </Text>
            </View>
          ))}

          <View style={[styles.inlineForm, { marginTop: 10 }]}>
            <TextInput
              value={relationLabel}
              onChangeText={setRelationLabel}
              placeholder="Danh xưng (Ba, Mẹ, Chị Hai)"
              placeholderTextColor="#B29B8A"
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <Pressable
              onPress={async () => {
                const code = await generateFamilyInviteCode(
                  selectedPet.id,
                  relationLabel || 'Người thân',
                );
                setGeneratedInvite(code);
              }}
              style={styles.smallActionBtn}
            >
              <Text style={styles.smallActionText}>Tạo mã mời</Text>
            </Pressable>
          </View>

          {generatedInvite && (
            <View style={styles.inviteBox}>
              <Text style={styles.inviteCodeLabel}>
                Mã mời gia đình của bé: {generatedInvite}
              </Text>
            </View>
          )}

          <View style={[styles.inlineForm, { marginTop: 10 }]}>
            <TextInput
              value={joinCodeInput}
              onChangeText={setJoinCodeInput}
              placeholder="Hoặc nhập mã mời từ người thân..."
              placeholderTextColor="#B29B8A"
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <Pressable
              onPress={async () => {
                if (!joinCodeInput.trim()) return;
                const msg = await joinFamilyByInviteCode(joinCodeInput.trim());
                setJoinStatus(msg);
                setJoinCodeInput('');
              }}
              style={[
                styles.smallActionBtn,
                { backgroundColor: QIAOMU_TOKENS.palette.mintAccent },
              ]}
            >
              <Text style={styles.smallActionText}>Tham gia</Text>
            </Pressable>
          </View>

          {joinStatus && <Text style={styles.joinFeedback}>{joinStatus}</Text>}
        </StaggerReveal>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: QIAOMU_TOKENS.palette.canvasWarm,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 118,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: '#FFEBE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.0,
    color: PAWFECT_THEME.colors.primaryPeachHover,
  },
  pageTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 22,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    letterSpacing: -0.3,
  },
  addBtn: {
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
  },
  addBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  cleanCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EFE4D8',
    shadowColor: '#B88967',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 2,
  },
  cardTitle: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 16,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginBottom: 6,
  },
  helperText: {
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 12,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    lineHeight: 18,
  },
  input: {
    backgroundColor: '#FFFBF7',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#EFE4D8',
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontFamily: QIAOMU_TOKENS.fonts.regular,
    fontSize: 13,
    color: QIAOMU_TOKENS.palette.inkPrimary,
    marginBottom: 10,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingVertical: 12,
    backgroundColor: '#FFFBF7',
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  barCol: {
    alignItems: 'center',
    gap: 4,
  },
  barValue: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 11,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  barFill: {
    width: 34,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: QIAOMU_TOKENS.palette.mintAccent,
  },
  barDate: {
    fontFamily: QIAOMU_TOKENS.fonts.medium,
    fontSize: 10,
    color: QIAOMU_TOKENS.palette.inkSecondary,
    fontWeight: '700',
  },
  inlineForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallActionBtn: {
    backgroundColor: QIAOMU_TOKENS.palette.coralPrimary,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 15,
  },
  smallActionText: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  allergyChip: {
    backgroundColor: '#FFE8EC',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 13,
    marginTop: 6,
  },
  allergyChipText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: '#D93B4E',
  },
  coOwnerItem: {
    backgroundColor: '#FFFBF7',
    padding: 11,
    borderRadius: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  coOwnerText: {
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  inviteBox: {
    marginTop: 10,
    backgroundColor: '#FFF6DC',
    padding: 11,
    borderRadius: 14,
  },
  inviteCodeLabel: {
    fontFamily: QIAOMU_TOKENS.fonts.black,
    fontSize: 12.5,
    fontWeight: '900',
    color: QIAOMU_TOKENS.palette.inkPrimary,
  },
  joinFeedback: {
    marginTop: 8,
    fontFamily: QIAOMU_TOKENS.fonts.bold,
    fontSize: 12,
    fontWeight: '800',
    color: '#1E7B70',
  },
});
