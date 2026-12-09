import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { settingsService, WeightUnit } from '../services/settingsService';

interface PlateCalculatorModalProps {
  visible: boolean;
  onClose: () => void;
  initialTargetWeight?: number;
  exerciseName?: string;
  onApplyWeight?: (totalWeight: number) => void;
}

interface PlateSpec {
  weight: number;
  label: string;
  color: string;
  textColor: string;
  height: number;
  width: number;
}

const PLATES_BY_UNIT: Record<WeightUnit, PlateSpec[]> = {
  kg: [
    { weight: 25, label: '25', color: '#EF4444', textColor: '#FFFFFF', height: 96, width: 18 },
    { weight: 20, label: '20', color: '#3B82F6', textColor: '#FFFFFF', height: 90, width: 17 },
    { weight: 15, label: '15', color: '#EAB308', textColor: '#000000', height: 80, width: 16 },
    { weight: 10, label: '10', color: '#22C55E', textColor: '#000000', height: 70, width: 15 },
    { weight: 5, label: '5', color: '#E2E8F0', textColor: '#000000', height: 58, width: 14 },
    { weight: 2.5, label: '2.5', color: '#94A3B8', textColor: '#000000', height: 48, width: 14 },
    { weight: 1.25, label: '1.25', color: '#38BDF8', textColor: '#000000', height: 40, width: 14 },
  ],
  lb: [
    { weight: 45, label: '45', color: '#3B82F6', textColor: '#FFFFFF', height: 96, width: 18 },
    { weight: 35, label: '35', color: '#EAB308', textColor: '#000000', height: 86, width: 17 },
    { weight: 25, label: '25', color: '#22C55E', textColor: '#000000', height: 76, width: 16 },
    { weight: 10, label: '10', color: '#E2E8F0', textColor: '#000000', height: 64, width: 15 },
    { weight: 5, label: '5', color: '#EF4444', textColor: '#FFFFFF', height: 52, width: 14 },
    { weight: 2.5, label: '2.5', color: '#94A3B8', textColor: '#000000', height: 42, width: 14 },
  ],
};

const BAR_PRESETS_BY_UNIT: Record<WeightUnit, { label: string; weight: number }[]> = {
  kg: [
    { label: '20 kg (Olímpica)', weight: 20 },
    { label: '15 kg (Técnica)', weight: 15 },
    { label: '12 kg (Reta)', weight: 12 },
    { label: '10 kg (Barra W)', weight: 10 },
    { label: '0 kg (Sem barra)', weight: 0 },
  ],
  lb: [
    { label: '45 lb (Olímpica)', weight: 45 },
    { label: '35 lb (Técnica)', weight: 35 },
    { label: '25 lb (Barra W)', weight: 25 },
    { label: '0 lb (Sem barra)', weight: 0 },
  ],
};

const STEP_DELTAS_BY_UNIT: Record<WeightUnit, [number, number]> = {
  kg: [2.5, 5],
  lb: [5, 10],
};

