import { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService } from '../../src/services/localDbService';
import {
  settingsService,
  WeightUnit,
  OneRmFormula,
} from '../../src/services/settingsService';
import { ProgressChart, ChartDataPoint } from '../../src/components/ProgressChart';
import { ExerciseMediaPreview } from '../../src/components/ExerciseMediaPreview';

type MetricType = 'max_weight' | 'estimated_1rm' | 'total_volume';

interface ProgressExerciseOption {
  exercise_id: number;
  exercise_name: string;
  category: string;
  session_count: number;
}

interface NormalizedHistoryEntry {
  sessionId: number;
  rawDate: string;
  formattedDate: string;
  shortDate: string;
  maxWeight: number;
  estimated1RM: number;
  totalVolume: number;
  bestSetLabel: string;
  setsCount: number;
}

const formatDateStrings = (raw: string) => {
  const safeIso = raw.includes('T') ? raw : raw.replace(' ', 'T');
  const parsed = new Date(safeIso);
  if (Number.isNaN(parsed.getTime())) {
    return { formattedDate: raw, shortDate: raw.slice(0, 5) };
  }
  const day = parsed.getDate().toString().padStart(2, '0');
  const month = (parsed.getMonth() + 1).toString().padStart(2, '0');
  const year = parsed.getFullYear().toString().slice(-2);
  return {
    formattedDate: `${day}/${month}/${year}`,
    shortDate: `${day}/${month}`,
  };
};

