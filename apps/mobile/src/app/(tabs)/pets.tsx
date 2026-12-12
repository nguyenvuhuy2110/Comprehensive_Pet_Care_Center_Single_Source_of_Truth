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
import { ChubbyCard } from '@/components/pawfect/ChubbyCard';
import { JellyPawButton } from '@/components/pawfect/JellyPawButton';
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
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <PetVectorIcon
              name="pet-id-collar"
              size={25}
              color={PAWFECT_THEME.colors.textCocoa}
              secondaryColor={PAWFECT_THEME.colors.primaryPeachPaw}
            />
            <Text style={styles.pageTitle}>Hồ Sơ Căn Cước Hologram</Text>
          </View>
          <Pressable
            onPress={() => setShowAddModal((v) => !v)}
            style={styles.addBtn}
          >
            <Text style={styles.addBtnText}>{showAddModal ? 'Đóng' : '+ Thêm bé mới'}</Text>
          </Pressable>
        </View>

        <PetBubbleSwitcher pets={pets} selectedPetId={selectedPet.id} onSelect={selectPet} />

        {/* FORM THÊM BÉ CƯNG MỚI + NÚT ÂM THANH GỌI BOSS NHÌN CAMERA */}
        {showAddModal && (
          <ChubbyCard backgroundColor={PAWFECT_THEME.colors.backgroundSoftApricot}>
            <Text style={styles.cardTitle}>✨ Tạo Thẻ Căn Cước Cho Bé Mới</Text>
            <Text style={styles.helperText}>
              Mẹo nhỏ: Bấm âm thanh dưới đây lúc chụp ảnh để bé vểnh tai nhìn thẳng vào camera nhé!
            </Text>
            <View style={{ marginVertical: 10 }}>
              <PetSoundboardPanel compact />
            </View>

            <View style={styles.speciesToggle}>
              <Pressable
                onPress={() => setNewPetSpecies(PetSpecies.DOG)}
                style={[
                  styles.speciesOption,
                  newPetSpecies === PetSpecies.DOG ? styles.speciesActive : undefined,
                ]}
              >
                <Text style={styles.speciesText}>🐶 Bé Cún</Text>
              </Pressable>
              <Pressable
                onPress={() => setNewPetSpecies(PetSpecies.CAT)}
                style={[
                  styles.speciesOption,
                  newPetSpecies === PetSpecies.CAT ? styles.speciesActive : undefined,
                ]}
              >
                <Text style={styles.speciesText}>🐱 Bé Mèo</Text>
              </Pressable>
            </View>

            <TextInput
              value={newPetName}
              onChangeText={setNewPetName}
              placeholder="Tên gọi ở nhà của bé (VD: Pudding)"
              style={styles.input}
            />
            <TextInput
              value={newPetBreed}
              onChangeText={setNewPetBreed}
              placeholder="Giống loài (VD: Corgi, Ragdoll...)"
              style={styles.input}
            />
            <TextInput
              value={newPetWeight}
              onChangeText={setNewPetWeight}
              keyboardType="decimal-pad"
              placeholder="Cân nặng hiện tại (kg)"
              style={styles.input}
            />

            <JellyPawButton
              emoji="🪪"
              label="Tạo Hồ Sơ & Sinh Mã Vòng Cổ QR"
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
            />
          </ChubbyCard>
        )}

        {/* THẺ CĂN CƯỚC PET ID LẬT 3D 2 MẶT */}
        <PetIdFlipCard3D pet={selectedPet} />

        {/* BIỂU ĐỒ TĂNG TRƯỞNG CÂN NẶNG */}
        <ChubbyCard>
          <Text style={styles.cardTitle}>📈 Biểu đồ cân nặng của {selectedPet.name}</Text>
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
        </ChubbyCard>

        {/* KHAI BÁO DỊ ỨNG THỨC ĂN / THUỐC */}
        <ChubbyCard>
          <Text style={styles.cardTitle}>🚨 Khai báo Dị ứng (Tự động lọc ở Pet Shop)</Text>
          {selectedPet.allergies.map((al) => (
            <View key={al.id} style={styles.allergyChip}>
              <Text style={styles.allergyChipText}>
                🚫 {al.allergenName} ({al.severity})
              </Text>
            </View>
          ))}
          <View style={[styles.inlineForm, { marginTop: 8 }]}>
            <TextInput
              value={newAllergyText}
              onChangeText={setNewAllergyText}
              placeholder="VD: Thịt bò, Hải sản, Phấn hoa..."
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <Pressable
              onPress={() => {
                if (newAllergyText.trim()) {
                  void addFoodAllergy(selectedPet.id, newAllergyText.trim());
                  setNewAllergyText('');
                }
              }}
              style={[styles.smallActionBtn, { backgroundColor: PAWFECT_THEME.colors.dangerBerryNose }]}
            >
              <Text style={styles.smallActionText}>+ Cảnh báo</Text>
            </Pressable>
          </View>
        </ChubbyCard>

        {/* CHẾ ĐỘ "BA MẸ CÙNG CHĂM" (ĐỒNG SỞ HỮU GIA ĐÌNH) */}
        <ChubbyCard>
          <Text style={styles.cardTitle}>👨‍👩‍👧 Chế độ &quot;Ba Mẹ Cùng Chăm&quot;</Text>
          <Text style={styles.helperText}>
            Mời vợ/chồng hoặc người nhà cùng nhận thông báo Live Spa, dùng chung Sổ tắm QR và tránh
            cho bé uống thuốc trùng 2 lần!
          </Text>

          {selectedPet.coOwners.map((co) => (
            <View key={co.id} style={styles.coOwnerItem}>
              <Text style={styles.coOwnerText}>
                💗 {co.relationLabel}: {co.memberName || `Mã mời ${co.inviteCode}`}
              </Text>
            </View>
          ))}

          <View style={[styles.inlineForm, { marginTop: 10 }]}>
            <TextInput
              value={relationLabel}
              onChangeText={setRelationLabel}
              placeholder="Danh xưng (Ba, Mẹ, Chị Hai)"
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
                💌 Gửi mã này cho người thân nhập vào App: {generatedInvite}
              </Text>
            </View>
          )}

          <View style={[styles.inlineForm, { marginTop: 10 }]}>
            <TextInput
              value={joinCodeInput}
              onChangeText={setJoinCodeInput}
              placeholder="Hoặc nhập mã mời từ người thân..."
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
                { backgroundColor: PAWFECT_THEME.colors.secondaryMintBubble },
              ]}
            >
              <Text style={styles.smallActionText}>Tham gia</Text>
            </Pressable>
          </View>

          {joinStatus && <Text style={styles.joinFeedback}>{joinStatus}</Text>}
        </ChubbyCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
  },
  content: {
    padding: 18,
    paddingBottom: 112,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  addBtn: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: PAWFECT_THEME.radii.pill,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
    marginBottom: 6,
  },
  helperText: {
    fontSize: 12,
    color: PAWFECT_THEME.colors.textLatte,
    lineHeight: 18,
  },
  speciesToggle: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  speciesOption: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
  },
  speciesActive: {
    borderColor: PAWFECT_THEME.colors.primaryPeachPaw,
    backgroundColor: PAWFECT_THEME.colors.primaryPeachSoft,
  },
  speciesText: {
    fontSize: 13,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PAWFECT_THEME.colors.borderBiscuit,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: PAWFECT_THEME.colors.textCocoa,
    marginBottom: 10,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingVertical: 12,
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    borderRadius: 16,
    marginBottom: 12,
  },
  barCol: {
    alignItems: 'center',
    gap: 4,
  },
  barValue: {
    fontSize: 11,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  barFill: {
    width: 34,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: PAWFECT_THEME.colors.secondaryMintBubble,
  },
  barDate: {
    fontSize: 10,
    color: PAWFECT_THEME.colors.textLatte,
    fontWeight: '700',
  },
  inlineForm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallActionBtn: {
    backgroundColor: PAWFECT_THEME.colors.primaryPeachPaw,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
  },
  smallActionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  allergyChip: {
    backgroundColor: PAWFECT_THEME.colors.dangerBerrySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    marginTop: 6,
  },
  allergyChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.dangerBerryNose,
  },
  coOwnerItem: {
    backgroundColor: PAWFECT_THEME.colors.backgroundCream,
    padding: 10,
    borderRadius: 12,
    marginTop: 8,
  },
  coOwnerText: {
    fontSize: 12,
    fontWeight: '700',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  inviteBox: {
    marginTop: 10,
    backgroundColor: PAWFECT_THEME.colors.accentButterSoft,
    padding: 10,
    borderRadius: 12,
  },
  inviteCodeLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.textCocoa,
  },
  joinFeedback: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '800',
    color: PAWFECT_THEME.colors.secondaryMintDark,
  },
});
