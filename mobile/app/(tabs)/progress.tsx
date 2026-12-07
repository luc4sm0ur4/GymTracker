import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, {
  Polyline,
  Polygon,
  Circle,
  Line,
  Text as SvgText,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import { localDbService, ExerciseProgressPoint } from '../../src/services/localDbService';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CHART_WIDTH = SCREEN_WIDTH - 64;
const CHART_HEIGHT = 200;
const PADDING_LEFT = 42;
const PADDING_RIGHT = 16;
const PADDING_TOP = 18;
const PADDING_BOTTOM = 28;

type MetricMode = 'max_weight' | 'estimated_1rm';

interface ExerciseOption {
  id: number;
  name: string;
  category: string;
  has_logs: boolean;
}

export default function ProgressScreen() {
  const [exercises, setExercises] = useState<ExerciseOption[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<ExerciseOption | null>(null);
  const [history, setHistory] = useState<ExerciseProgressPoint[]>([]);
  const [metricMode, setMetricMode] = useState<MetricMode>('max_weight');
  const [selectorVisible, setSelectorVisible] = useState(false);
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);

  const loadProgressData = useCallback(() => {
    const list = localDbService.getExercisesForProgress();
    setExercises(list);

    if (list.length === 0) {
      setSelectedExercise(null);
      setHistory([]);
      return;
    }

    const current =
      selectedExercise && list.some((e) => e.id === selectedExercise.id)
        ? selectedExercise
        : list[0];

    setSelectedExercise(current);
    const points = localDbService.getExerciseProgressHistory(current.id);
    setHistory(points);
    setSelectedPointIndex(points.length > 0 ? points.length - 1 : null);
  }, [selectedExercise]);

  useFocusEffect(
    useCallback(() => {
      loadProgressData();
    }, [loadProgressData])
  );

  const handleSelectExercise = (ex: ExerciseOption) => {
    setSelectedExercise(ex);
    const points = localDbService.getExerciseProgressHistory(ex.id);
    setHistory(points);
    setSelectedPointIndex(points.length > 0 ? points.length - 1 : null);
    setSelectorVisible(false);
  };

  const formatShortDate = (isoDate: string) => {
    const d = new Date(isoDate);
    if (isNaN(d.getTime())) return '--/--';
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    return `${day}/${month}`;
  };

  // Métricas resumidas
  const currentPR = history.reduce((max, p) => (p.max_weight > max ? p.max_weight : max), 0);
  const currentBest1RM = history.reduce((max, p) => (p.estimated_1rm > max ? p.estimated_1rm : max), 0);

  const firstValue = history.length > 0 ? history[0][metricMode] : 0;
  const lastValue = history.length > 0 ? history[history.length - 1][metricMode] : 0;
  const growthPercent =
    history.length >= 2 && firstValue > 0
      ? Math.round(((lastValue - firstValue) / firstValue) * 1000) / 10
      : 0;

  // Renderização do Gráfico SVG
  const renderChart = () => {
    if (history.length === 0) {
      return (
        <View style={styles.emptyChartBox}>
          <Ionicons name="analytics-outline" size={38} color="#334155" />
          <Text style={styles.emptyChartTitle}>Sem dados registrados</Text>
          <Text style={styles.emptyChartSub}>
            Conclua pelo menos uma sessão com carga neste exercício para visualizar sua evolução.
          </Text>
        </View>
      );
    }

    const values = history.map((p) => p[metricMode]);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const span = rawMax - rawMin;

    // Margem visual para evitar linha colada nas bordas
    const minVal = span === 0 ? Math.max(0, rawMin - 5) : Math.max(0, rawMin - span * 0.15);
    const maxVal = span === 0 ? rawMax + 5 : rawMax + span * 0.15;
    const range = maxVal - minVal || 1;

    const plotWidth = CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT;
    const plotHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;

    const coords = history.map((point, index) => {
      const val = point[metricMode];
      const x =
        history.length === 1
          ? PADDING_LEFT + plotWidth / 2
          : PADDING_LEFT + (index / (history.length - 1)) * plotWidth;
      const y = PADDING_TOP + plotHeight - ((val - minVal) / range) * plotHeight;
      return { x, y, val, date: formatShortDate(point.date) };
    });

    const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
    const areaPoints =
      coords.length >= 2
        ? `${coords[0].x},${PADDING_TOP + plotHeight} ${polylinePoints} ${coords[coords.length - 1].x},${PADDING_TOP + plotHeight}`
        : '';

    const yTicks = [0, 0.5, 1].map((t) => {
      const val = minVal + t * range;
      const y = PADDING_TOP + plotHeight - t * plotHeight;
      return { val: Math.round(val * 10) / 10, y };
    });

    const activeIdx =
      selectedPointIndex !== null && selectedPointIndex < coords.length
        ? selectedPointIndex
        : coords.length - 1;
    const activePoint = history[activeIdx];

    return (
      <View>
        {/* Destaque do Ponto Selecionado */}
        <View style={styles.selectedPointBar}>
          <Text style={styles.selectedPointDate}>
            Sessão de {formatShortDate(activePoint.date)}
          </Text>
          <Text style={styles.selectedPointValue}>
            {metricMode === 'max_weight'
              ? `${activePoint.max_weight} kg × ${activePoint.best_reps} reps`
              : `1RM Est.: ${activePoint.estimated_1rm} kg`}
          </Text>
        </View>

        <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
          <Defs>
            <LinearGradient id="neonFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#00ff00" stopOpacity="0.28" />
              <Stop offset="100%" stopColor="#00ff00" stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {/* Linhas de Grade Horizontais + Rótulos Y */}
          {yTicks.map((tick, i) => (
            <Line
              key={`grid-${i}`}
              x1={PADDING_LEFT}
              y1={tick.y}
              x2={CHART_WIDTH - PADDING_RIGHT}
              y2={tick.y}
              stroke="#1E293B"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
          ))}
          {yTicks.map((tick, i) => (
            <SvgText
              key={`ylabel-${i}`}
              x={PADDING_LEFT - 8}
              y={tick.y + 4}
              fill="#64748B"
              fontSize="10"
              textAnchor="end"
            >
              {tick.val}
            </SvgText>
          ))}

          {/* Área preenchida sob a curva */}
          {coords.length >= 2 && <Polygon points={areaPoints} fill="url(#neonFill)" />}

          {/* Linha de Evolução */}
          {coords.length >= 2 && (
            <Polyline
              points={polylinePoints}
              fill="none"
              stroke="#00ff00"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Pontos de Cada Sessão */}
          {coords.map((c, idx) => {
            const isSelected = idx === activeIdx;
            return (
              <Circle
                key={`pt-${idx}`}
                cx={c.x}
                cy={c.y}
                r={isSelected ? 6 : 4}
                fill={isSelected ? '#00ff00' : '#0B0E14'}
                stroke="#00ff00"
                strokeWidth="2"
                onPress={() => setSelectedPointIndex(idx)}
              />
            );
          })}

          {/* Datas no Eixo X (Primeira, Meio e Última para evitar sobreposição) */}
          {coords.map((c, idx) => {
            const showLabel =
              coords.length <= 5 ||
              idx === 0 ||
              idx === coords.length - 1 ||
              idx === Math.floor(coords.length / 2);

            if (!showLabel) return null;

            return (
              <SvgText
                key={`xlabel-${idx}`}
                x={c.x}
                y={CHART_HEIGHT - 6}
                fill="#64748B"
                fontSize="10"
                textAnchor="middle"
              >
                {c.date}
              </SvgText>
            );
          })}
        </Svg>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Progresso & 1RM</Text>
        <Text style={styles.headerSubtitle}>Evolução de força por exercício</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Seletor de Exercício */}
        <TouchableOpacity
          style={styles.selectorBtn}
          onPress={() => setSelectorVisible(true)}
          disabled={exercises.length === 0}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.selectorLabel}>EXERCÍCIO SELECIONADO</Text>
            <Text style={styles.selectorValue} numberOfLines={1}>
              {selectedExercise ? selectedExercise.name : 'Nenhum exercício cadastrado'}
            </Text>
            {selectedExercise && (
              <Text style={styles.selectorCategory}>{selectedExercise.category}</Text>
            )}
          </View>
          <Ionicons name="chevron-down" size={20} color="#00ff00" />
        </TouchableOpacity>

        {/* Cards de KPI: PR Atual, 1RM Estimado e Evolução */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Ionicons name="trophy" size={14} color="#FFD700" />
              <Text style={styles.kpiLabel}>RECORDE (PR)</Text>
            </View>
            <Text style={[styles.kpiValue, { color: '#FFD700' }]}>
              {currentPR > 0 ? `${currentPR} kg` : '--'}
            </Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Ionicons name="barbell-outline" size={14} color="#00ff00" />
              <Text style={styles.kpiLabel}>1RM ESTIMADO</Text>
            </View>
            <Text style={[styles.kpiValue, { color: '#00ff00' }]}>
              {currentBest1RM > 0 ? `${currentBest1RM} kg` : '--'}
            </Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Ionicons name="trending-up" size={14} color="#FFFFFF" />
              <Text style={styles.kpiLabel}>EVOLUÇÃO</Text>
            </View>
            <Text
              style={[
                styles.kpiValue,
                { color: growthPercent >= 0 ? '#00ff00' : '#EF4444' },
              ]}
            >
              {history.length >= 2
                ? `${growthPercent > 0 ? '+' : ''}${growthPercent}%`
                : '--'}
            </Text>
          </View>
        </View>

        {/* Card do Gráfico */}
        <View style={styles.chartCard}>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleBtn, metricMode === 'max_weight' && styles.toggleBtnActive]}
              onPress={() => setMetricMode('max_weight')}
            >
              <Text
                style={[
                  styles.toggleText,
                  metricMode === 'max_weight' && styles.toggleTextActive,
                ]}
              >
                Carga Máxima (kg)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toggleBtn, metricMode === 'estimated_1rm' && styles.toggleBtnActive]}
              onPress={() => setMetricMode('estimated_1rm')}
            >
              <Text
                style={[
                  styles.toggleText,
                  metricMode === 'estimated_1rm' && styles.toggleTextActive,
                ]}
              >
                1RM Estimado (kg)
              </Text>
            </TouchableOpacity>
          </View>

          {renderChart()}
        </View>

        {/* Histórico Detalhado por Sessão */}
        {history.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.sectionTitle}>HISTÓRICO DE SESSÕES ({history.length})</Text>

            {[...history].reverse().map((item) => (
              <View key={item.session_id} style={styles.historyRow}>
                <View>
                  <Text style={styles.historyDate}>{formatShortDate(item.date)}</Text>
                  <Text style={styles.historyVolume}>
                    Volume total: {Math.round(item.total_volume)} kg
                  </Text>
                </View>

                <View style={styles.historyMetrics}>
                  <Text style={styles.historyWeight}>
                    {item.max_weight} kg × {item.best_reps}
                  </Text>
                  <Text style={styles.history1RM}>1RM: {item.estimated_1rm} kg</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal de Seleção de Exercício */}
      <Modal visible={selectorVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Selecionar Exercício</Text>
              <TouchableOpacity onPress={() => setSelectorVisible(false)}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={exercises}
              keyExtractor={(item) => String(item.id)}
              style={{ maxHeight: 380 }}
              renderItem={({ item }) => {
                const isSelected = selectedExercise?.id === item.id;
                return (
                  <TouchableOpacity
                    style={[styles.optionItem, isSelected && styles.optionItemSelected]}
                    onPress={() => handleSelectExercise(item)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionName}>{item.name}</Text>
                      <Text style={styles.optionCategory}>{item.category}</Text>
                    </View>

                    {item.has_logs ? (
                      <View style={styles.loggedBadge}>
                        <Text style={styles.loggedBadgeText}>Com dados</Text>
                      </View>
                    ) : (
                      <Text style={styles.noLogsText}>Sem registro</Text>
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 58,
    paddingBottom: 16,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 13, color: '#64748B', marginTop: 2 },

  content: { padding: 16, paddingBottom: 40 },

  selectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  selectorLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  selectorValue: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginTop: 2 },
  selectorCategory: { color: '#00ff00', fontSize: 12, marginTop: 2 },

  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  kpiHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 },
  kpiLabel: { color: '#64748B', fontSize: 9, fontWeight: 'bold' },
  kpiValue: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },

  chartCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 18,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#0B0E14',
    borderRadius: 10,
    padding: 4,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  toggleBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  toggleBtnActive: { backgroundColor: '#1E293B' },
  toggleText: { color: '#64748B', fontSize: 12, fontWeight: 'bold' },
  toggleTextActive: { color: '#00ff00' },

  selectedPointBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0B0E14',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  selectedPointDate: { color: '#94A3B8', fontSize: 12 },
  selectedPointValue: { color: '#00ff00', fontSize: 13, fontWeight: 'bold' },

  emptyChartBox: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16 },
  emptyChartTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold', marginTop: 10 },
  emptyChartSub: { color: '#64748B', fontSize: 12, textAlign: 'center', marginTop: 4 },

  historySection: { marginTop: 4 },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#121824',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  historyDate: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
  historyVolume: { color: '#64748B', fontSize: 12, marginTop: 2 },
  historyMetrics: { alignItems: 'flex-end' },
  historyWeight: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
  history1RM: { color: '#00ff00', fontSize: 12, fontWeight: '600', marginTop: 2 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#121824',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: 'bold' },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 8,
  },
  optionItemSelected: { backgroundColor: '#1E293B' },
  optionName: { color: '#FFFFFF', fontSize: 14, fontWeight: 'bold' },
  optionCategory: { color: '#64748B', fontSize: 12, marginTop: 2 },
  loggedBadge: {
    backgroundColor: '#0A290A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#00ff00',
  },
  loggedBadgeText: { color: '#00ff00', fontSize: 10, fontWeight: 'bold' },
  noLogsText: { color: '#64748B', fontSize: 11 },
});