export default function ProgressTabScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [oneRmFormula, setOneRmFormula] = useState<OneRmFormula>('epley');

  const [availableExercises, setAvailableExercises] = useState<ProgressExerciseOption[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<ProgressExerciseOption | null>(
    null
  );
  const selectedExerciseIdRef = useRef<number | null>(null);

  const [history, setHistory] = useState<NormalizedHistoryEntry[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<MetricType>('max_weight');

  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const loadHistoryForExercise = useCallback(
    (exerciseId: number, unit: WeightUnit, formula: OneRmFormula) => {
      try {
        const rawHistory: any[] =
          typeof (localDbService as any).getExerciseProgressHistory === 'function'
            ? (localDbService as any).getExerciseProgressHistory(exerciseId)
            : [];

        const normalized: NormalizedHistoryEntry[] = rawHistory.map((item, idx) => {
          const rawDate = String(item.date ?? item.start_time ?? item.created_at ?? '');
          const { formattedDate, shortDate } = formatDateStrings(rawDate);

          const rawMaxWeightKg =
            Number(item.max_weight ?? item.maxWeight ?? item.weight_kg ?? 0) || 0;
          const bestReps = Number(item.best_reps ?? item.reps_completed ?? 0) || 0;
          const rawTotalVolumeKg =
            Number(item.total_volume ?? item.totalVolume ?? 0) || 0;

          const maxWeight = settingsService.toDisplayWeight(rawMaxWeightKg, unit);
          const totalVolume = settingsService.toDisplayWeight(rawTotalVolumeKg, unit);

          const estimated1RM =
            bestReps > 0
              ? settingsService.calculateEstimated1RM(maxWeight, bestReps, formula)
              : settingsService.toDisplayWeight(
                  Number(item.estimated_1rm ?? item.estimated1RM ?? rawMaxWeightKg) || 0,
                  unit
                );

          const setsCount = Number(item.sets_count ?? item.setsCount ?? 0) || 0;
          const bestSetLabel =
            bestReps > 0
              ? `${maxWeight} ${unit} × ${bestReps}`
              : `${maxWeight} ${unit}`;

          return {
            sessionId: Number(item.session_id ?? item.id ?? idx + 1),
            rawDate,
            formattedDate,
            shortDate,
            maxWeight,
            estimated1RM,
            totalVolume,
            bestSetLabel,
            setsCount,
          };
        });

        setHistory(normalized);
      } catch (error) {
        console.error('Erro ao carregar histórico do exercício:', error);
        setHistory([]);
      }
    },
    []
  );

  const loadProgressOverview = useCallback(() => {
    try {
      const prefs = settingsService.getSettings();
      setWeightUnit(prefs.weightUnit);
      setOneRmFormula(prefs.oneRmFormula);

      let options: ProgressExerciseOption[] = [];

      if (typeof (localDbService as any).getExercisesForProgress === 'function') {
        const rawList: any[] = (localDbService as any).getExercisesForProgress();
        options = rawList.map((row) => ({
          exercise_id: Number(row.exercise_id ?? row.id),
          exercise_name: String(row.exercise_name ?? row.name ?? 'Exercício'),
          category: String(row.category ?? 'Geral'),
          session_count: Number(row.session_count ?? row.sessions ?? 1),
        }));
      } else {
        options = localDbService.getExercises().map((ex) => ({
          exercise_id: ex.id,
          exercise_name: ex.name,
          category: ex.category,
          session_count: 0,
        }));
      }

      setAvailableExercises(options);

      if (options.length > 0) {
        const currentId = selectedExerciseIdRef.current;
        const stillExists =
          currentId !== null
            ? options.find((o) => o.exercise_id === currentId)
            : null;
        const target = stillExists || options[0];
        selectedExerciseIdRef.current = target.exercise_id;
        setSelectedExercise(target);
        loadHistoryForExercise(target.exercise_id, prefs.weightUnit, prefs.oneRmFormula);
      } else {
        selectedExerciseIdRef.current = null;
        setSelectedExercise(null);
        setHistory([]);
      }
    } catch (error) {
      console.error('Erro ao carregar aba de progresso:', error);
    } finally {
      setLoading(false);
    }
  }, [loadHistoryForExercise]);

  useFocusEffect(
    useCallback(() => {
      loadProgressOverview();
    }, [loadProgressOverview])
  );

  const handleSelectExercise = (option: ProgressExerciseOption) => {
    selectedExerciseIdRef.current = option.exercise_id;
    setSelectedExercise(option);
    loadHistoryForExercise(option.exercise_id, weightUnit, oneRmFormula);
    setPickerVisible(false);
    setPickerSearch('');
  };

  const kpis = useMemo(() => {
    if (history.length === 0) {
      return { prWeight: 0, best1RM: 0, bestVolume: 0, growthPct: 0 };
    }
    const prWeight = Math.max(...history.map((h) => h.maxWeight));
    const best1RM = Math.max(...history.map((h) => h.estimated1RM));
    const bestVolume = Math.max(...history.map((h) => h.totalVolume));

    const firstVal = history[0].maxWeight;
    const lastVal = history[history.length - 1].maxWeight;
    const growthPct =
      firstVal > 0 ? Math.round(((lastVal - firstVal) / firstVal) * 100) : 0;

    return { prWeight, best1RM, bestVolume, growthPct };
  }, [history]);

  const chartData: ChartDataPoint[] = useMemo(() => {
    return history.map((entry) => {
      if (selectedMetric === 'max_weight') {
        return {
          date: entry.formattedDate,
          shortDate: entry.shortDate,
          value: entry.maxWeight,
          secondaryLabel: entry.bestSetLabel,
        };
      }
      if (selectedMetric === 'estimated_1rm') {
        return {
          date: entry.formattedDate,
          shortDate: entry.shortDate,
          value: entry.estimated1RM,
          secondaryLabel: `Base: ${entry.bestSetLabel}`,
        };
      }
      return {
        date: entry.formattedDate,
        shortDate: entry.shortDate,
        value: entry.totalVolume,
        secondaryLabel:
          entry.setsCount > 0 ? `${entry.setsCount} séries` : entry.bestSetLabel,
      };
    });
  }, [history, selectedMetric]);

  const metricConfig = useMemo(() => {
    const formulaLabel = settingsService.getOneRmFormulaLabel(oneRmFormula);
    if (selectedMetric === 'estimated_1rm') {
      return {
        title: `1RM Estimado (${formulaLabel})`,
        color: '#38BDF8',
        unit: weightUnit,
      };
    }
    if (selectedMetric === 'total_volume') {
      return { title: 'Volume Total da Sessão', color: '#A855F7', unit: weightUnit };
    }
    return { title: 'Carga Máxima', color: '#00ff00', unit: weightUnit };
  }, [selectedMetric, weightUnit, oneRmFormula]);

  const filteredPickerExercises = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return availableExercises;
    return availableExercises.filter(
      (item) =>
        item.exercise_name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [availableExercises, pickerSearch]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00ff00" />
      </View>
    );
  }

  const formattedMaxVolume =
    kpis.bestVolume >= 1000
      ? `${(kpis.bestVolume / 1000).toFixed(1)}${weightUnit === 'kg' ? 't' : 'klb'}`
      : `${kpis.bestVolume}${weightUnit}`;

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="stats-chart" size={22} color="#00ff00" />
          <View>
            <Text style={styles.headerTitle}>Progresso</Text>
            <Text style={styles.headerSubtitle}>
              {availableExercises.length}{' '}
              {availableExercises.length === 1
                ? 'exercício com histórico'
                : 'exercícios com histórico'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.settingsBtn}
          onPress={() => router.push('/settings')}
        >
          <Ionicons name="settings-outline" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {availableExercises.length === 0 ? (
        <View style={styles.globalEmpty}>
          <View style={styles.globalEmptyIcon}>
            <Ionicons name="barbell-outline" size={42} color="#00ff00" />
          </View>
          <Text style={styles.globalEmptyTitle}>Nenhum dado de treino ainda</Text>
          <Text style={styles.globalEmptySub}>
            Inicie e conclua uma sessão de treino na aba Treinos para desbloquear os
            gráficos de carga, 1RM estimado e volume.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {/* Card Seletor do Exercício Ativo */}
          {selectedExercise && (
            <TouchableOpacity
              style={styles.selectorCard}
              activeOpacity={0.8}
              onPress={() => setPickerVisible(true)}
            >
              <ExerciseMediaPreview
                exerciseId={selectedExercise.exercise_id}
                exerciseName={selectedExercise.exercise_name}
                category={selectedExercise.category}
                variant="thumbnail"
              />

              <View style={styles.selectorInfo}>
                <Text style={styles.selectorEyebrow}>EXERCÍCIO SELECIONADO</Text>
                <Text style={styles.selectorName} numberOfLines={1}>
                  {selectedExercise.exercise_name}
                </Text>
                <Text style={styles.selectorMeta}>
                  {selectedExercise.category} • {history.length}{' '}
                  {history.length === 1 ? 'sessão registrada' : 'sessões registradas'}
                </Text>
              </View>

              <View style={styles.selectorBtn}>
                <Ionicons name="swap-horizontal" size={18} color="#00ff00" />
              </View>
            </TouchableOpacity>
          )}

          {/* Atalhos rápidos dos exercícios mais treinados */}
          {availableExercises.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickChipsRow}
            >
              {availableExercises.slice(0, 8).map((item) => {
                const active =
                  selectedExercise?.exercise_id === item.exercise_id;
                return (
                  <TouchableOpacity
                    key={item.exercise_id}
                    style={[styles.quickChip, active && styles.quickChipActive]}
                    onPress={() => handleSelectExercise(item)}
                  >
                    <Text
                      style={[
                        styles.quickChipText,
                        active && styles.quickChipTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {item.exercise_name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Cards de KPIs */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <Ionicons name="trophy" size={13} color="#FFD700" />
                <Text style={styles.kpiLabel}>PR MÁXIMO</Text>
              </View>
              <Text style={[styles.kpiValue, { color: '#FFD700' }]}>
                {kpis.prWeight} {weightUnit}
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <Ionicons name="flash" size={13} color="#38BDF8" />
                <Text style={styles.kpiLabel}>
                  1RM ({settingsService.getOneRmFormulaLabel(oneRmFormula).toUpperCase()})
                </Text>
              </View>
              <Text style={[styles.kpiValue, { color: '#38BDF8' }]}>
                {kpis.best1RM} {weightUnit}
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <Ionicons name="layers" size={13} color="#A855F7" />
                <Text style={styles.kpiLabel}>VOL. MÁX</Text>
              </View>
              <Text style={[styles.kpiValue, { color: '#A855F7' }]}>
                {formattedMaxVolume}
              </Text>
            </View>
          </View>

          {/* Card Principal do Gráfico */}
          <View style={styles.chartCard}>
            {/* Seletor de Métrica */}
            <View style={styles.metricTabs}>
              <TouchableOpacity
                style={[
                  styles.metricTab,
                  selectedMetric === 'max_weight' && styles.metricTabActiveGreen,
                ]}
                onPress={() => setSelectedMetric('max_weight')}
              >
                <Text
                  style={[
                    styles.metricTabText,
                    selectedMetric === 'max_weight' && { color: '#00ff00' },
                  ]}
                >
                  Carga Máx.
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.metricTab,
                  selectedMetric === 'estimated_1rm' && styles.metricTabActiveBlue,
                ]}
                onPress={() => setSelectedMetric('estimated_1rm')}
              >
                <Text
                  style={[
                    styles.metricTabText,
                    selectedMetric === 'estimated_1rm' && { color: '#38BDF8' },
                  ]}
                >
                  1RM Est.
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.metricTab,
                  selectedMetric === 'total_volume' && styles.metricTabActivePurple,
                ]}
                onPress={() => setSelectedMetric('total_volume')}
              >
                <Text
                  style={[
                    styles.metricTabText,
                    selectedMetric === 'total_volume' && { color: '#A855F7' },
                  ]}
                >
                  Volume
                </Text>
              </TouchableOpacity>
            </View>

            <ProgressChart
              data={chartData}
              unit={metricConfig.unit}
              accentColor={metricConfig.color}
              metricTitle={metricConfig.title}
            />
          </View>

          {/* Histórico Detalhado por Sessão */}
          <View style={styles.historyHeaderRow}>
            <Text style={styles.sectionTitle}>HISTÓRICO DE SESSÕES</Text>
            {history.length >= 2 && kpis.growthPct !== 0 && (
              <Text
                style={[
                  styles.growthBadgeText,
                  { color: kpis.growthPct > 0 ? '#00ff00' : '#F87171' },
                ]}
              >
                {kpis.growthPct > 0 ? `+${kpis.growthPct}%` : `${kpis.growthPct}%`} desde o
                início
              </Text>
            )}
          </View>

          {[...history].reverse().map((item, idx) => {
            const isPR = item.maxWeight === kpis.prWeight && kpis.prWeight > 0;
            return (
              <View key={`${item.sessionId}-${idx}`} style={styles.historyRow}>
                <View style={styles.historyDateBox}>
                  <Text style={styles.historyDateText}>{item.formattedDate}</Text>
                </View>

                <View style={styles.historyMain}>
                  <View style={styles.historyTopLine}>
                    <Text style={styles.historySetText}>{item.bestSetLabel}</Text>
                    {isPR && (
                      <View style={styles.inlinePrBadge}>
                        <Ionicons name="trophy" size={10} color="#FFD700" />
                        <Text style={styles.inlinePrText}>PR</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.historySubText}>
                    1RM est.: {item.estimated1RM} {weightUnit} • Volume: {item.totalVolume}{' '}
                    {weightUnit}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Modal de Seleção de Exercício */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecionar Exercício</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setPickerVisible(false)}
              >
                <Ionicons name="close" size={22} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={17} color="#64748B" />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Buscar exercício com histórico..."
                placeholderTextColor="#64748B"
                value={pickerSearch}
                onChangeText={setPickerSearch}
              />
            </View>

            <FlatList
              data={filteredPickerExercises}
              keyExtractor={(item) => String(item.exercise_id)}
              renderItem={({ item }) => {
                const isSelected =
                  selectedExercise?.exercise_id === item.exercise_id;
                return (
                  <TouchableOpacity
                    style={[
                      styles.pickerRow,
                      isSelected && styles.pickerRowSelected,
                    ]}
                    onPress={() => handleSelectExercise(item)}
                  >
                    <ExerciseMediaPreview
                      exerciseId={item.exercise_id}
                      exerciseName={item.exercise_name}
                      category={item.category}
                      variant="thumbnail"
                    />
                    <View style={styles.pickerRowInfo}>
                      <Text style={styles.pickerRowName}>{item.exercise_name}</Text>
                      <Text style={styles.pickerRowMeta}>
                        {item.category} • {item.session_count}{' '}
                        {item.session_count === 1 ? 'sessão' : 'sessões'}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={22} color="#00ff00" />
                    )}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0B0E14',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 56,
    paddingBottom: 14,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { fontSize: 19, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 12, color: '#64748B', marginTop: 1 },
  settingsBtn: {
    backgroundColor: '#1E293B',
    padding: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },

  content: { padding: 16, paddingBottom: 40 },

  globalEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  globalEmptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#121824',
    borderWidth: 1,
    borderColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  globalEmptyTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  globalEmptySub: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 10,
  },
  selectorInfo: {
    flex: 1,
    marginLeft: 12,
    paddingRight: 8,
  },
  selectorEyebrow: {
    color: '#00ff00',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  selectorName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 2,
  },
  selectorMeta: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  selectorBtn: {
    backgroundColor: '#1E293B',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },

  quickChipsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  quickChip: {
    backgroundColor: '#121824',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    maxWidth: 180,
  },
  quickChipActive: {
    backgroundColor: '#1E293B',
    borderColor: '#00ff00',
  },
  quickChipText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  quickChipTextActive: {
    color: '#00ff00',
    fontWeight: 'bold',
  },

  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  kpiLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },

  chartCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 18,
  },
  metricTabs: {
    flexDirection: 'row',
    backgroundColor: '#0B0E14',
    borderRadius: 10,
    padding: 4,
    gap: 4,
    marginBottom: 12,
  },
  metricTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  metricTabActiveGreen: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 0, 0.35)',
  },
  metricTabActiveBlue: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  metricTabActivePurple: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.35)',
  },
  metricTabText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: 'bold',
  },

  historyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  growthBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 8,
    gap: 12,
  },
  historyDateBox: {
    backgroundColor: '#0B0E14',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  historyDateText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  historyMain: {
    flex: 1,
  },
  historyTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historySetText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  inlinePrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 215, 0, 0.14)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  inlinePrText: {
    color: '#FFD700',
    fontSize: 10,
    fontWeight: 'bold',
  },
  historySubText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#121824',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '82%',
    borderTopWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalCloseBtn: {
    backgroundColor: '#1E293B',
    padding: 6,
    borderRadius: 10,
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B0E14',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 8,
    marginBottom: 12,
  },
  modalSearchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#0B0E14',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 8,
  },
  pickerRowSelected: {
    borderColor: '#00ff00',
  },
  pickerRowInfo: {
    flex: 1,
    marginLeft: 12,
  },
  pickerRowName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  pickerRowMeta: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
});