import { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService } from '../../src/services/localDbService';
import { settingsService, WeightUnit, OneRmFormula } from '../../src/services/settingsService';
import { ProgressChart, ChartDataPoint } from '../../src/components/ProgressChart';
import { ExerciseMediaPreview } from '../../src/components/ExerciseMediaPreview';
import { ProgressKpiStrip } from '../../src/components/progress/ProgressKpiStrip';
import { ProgressSessionHistoryList } from '../../src/components/progress/ProgressSessionHistoryList';
import { ExercisePickerModal } from '../../src/components/progress/ExercisePickerModal';
import {
  MetricType,
  ProgressExerciseOption,
  NormalizedHistoryEntry,
  normalizeExerciseHistory,
  computeProgressKpis,
  buildProgressChartData,
} from '../../src/utils/progressAnalytics';
import { translateCategory } from '../../src/i18n/translations';
import { useTranslations } from '../../src/i18n/useTranslations';

export default function ProgressTabScreen() {
  const router = useRouter();
  const { t, language } = useTranslations();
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

  const loadHistoryForExercise = useCallback(
    (exerciseId: number, unit: WeightUnit, formula: OneRmFormula, lang: 'pt-BR' | 'en') => {
      try {
        const rawHistory = localDbService.getExerciseProgressHistory(
          exerciseId
        ) as unknown as Record<string, unknown>[];
        setHistory(normalizeExerciseHistory(rawHistory, unit, formula, lang));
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

      const rawList = localDbService.getExercisesForProgress() as unknown as Record<
        string,
        unknown
      >[];

      const options: ProgressExerciseOption[] = rawList.map((row) => ({
        exercise_id: Number(row.exercise_id ?? row.id),
        exercise_name: String(row.exercise_name ?? row.name ?? t.progress.exerciseFallback),
        category: String(row.category ?? 'Geral'),
        session_count: Number(row.session_count ?? row.sessions ?? 1),
      }));

      setAvailableExercises(options);

      if (options.length > 0) {
        const currentId = selectedExerciseIdRef.current;
        const stillExists =
          currentId !== null ? options.find((o) => o.exercise_id === currentId) : null;
        const target = stillExists || options[0];
        selectedExerciseIdRef.current = target.exercise_id;
        setSelectedExercise(target);
        loadHistoryForExercise(
          target.exercise_id,
          prefs.weightUnit,
          prefs.oneRmFormula,
          language
        );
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
  }, [loadHistoryForExercise, t.progress.exerciseFallback, language]);

  useFocusEffect(
    useCallback(() => {
      loadProgressOverview();
    }, [loadProgressOverview])
  );

  const handleSelectExercise = (option: ProgressExerciseOption) => {
    selectedExerciseIdRef.current = option.exercise_id;
    setSelectedExercise(option);
    loadHistoryForExercise(option.exercise_id, weightUnit, oneRmFormula, language);
    setPickerVisible(false);
  };

  const kpis = useMemo(() => computeProgressKpis(history), [history]);

  const chartData: ChartDataPoint[] = useMemo(
    () =>
      buildProgressChartData(history, selectedMetric, {
        setsCountLabel: t.progress.chartSetsCount,
      }),
    [history, selectedMetric, t.progress.chartSetsCount]
  );

  const metricConfig = useMemo(() => {
    const formulaLabel = settingsService.getOneRmFormulaLabel(oneRmFormula);
    if (selectedMetric === 'estimated_1rm') {
      return {
        title: t.progress.chartTitle1Rm(formulaLabel),
        color: '#38BDF8',
        unit: weightUnit,
      };
    }
    if (selectedMetric === 'total_volume') {
      return { title: t.progress.chartTitleVolume, color: '#A855F7', unit: weightUnit };
    }
    return { title: t.progress.chartTitleMaxWeight, color: '#00ff00', unit: weightUnit };
  }, [selectedMetric, weightUnit, oneRmFormula, t]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00ff00" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="stats-chart" size={22} color="#00ff00" />
          <View>
            <Text style={styles.headerTitle}>{t.progress.headerTitle}</Text>
            <Text style={styles.headerSubtitle}>
              {t.progress.exercisesWithHistory(availableExercises.length)}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.settingsBtn} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {availableExercises.length === 0 ? (
        <View style={styles.globalEmpty}>
          <View style={styles.globalEmptyIcon}>
            <Ionicons name="barbell-outline" size={42} color="#00ff00" />
          </View>
          <Text style={styles.globalEmptyTitle}>{t.progress.emptyTitle}</Text>
          <Text style={styles.globalEmptySub}>{t.progress.emptySubtitle}</Text>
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
                <Text style={styles.selectorEyebrow}>
                  {t.progress.selectedExerciseEyebrow}
                </Text>
                <Text style={styles.selectorName} numberOfLines={1}>
                  {selectedExercise.exercise_name}
                </Text>
                <Text style={styles.selectorMeta}>
                  {translateCategory(selectedExercise.category, language)} •{' '}
                  {t.progress.sessionsRecorded(history.length)}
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
                const active = selectedExercise?.exercise_id === item.exercise_id;
                return (
                  <TouchableOpacity
                    key={item.exercise_id}
                    style={[styles.quickChip, active && styles.quickChipActive]}
                    onPress={() => handleSelectExercise(item)}
                  >
                    <Text
                      style={[styles.quickChipText, active && styles.quickChipTextActive]}
                      numberOfLines={1}
                    >
                      {item.exercise_name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <ProgressKpiStrip kpis={kpis} weightUnit={weightUnit} oneRmFormula={oneRmFormula} />

          {/* Card Principal do Gráfico */}
          <View style={styles.chartCard}>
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
                  {t.progress.tabMaxWeight}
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
                  {t.progress.tabEstimated1Rm}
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
                  {t.progress.tabVolume}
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

          <ProgressSessionHistoryList
            history={history}
            prWeight={kpis.prWeight}
            growthPct={kpis.growthPct}
            weightUnit={weightUnit}
          />
        </ScrollView>
      )}

      <ExercisePickerModal
        visible={pickerVisible}
        exercises={availableExercises}
        selectedExerciseId={selectedExercise?.exercise_id ?? null}
        onSelect={handleSelectExercise}
        onClose={() => setPickerVisible(false)}
      />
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
});