export function PlateCalculatorModal({
  visible,
  onClose,
  initialTargetWeight,
  exerciseName,
  onApplyWeight,
}: PlateCalculatorModalProps) {
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [targetInput, setTargetInput] = useState('60');
  const [barWeight, setBarWeight] = useState<number>(20);
  const [enabledPlatesByUnit, setEnabledPlatesByUnit] = useState<
    Record<WeightUnit, number[]>
  >({
    kg: [25, 20, 15, 10, 5, 2.5, 1.25],
    lb: [45, 35, 25, 10, 5, 2.5],
  });

  useEffect(() => {
    if (!visible) return;

    const currentUnit = settingsService.getSettings().weightUnit;
    setWeightUnit(currentUnit);

    const defaultTarget = currentUnit === 'lb' ? 135 : 60;
    const startVal =
      initialTargetWeight && initialTargetWeight > 0
        ? initialTargetWeight
        : defaultTarget;

    setTargetInput(String(startVal));

    if (currentUnit === 'lb') {
      if (startVal > 0 && startVal < 45) {
        setBarWeight(startVal >= 25 ? 25 : 0);
      } else {
        setBarWeight(45);
      }
    } else {
      if (startVal > 0 && startVal < 20) {
        setBarWeight(startVal >= 10 ? 10 : 0);
      } else {
        setBarWeight(20);
      }
    }
  }, [visible, initialTargetWeight]);

  const allPlates = PLATES_BY_UNIT[weightUnit];
  const barPresets = BAR_PRESETS_BY_UNIT[weightUnit];
  const [smallStep, largeStep] = STEP_DELTAS_BY_UNIT[weightUnit];
  const enabledPlates = enabledPlatesByUnit[weightUnit];

  const parsedTarget = useMemo(() => {
    const val = parseFloat(targetInput.replace(',', '.'));
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }, [targetInput]);

  const adjustTarget = (delta: number) => {
    const next = Math.max(0, Math.round((parsedTarget + delta) * 100) / 100);
    setTargetInput(String(next));
  };

  const togglePlateAvailability = (weight: number) => {
    setEnabledPlatesByUnit((prev) => {
      const currentList = prev[weightUnit];
      const nextList = currentList.includes(weight)
        ? currentList.filter((w) => w !== weight)
        : [...currentList, weight];
      return { ...prev, [weightUnit]: nextList };
    });
  };

  const calculation = useMemo(() => {
    const available = allPlates
      .filter((p) => enabledPlates.includes(p.weight))
      .sort((a, b) => b.weight - a.weight);

    if (parsedTarget <= barWeight) {
      return {
        perSidePlates: [] as PlateSpec[],
        groupedSummary: [] as { weight: number; count: number }[],
        weightPerSide: 0,
        achievedTotal: barWeight,
        remainderTotal: Math.max(0, parsedTarget - barWeight),
        belowBar: parsedTarget > 0 && parsedTarget < barWeight,
      };
    }

    let remainingPerSide = (parsedTarget - barWeight) / 2;
    const perSidePlates: PlateSpec[] = [];
    const counts = new Map<number, number>();

    for (const plate of available) {
      while (remainingPerSide + 1e-6 >= plate.weight) {
        perSidePlates.push(plate);
        counts.set(plate.weight, (counts.get(plate.weight) || 0) + 1);
        remainingPerSide = Math.round((remainingPerSide - plate.weight) * 1000) / 1000;
      }
    }

    const weightPerSide =
      Math.round(perSidePlates.reduce((acc, p) => acc + p.weight, 0) * 100) / 100;
    const achievedTotal = Math.round((barWeight + weightPerSide * 2) * 100) / 100;
    const remainderTotal = Math.round((parsedTarget - achievedTotal) * 100) / 100;

    const groupedSummary = Array.from(counts.entries()).map(([weight, count]) => ({
      weight,
      count,
    }));

    return {
      perSidePlates,
      groupedSummary,
      weightPerSide,
      achievedTotal,
      remainderTotal,
      belowBar: false,
    };
  }, [parsedTarget, barWeight, enabledPlates, allPlates]);

  const handleConfirmApply = () => {
    if (onApplyWeight && calculation.achievedTotal > 0) {
      onApplyWeight(calculation.achievedTotal);
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Calculadora de Anilhas</Text>
              {exerciseName ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {exerciseName}
                </Text>
              ) : (
                <Text style={styles.subtitle}>Montagem simétrica por lado da barra</Text>
              )}
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Controle de Carga Total Alvo */}
            <Text style={styles.sectionLabel}>
              CARGA TOTAL ALVO ({weightUnit.toUpperCase()})
            </Text>
            <View style={styles.targetRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustTarget(-largeStep)}
              >
                <Text style={styles.stepBtnText}>-{largeStep}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustTarget(-smallStep)}
              >
                <Text style={styles.stepBtnText}>-{smallStep}</Text>
              </TouchableOpacity>

              <TextInput
                style={styles.targetInput}
                keyboardType="decimal-pad"
                selectTextOnFocus
                value={targetInput}
                onChangeText={setTargetInput}
              />

              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustTarget(smallStep)}
              >
                <Text style={styles.stepBtnText}>+{smallStep}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => adjustTarget(largeStep)}
              >
                <Text style={styles.stepBtnText}>+{largeStep}</Text>
              </TouchableOpacity>
            </View>

            {/* Seletor de Barra */}
            <Text style={styles.sectionLabel}>PESO DA BARRA</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.barScroll}
            >
              {barPresets.map((preset) => {
                const active = barWeight === preset.weight;
                return (
                  <TouchableOpacity
                    key={preset.weight}
                    style={[styles.barChip, active && styles.barChipActive]}
                    onPress={() => setBarWeight(preset.weight)}
                  >
                    <Text
                      style={[
                        styles.barChipText,
                        active && styles.barChipTextActive,
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Visualização Gráfica da Barra (1 Lado) */}
            <View style={styles.visualCard}>
              <View style={styles.visualHeaderRow}>
                <Text style={styles.visualTitle}>MONTAGEM EM CADA LADO</Text>
                <Text style={styles.perSideBadge}>
                  {calculation.weightPerSide} {weightUnit} / lado
                </Text>
              </View>

              <View style={styles.barDiagram}>
                {/* Eixo central da barra */}
                <View style={styles.barShaft} />
                {/* Batente / Colar interno */}
                <View style={styles.barCollar} />

                {calculation.perSidePlates.length === 0 ? (
                  <Text style={styles.emptyPlatesText}>
                    {calculation.belowBar
                      ? `Carga menor que a barra (${barWeight} ${weightUnit})`
                      : 'Apenas a barra (sem anilhas)'}
                  </Text>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.platesStack}
                  >
                    {calculation.perSidePlates.map((plate, idx) => (
                      <View
                        key={`${plate.weight}-${idx}`}
                        style={[
                          styles.plateBlock,
                          {
                            height: plate.height,
                            width: plate.width,
                            backgroundColor: plate.color,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.plateBlockText,
                            { color: plate.textColor },
                          ]}
                        >
                          {plate.label}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>

              {/* Lista resumida das anilhas por lado */}
              {calculation.groupedSummary.length > 0 && (
                <View style={styles.summaryWrap}>
                  {calculation.groupedSummary.map((item) => (
                    <View key={item.weight} style={styles.summaryPill}>
                      <Text style={styles.summaryPillText}>
                        {item.count}× {item.weight} {weightUnit}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {calculation.remainderTotal > 0 && !calculation.belowBar && (
                <Text style={styles.warningText}>
                  Carga atingida: {calculation.achievedTotal} {weightUnit} (diferença de{' '}
                  {calculation.remainderTotal} {weightUnit} com as anilhas selecionadas)
                </Text>
              )}
            </View>

            {/* Filtro de Anilhas Disponíveis na Academia */}
            <Text style={styles.sectionLabel}>
              ANILHAS DISPONÍVEIS (TOQUE PARA ATIVAR/DESATIVAR)
            </Text>
            <View style={styles.platesFilterWrap}>
              {allPlates.map((plate) => {
                const enabled = enabledPlates.includes(plate.weight);
                return (
                  <TouchableOpacity
                    key={plate.weight}
                    style={[
                      styles.plateToggleChip,
                      enabled && styles.plateToggleChipActive,
                    ]}
                    onPress={() => togglePlateAvailability(plate.weight)}
                  >
                    <View
                      style={[
                        styles.plateDot,
                        { backgroundColor: enabled ? plate.color : '#334155' },
                      ]}
                    />
                    <Text
                      style={[
                        styles.plateToggleText,
                        enabled && styles.plateToggleTextActive,
                      ]}
                    >
                      {plate.weight} {weightUnit}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {onApplyWeight ? (
            <TouchableOpacity style={styles.applyBtn} onPress={handleConfirmApply}>
              <Ionicons name="checkmark-circle" size={20} color="#000000" />
              <Text style={styles.applyBtnText}>
                Aplicar {calculation.achievedTotal} {weightUnit} na Série
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>Fechar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#121824',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: '#1E293B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    color: '#00ff00',
    marginTop: 2,
    fontWeight: '600',
  },
  closeBtn: {
    padding: 6,
    backgroundColor: '#1E293B',
    borderRadius: 10,
  },

  sectionLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 4,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  stepBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    minWidth: 44,
    alignItems: 'center',
  },
  stepBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  targetInput: {
    flex: 1,
    backgroundColor: '#0B0E14',
    color: '#00ff00',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00ff00',
  },

  barScroll: {
    gap: 8,
    paddingBottom: 14,
  },
  barChip: {
    backgroundColor: '#0B0E14',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  barChipActive: {
    backgroundColor: '#1E293B',
    borderColor: '#00ff00',
  },
  barChipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  barChipTextActive: {
    color: '#00ff00',
    fontWeight: 'bold',
  },

  visualCard: {
    backgroundColor: '#0B0E14',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  visualHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  visualTitle: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  perSideBadge: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  barDiagram: {
    height: 112,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    borderRadius: 10,
    paddingHorizontal: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  barShaft: {
    position: 'absolute',
    left: 0,
    right: 12,
    height: 10,
    backgroundColor: '#475569',
    borderRadius: 4,
  },
  barCollar: {
    width: 10,
    height: 28,
    backgroundColor: '#94A3B8',
    borderRadius: 2,
    marginRight: 4,
    zIndex: 2,
  },
  platesStack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingRight: 16,
  },
  plateBlock: {
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.35)',
  },
  plateBlockText: {
    fontSize: 9,
    fontWeight: 'bold',
    transform: [{ rotate: '-90deg' }],
    width: 30,
    textAlign: 'center',
  },
  emptyPlatesText: {
    color: '#94A3B8',
    fontSize: 12,
    marginLeft: 10,
    backgroundColor: '#121824',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },

  summaryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  summaryPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  summaryPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  warningText: {
    color: '#FBBF24',
    fontSize: 11,
    marginTop: 8,
  },

  platesFilterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  plateToggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0B0E14',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  plateToggleChipActive: {
    borderColor: '#475569',
    backgroundColor: '#1E293B',
  },
  plateDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  plateToggleText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: 'bold',
  },
  plateToggleTextActive: {
    color: '#FFFFFF',
  },

  applyBtn: {
    backgroundColor: '#00ff00',
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  applyBtnText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: 'bold',
  },
  doneBtn: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});