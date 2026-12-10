import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  localDbService,
  WorkoutSession,
  ExerciseLog,
  SetType,
} from '../../src/services/localDbService';
import { settingsService, WeightUnit } from '../../src/services/settingsService';

interface EditableLogItem {
  tempKey: string;
  exercise_id: number;
  exercise_name: string;
  set_number: number;
  weightInput: string;
  repsInput: string;
  set_type: SetType;
}

const SET_TYPE_CYCLE: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];

const SET_TYPE_META: Record<
  SetType,
  { badge: string; label: string; color: string; border: string; bg: string }
> = {
  normal: {
    badge: 'N',
    label: 'Normal',
    color: '#FFFFFF',
    border: '#334155',
    bg: '#1E293B',
  },
  warmup: {
    badge: 'W',
    label: 'Aquec.',
    color: '#F59E0B',
    border: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.15)',
  },
  dropset: {
    badge: 'D',
    label: 'Drop',
    color: '#A855F7',
    border: '#A855F7',
    bg: 'rgba(168, 85, 247, 0.15)',
  },
  failure: {
    badge: 'F',
    label: 'Falha',
    color: '#EF4444',
    border: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.15)',
  },
};

export default function WorkoutHistoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const sessionId = parseInt(Array.isArray(id) ? id[0] : id || '0', 10);

  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [editableLogs, setEditableLogs] = useState<EditableLogItem[]>([]);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(() => {
    if (!sessionId) return;
    try {
      const prefs = settingsService.getSettings();
      setWeightUnit(prefs.weightUnit);

      const found = localDbService.getWorkoutSessionById(sessionId);
      setSession(found);

      if (found) {
        setEditableLogs(
          found.logs.map((log, idx) => ({
            tempKey: `${log.id ?? idx}-${idx}`,
            exercise_id: log.exercise_id,
            exercise_name: log.exercise_name,
            set_number: log.set_number,
            weightInput: String(
              settingsService.toDisplayWeight(log.weight_kg, prefs.weightUnit)
            ),
            repsInput: String(log.reps_completed),
            set_type: log.set_type || 'normal',
          }))
        );
      }
      setHasChanges(false);
    } catch (error) {
      console.error('Erro ao carregar detalhes da sessão:', error);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useFocusEffect(
    useCallback(() => {
      loadSession();
    }, [loadSession])
  );

  const groupedExercises = useMemo(() => {
    const groups: {
      exercise_id: number;
      exercise_name: string;
      items: { item: EditableLogItem; flatIndex: number }[];
    }[] = [];

    editableLogs.forEach((item, flatIndex) => {
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.exercise_id === item.exercise_id) {
        lastGroup.items.push({ item, flatIndex });
      } else {
        groups.push({
          exercise_id: item.exercise_id,
          exercise_name: item.exercise_name,
          items: [{ item, flatIndex }],
        });
      }
    });

    return groups;
  }, [editableLogs]);

  const summary = useMemo(() => {
    let totalVolumeDisplay = 0;
    let workingSets = 0;

    editableLogs.forEach((item) => {
      const w = parseFloat(item.weightInput.replace(',', '.')) || 0;
      const r = parseInt(item.repsInput, 10) || 0;
      totalVolumeDisplay += w * r;
      if (item.set_type !== 'warmup') {
        workingSets++;
      }
    });

    return {
      totalVolume: Math.round(totalVolumeDisplay * 10) / 10,
      workingSets,
      totalSets: editableLogs.length,
    };
  }, [editableLogs]);

  const handleCycleSetType = (flatIndex: number) => {
    setEditableLogs((prev) =>
      prev.map((item, idx) => {
        if (idx !== flatIndex) return item;
        const nextIdx =
          (SET_TYPE_CYCLE.indexOf(item.set_type) + 1) % SET_TYPE_CYCLE.length;
        return { ...item, set_type: SET_TYPE_CYCLE[nextIdx] };
      })
    );
    setHasChanges(true);
  };

  const handleUpdateField = (
    flatIndex: number,
    field: 'weightInput' | 'repsInput',
    value: string
  ) => {
    setEditableLogs((prev) =>
      prev.map((item, idx) => (idx === flatIndex ? { ...item, [field]: value } : item))
    );
    setHasChanges(true);
  };

  const handleRemoveSet = (flatIndex: number) => {
    if (editableLogs.length <= 1) {
      Alert.alert(
        'Atenção',
        'A sessão precisa ter pelo menos uma série. Para apagar o treino completo, use o botão de lixeira no topo.'
      );
      return;
    }

    setEditableLogs((prev) => prev.filter((_, idx) => idx !== flatIndex));
    setHasChanges(true);
  };

  const handleSaveChanges = () => {
    if (!session) return;

    const counters = new Map<number, number>();
    const normalizedLogs: ExerciseLog[] = editableLogs.map((item) => {
      const nextSetNum = (counters.get(item.exercise_id) || 0) + 1;
      counters.set(item.exercise_id, nextSetNum);

      const enteredWeight =
        parseFloat(String(item.weightInput).replace(',', '.')) || 0;
      const weightKg = settingsService.fromDisplayWeight(
        enteredWeight,
        weightUnit
      );
      const reps = parseInt(item.repsInput, 10) || 0;

      return {
        exercise_id: item.exercise_id,
        exercise_name: item.exercise_name,
        set_number: nextSetNum,
        reps_completed: reps,
        weight_kg: weightKg,
        set_type: item.set_type,
      };
    });

    const ok = localDbService.updateWorkoutSessionLogs(session.id, normalizedLogs);
    if (ok) {
      Alert.alert('Alterações Salvas', 'Os registros deste treino foram atualizados.');
      loadSession();
    } else {
      Alert.alert('Erro', 'Não foi possível salvar as alterações.');
    }
  };

  const handleDeleteSession = () => {
    if (!session) return;
    Alert.alert(
      'Excluir Treino',
      'Deseja apagar permanentemente esta sessão do histórico? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            const ok = localDbService.deleteWorkoutSession(session.id);
            if (ok) {
              router.back();
            } else {
              Alert.alert('Erro', 'Não foi possível excluir a sessão.');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00ff00" />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.emptyText}>Sessão não encontrada.</Text>
        <TouchableOpacity style={styles.backFallbackBtn} onPress={() => router.back()}>
          <Text style={styles.backFallbackText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const startDate = new Date(session.start_time);
  const formattedDate = startDate.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const durationMin = Math.max(
    1,
    Math.round(
      (new Date(session.end_time).getTime() - startDate.getTime()) / 60000
    )
  );

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {session.routine_name || 'Detalhes do Treino'}
          </Text>
          <Text style={styles.headerSub}>{formattedDate}</Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.deleteHeaderBtn}
            onPress={handleDeleteSession}
          >
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
          </TouchableOpacity>

          {hasChanges && (
            <TouchableOpacity style={styles.saveHeaderBtn} onPress={handleSaveChanges}>
              <Text style={styles.saveHeaderBtnText}>Salvar</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {/* Resumo da Sessão */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>DURAÇÃO</Text>
            <Text style={styles.kpiValue}>{durationMin} min</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>VOLUME</Text>
            <Text style={styles.kpiValue}>
              {summary.totalVolume} {weightUnit}
            </Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>SÉRIES VÁLIDAS</Text>
            <Text style={styles.kpiValue}>
              {summary.workingSets}/{summary.totalSets}
            </Text>
          </View>
        </View>

        {/* Legenda de Tipos de Série */}
        <View style={styles.legendBar}>
          <Text style={styles.legendTitle}>Toque na tag da série para alterar:</Text>
          <View style={styles.legendChips}>
            {(['normal', 'warmup', 'dropset', 'failure'] as SetType[]).map((t) => {
              const meta = SET_TYPE_META[t];
              return (
                <View key={t} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: meta.bg, borderColor: meta.border },
                    ]}
                  >
                    <Text style={[styles.legendDotText, { color: meta.color }]}>
                      {meta.badge}
                    </Text>
                  </View>
                  <Text style={styles.legendLabel}>{meta.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Cards por Exercício */}
        {groupedExercises.map((group) => (
          <View key={group.exercise_id} style={styles.exerciseCard}>
            <Text style={styles.exerciseName}>{group.exercise_name}</Text>

            <View style={styles.tableHeader}>
              <Text style={[styles.colHeader, { width: 42 }]}>TIPO</Text>
              <Text style={[styles.colHeader, { flex: 1 }]}>
                {weightUnit.toUpperCase()}
              </Text>
              <Text style={[styles.colHeader, { flex: 1 }]}>REPS</Text>
              <Text style={[styles.colHeader, { width: 34 }]}> </Text>
            </View>

            {group.items.map(({ item, flatIndex }, localIdx) => {
              const meta = SET_TYPE_META[item.set_type];
              const badgeText =
                item.set_type === 'normal' ? String(localIdx + 1) : meta.badge;

              return (
                <View key={item.tempKey} style={styles.setRow}>
                  <TouchableOpacity
                    style={[
                      styles.typePillBtn,
                      { backgroundColor: meta.bg, borderColor: meta.border },
                    ]}
                    onPress={() => handleCycleSetType(flatIndex)}
                  >
                    <Text style={[styles.typePillText, { color: meta.color }]}>
                      {badgeText}
                    </Text>
                  </TouchableOpacity>

                  <TextInput
                    style={styles.input}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    value={item.weightInput}
                    onChangeText={(val) =>
                      handleUpdateField(flatIndex, 'weightInput', val)
                    }
                  />

                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    selectTextOnFocus
                    value={item.repsInput}
                    onChangeText={(val) =>
                      handleUpdateField(flatIndex, 'repsInput', val)
                    }
                  />

                  <TouchableOpacity
                    style={styles.removeSetBtn}
                    onPress={() => handleRemoveSet(flatIndex)}
                  >
                    <Ionicons name="close-circle-outline" size={18} color="#64748B" />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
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
  emptyText: { color: '#64748B', fontSize: 15, marginBottom: 12 },
  backFallbackBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backFallbackText: { color: '#00ff00', fontWeight: 'bold' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 58,
    paddingBottom: 14,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  headerCenter: { flex: 1, alignItems: 'center', marginHorizontal: 8 },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  headerSub: { color: '#64748B', fontSize: 11, marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deleteHeaderBtn: {
    backgroundColor: '#1E293B',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  saveHeaderBtn: {
    backgroundColor: '#00ff00',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveHeaderBtnText: { color: '#000000', fontSize: 13, fontWeight: 'bold' },

  content: { padding: 16, paddingBottom: 40 },

  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  kpiLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold' },
  kpiValue: { color: '#00ff00', fontSize: 15, fontWeight: 'bold', marginTop: 4 },

  legendBar: {
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  legendTitle: {
    color: '#64748B',
    fontSize: 11,
    marginBottom: 6,
  },
  legendChips: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legendDotText: { fontSize: 10, fontWeight: 'bold' },
  legendLabel: { color: '#94A3B8', fontSize: 11 },

  exerciseCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  exerciseName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  colHeader: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    backgroundColor: '#0B0E14',
    padding: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  typePillBtn: {
    width: 42,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typePillText: { fontSize: 13, fontWeight: 'bold' },
  input: {
    flex: 1,
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    borderRadius: 6,
    paddingVertical: 6,
    textAlign: 'center',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  removeSetBtn: {
    width: 34,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
});