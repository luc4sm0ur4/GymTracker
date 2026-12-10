import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Vibration,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import {
  localDbService,
  Routine,
  RoutineExercise,
  ExerciseLog,
  Exercise,
  SetType,
} from '../../src/services/localDbService';
import { settingsService, WeightUnit } from '../../src/services/settingsService';
import { ExerciseMediaPreview } from '../../src/components/ExerciseMediaPreview';
import { ExerciseDetailModal } from '../../src/components/ExerciseDetailModal';
import { PlateCalculatorModal } from '../../src/components/PlateCalculatorModal';

const ALERT_SOUND_URL = 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';

const SET_TYPE_CYCLE: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];

const SET_TYPE_STYLE: Record<
  SetType,
  { short: string; color: string; bg: string; border: string }
> = {
  normal: {
    short: 'N',
    color: '#FFFFFF',
    bg: 'transparent',
    border: 'transparent',
  },
  warmup: {
    short: 'W',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.16)',
    border: '#F59E0B',
  },
  dropset: {
    short: 'D',
    color: '#A855F7',
    bg: 'rgba(168, 85, 247, 0.16)',
    border: '#A855F7',
  },
  failure: {
    short: 'F',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.16)',
    border: '#EF4444',
  },
};

export default function WorkoutSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const routineId = parseInt(Array.isArray(id) ? id[0] : id || '0', 10);

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [startTime] = useState<string>(new Date().toISOString());
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(
    () => settingsService.getSettings().weightUnit
  );
  const activeUnitRef = useRef<WeightUnit>(weightUnit);

  // RECORDES PESSOAIS (PRs): { [exercise_id]: carga_maxima_em_kg }
  const [exercisePRs, setExercisePRs] = useState<{ [key: number]: number }>({});

  // HISTÓRICO DA ÚLTIMA SESSÃO POR EXERCÍCIO: { [exercise_id]: ExerciseLog[] }
  const [lastPerformances, setLastPerformances] = useState<{
    [key: number]: ExerciseLog[];
  }>({});

  // --- CRONÔMETRO GERAL DO TREINO ---
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // --- TIMER DE DESCANSO ---
  const [restTimeLeft, setRestTimeLeft] = useState<number | null>(null);
  const restIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // --- MODAL DE DETALHES / EXECUÇÃO DO EXERCÍCIO ---
  const [inspectExercise, setInspectExercise] = useState<Exercise | null>(null);

  // --- CALCULADORA DE ANILHAS ---
  const [plateCalcVisible, setPlateCalcVisible] = useState(false);
  const [plateCalcWeight, setPlateCalcWeight] = useState<number>(60);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{
    exerciseId: number;
    exerciseName: string;
    setIndex: number;
  } | null>(null);

  // --- MODAL DE EDIÇÃO DO EXERCÍCIO ---
  const [editingExercise, setEditingExercise] = useState<RoutineExercise | null>(null);
  const [editSets, setEditSets] = useState('3');
  const [editReps, setEditReps] = useState('10');
  const [editRest, setEditRest] = useState('60');

  // Estrutura dos logs do treino
  const [sessionLogs, setSessionLogs] = useState<{ [key: number]: any[] }>({});

  // Sincroniza unidade de carga caso o usuário altere nas Configurações durante o treino
  useFocusEffect(
    useCallback(() => {
      const latestUnit = settingsService.getSettings().weightUnit;
      const previousUnit = activeUnitRef.current;

      if (latestUnit !== previousUnit) {
        setSessionLogs((prevLogs) => {
          const converted: { [key: number]: any[] } = {};
          for (const [exId, sets] of Object.entries(prevLogs)) {
            converted[Number(exId)] = sets.map((s) => {
              const numericVal = parseFloat(
                String(s.weight_kg ?? '0').replace(',', '.')
              );
              if (!Number.isFinite(numericVal) || numericVal <= 0) {
                return s;
              }
              const inKg = settingsService.fromDisplayWeight(
                numericVal,
                previousUnit
              );
              const inNewUnit = settingsService.toDisplayWeight(inKg, latestUnit);
              return { ...s, weight_kg: String(inNewUnit) };
            });
          }
          return converted;
        });

        activeUnitRef.current = latestUnit;
      }

      setWeightUnit(latestUnit);
    }, [])
  );

  // Cronômetro Geral
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatElapsed = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const playBeepSound = async () => {
    if (!settingsService.getSettings().soundAlertEnabled) return;
    try {
      await setAudioModeAsync({ playsInSilentMode: true });
      const player = createAudioPlayer({ uri: ALERT_SOUND_URL });
      const subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          subscription.remove();
          player.remove();
        }
      });
      player.play();
    } catch (error) {
      console.warn('Erro ao reproduzir bip:', error);
    }
  };

  // Timer de Descanso com Alerta
  useEffect(() => {
    if (restTimeLeft === null) {
      if (restIntervalRef.current) clearInterval(restIntervalRef.current);
      return;
    }

    if (restTimeLeft <= 0) {
      playBeepSound();
      if (settingsService.getSettings().vibrationAlertEnabled) {
        Vibration.vibrate([0, 400, 200, 400]);
      }

      setRestTimeLeft(null);
      if (restIntervalRef.current) clearInterval(restIntervalRef.current);
      return;
    }

    if (restTimeLeft <= 5) {
      playBeepSound();
      if (settingsService.getSettings().vibrationAlertEnabled) {
        Vibration.vibrate(120);
      }
    }

    restIntervalRef.current = setInterval(() => {
      setRestTimeLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      if (restIntervalRef.current) clearInterval(restIntervalRef.current);
    };
  }, [restTimeLeft]);

  const startRestTimer = (seconds: number) => {
    const fallbackRest = settingsService.getSettings().defaultRestSeconds || 60;
    const timeToSet = seconds > 0 ? seconds : fallbackRest;
    setRestTimeLeft(timeToSet);
  };

  const addRestTime = (secondsToAdd: number) => {
    setRestTimeLeft((prev) => (prev !== null ? prev + secondsToAdd : secondsToAdd));
  };

  const cancelRestTimer = () => {
    setRestTimeLeft(null);
  };

  // Carregar Dados da Rotina + Recordes Pessoais (PRs) + Última Sessão
  const loadRoutineData = useCallback(() => {
    if (!routineId) return;
    try {
      const prefs = settingsService.getSettings();
      activeUnitRef.current = prefs.weightUnit;
      setWeightUnit(prefs.weightUnit);

      const data = localDbService.getRoutineById(routineId);
      if (data) {
        setRoutine(data);

        const prMap: { [key: number]: number } = {};
        const prevPerfMap: { [key: number]: ExerciseLog[] } = {};

        data.exercises.forEach((ex) => {
          prMap[ex.exercise_id] = localDbService.getExercisePR(ex.exercise_id);
          prevPerfMap[ex.exercise_id] = localDbService.getLastPerformanceForExercise(
            ex.exercise_id
          );
        });

        setExercisePRs(prMap);
        setLastPerformances(prevPerfMap);

        setSessionLogs((prevLogs) => {
          const updatedLogs: { [key: number]: any[] } = { ...prevLogs };

          data.exercises.forEach((ex) => {
            const setsCount = ex.target_sets || 3;
            const existingSets = updatedLogs[ex.exercise_id] || [];

            if (existingSets.length > 0) {
              if (existingSets.length < setsCount) {
                const diff = setsCount - existingSets.length;
                const lastWeight = existingSets[existingSets.length - 1]?.weight_kg || '0';
                const extraSets = Array.from({ length: diff }, (_, i) => ({
                  set_number: existingSets.length + i + 1,
                  reps_completed: ex.target_reps || '10',
                  weight_kg: lastWeight,
                  set_type: 'normal' as SetType,
                  completed: false,
                }));
                updatedLogs[ex.exercise_id] = [...existingSets, ...extraSets];
              } else if (existingSets.length > setsCount) {
                updatedLogs[ex.exercise_id] = existingSets.slice(0, setsCount);
              }
            } else {
              updatedLogs[ex.exercise_id] = Array.from({ length: setsCount }, (_, index) => ({
                set_number: index + 1,
                reps_completed: ex.target_reps || '10',
                weight_kg: '0',
                set_type: 'normal' as SetType,
                completed: false,
              }));
            }
          });

          return updatedLogs;
        });
      }
    } catch (error) {
      console.error('Erro ao carregar dados do treino:', error);
    } finally {
      setLoading(false);
    }
  }, [routineId]);

  useEffect(() => {
    loadRoutineData();
  }, [loadRoutineData]);

  const handleOpenExerciseDetail = (ex: RoutineExercise) => {
    const fullExercise = localDbService.getExerciseById(ex.exercise_id);
    if (fullExercise) {
      setInspectExercise(fullExercise);
    } else {
      setInspectExercise({
        id: ex.exercise_id,
        name: ex.exercise_details.name,
        category: ex.exercise_details.category,
      });
    }
  };

  const handleOpenStandalonePlateCalc = () => {
    setPlateCalcTarget(null);
    setPlateCalcWeight(weightUnit === 'lb' ? 135 : 60);
    setPlateCalcVisible(true);
  };

  const handleOpenExercisePlateCalc = (ex: RoutineExercise) => {
    const sets = sessionLogs[ex.exercise_id] || [];
    const nextUncompletedIdx = sets.findIndex((s) => !s.completed);
    const targetIdx = nextUncompletedIdx >= 0 ? nextUncompletedIdx : 0;

    const currentWeight =
      parseFloat(String(sets[targetIdx]?.weight_kg ?? '0').replace(',', '.')) || 0;
    const prevLogs = lastPerformances[ex.exercise_id] || [];
    const fallbackWeightKg =
      prevLogs[targetIdx]?.weight_kg ||
      prevLogs[0]?.weight_kg ||
      prOrDefault(ex.exercise_id);
    const fallbackDisplay = settingsService.toDisplayWeight(fallbackWeightKg, weightUnit);

    setPlateCalcTarget({
      exerciseId: ex.exercise_id,
      exerciseName: ex.exercise_details.name,
      setIndex: targetIdx,
    });
    setPlateCalcWeight(currentWeight > 0 ? currentWeight : fallbackDisplay);
    setPlateCalcVisible(true);
  };

  const prOrDefault = (exerciseId: number) => {
    const pr = exercisePRs[exerciseId] || 0;
    return pr > 0 ? pr : 40;
  };

  const handleApplyPlateWeight = (totalWeight: number) => {
    if (!plateCalcTarget) return;
    const { exerciseId, setIndex } = plateCalcTarget;
    const strWeight = String(totalWeight);

    setSessionLogs((prev) => {
      const current = prev[exerciseId] ? [...prev[exerciseId]] : [];
      const updated = current.map((set, idx) => {
        if (idx === setIndex) {
          return { ...set, weight_kg: strWeight };
        }
        if (idx > setIndex && !set.completed) {
          return { ...set, weight_kg: strWeight };
        }
        return set;
      });
      return { ...prev, [exerciseId]: updated };
    });
  };

  const handleApplyPreviousSet = (
    exerciseId: number,
    setIndex: number,
    prevLog: ExerciseLog
  ) => {
    const convertedWeight = settingsService.toDisplayWeight(
      prevLog.weight_kg,
      weightUnit
    );
    const weightStr = String(convertedWeight);
    const repsStr = String(prevLog.reps_completed);

    setSessionLogs((prev) => {
      const current = prev[exerciseId] ? [...prev[exerciseId]] : [];
      const updated = current.map((set, idx) => {
        if (idx === setIndex) {
          return {
            ...set,
            weight_kg: weightStr,
            reps_completed: repsStr,
            set_type: prevLog.set_type || set.set_type || 'normal',
          };
        }
        if (
          idx > setIndex &&
          !set.completed &&
          (String(set.weight_kg) === '0' || String(set.weight_kg).trim() === '')
        ) {
          return { ...set, weight_kg: weightStr };
        }
        return set;
      });
      return { ...prev, [exerciseId]: updated };
    });
  };

  const cycleSetType = (exerciseId: number, setIndex: number) => {
    setSessionLogs((prev) => {
      const current = prev[exerciseId] ? [...prev[exerciseId]] : [];
      if (!current[setIndex]) return prev;

      const currentType: SetType = current[setIndex].set_type || 'normal';
      const nextIdx =
        (SET_TYPE_CYCLE.indexOf(currentType) + 1) % SET_TYPE_CYCLE.length;
      current[setIndex] = { ...current[setIndex], set_type: SET_TYPE_CYCLE[nextIdx] };

      return { ...prev, [exerciseId]: current };
    });
  };

  const handleMoveExercise = (routineExerciseId: number, direction: 'up' | 'down') => {
    const success = localDbService.moveRoutineExercise(routineId, routineExerciseId, direction);
    if (success) {
      loadRoutineData();
    }
  };

  const handleRemoveExercise = (routineExerciseId: number, exerciseName: string) => {
    Alert.alert('Remover Exercício', `Deseja remover "${exerciseName}" deste treino?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          localDbService.deleteRoutineExercise(routineExerciseId);
          loadRoutineData();
        },
      },
    ]);
  };

  const openEditModal = (ex: RoutineExercise) => {
    setEditingExercise(ex);
    setEditSets(String(ex.target_sets));
    setEditReps(String(ex.target_reps));
    setEditRest(String(ex.rest_time_seconds));
  };

  const handleSaveExerciseEdit = () => {
    if (!editingExercise) return;

    try {
      const sets = parseInt(editSets, 10) || 3;
      const reps = editReps || '10';
      const rest = parseInt(editRest, 10) || settingsService.getSettings().defaultRestSeconds;

      localDbService.updateRoutineExerciseTarget(editingExercise.id, sets, reps, rest);
      setEditingExercise(null);
      loadRoutineData();
    } catch (error) {
      console.error('Erro ao atualizar metas:', error);
      Alert.alert('Erro', 'Não foi possível salvar as alterações.');
    }
  };

  const updateSetLog = (exerciseId: number, setIndex: number, field: string, value: string) => {
    setSessionLogs((prev) => {
      const current = prev[exerciseId] ? [...prev[exerciseId]] : [];
      current[setIndex] = { ...current[setIndex], [field]: value };
      return { ...prev, [exerciseId]: current };
    });
  };

  const propagateSetWeight = (exerciseId: number, setIndex: number) => {
    setSessionLogs((prev) => {
      const current = prev[exerciseId] ? [...prev[exerciseId]] : [];
      const sourceSet = current[setIndex];
      if (!sourceSet) return prev;

      const rawWeight = String(sourceSet.weight_kg ?? '').trim();
      if (!rawWeight) return prev;

      const updated = current.map((set, idx) => {
        if (idx > setIndex && !set.completed) {
          return { ...set, weight_kg: rawWeight };
        }
        return set;
      });

      return { ...prev, [exerciseId]: updated };
    });
  };

  const toggleSetCompleted = (
    exerciseId: number,
    setIndex: number,
    defaultRestSeconds: number
  ) => {
    setSessionLogs((prev) => {
      const current = prev[exerciseId] ? [...prev[exerciseId]] : [];
      const isNowCompleted = !current[setIndex].completed;
      const currentWeight = String(current[setIndex].weight_kg ?? '').trim();

      const updated = current.map((set, idx) => {
        if (idx === setIndex) {
          return { ...set, completed: isNowCompleted };
        }
        if (
          isNowCompleted &&
          idx > setIndex &&
          !set.completed &&
          (String(set.weight_kg) === '0' || String(set.weight_kg).trim() === '') &&
          currentWeight !== '' &&
          currentWeight !== '0'
        ) {
          return { ...set, weight_kg: currentWeight };
        }
        return set;
      });

      if (isNowCompleted) {
        const prefs = settingsService.getSettings();
        if (prefs.autoStartRestTimer) {
          const targetRest =
            defaultRestSeconds && defaultRestSeconds > 0
              ? defaultRestSeconds
              : prefs.defaultRestSeconds;
          startRestTimer(targetRest);
        }
      }

      return { ...prev, [exerciseId]: updated };
    });
  };

  const handleFinishWorkout = () => {
    if (!routine) return;

    const flattenedLogs: ExerciseLog[] = [];

    routine.exercises.forEach((ex) => {
      const logsForEx = sessionLogs[ex.exercise_id] || [];
      logsForEx.forEach((log) => {
        if (log.completed) {
          const enteredWeight = parseFloat(String(log.weight_kg).replace(',', '.')) || 0;
          const normalizedWeightKg = settingsService.fromDisplayWeight(
            enteredWeight,
            weightUnit
          );
          flattenedLogs.push({
            exercise_id: ex.exercise_id,
            exercise_name: ex.exercise_details.name,
            set_number: log.set_number,
            reps_completed: parseInt(log.reps_completed, 10) || 0,
            weight_kg: normalizedWeightKg,
            set_type: log.set_type || 'normal',
          });
        }
      });
    });

    if (flattenedLogs.length === 0) {
      Alert.alert(
        'Sessão Vazia',
        'Marque pelo menos uma série como concluída antes de finalizar.'
      );
      return;
    }

    try {
      const endTime = new Date().toISOString();
      localDbService.saveWorkoutSession(
        routine.id,
        routine.name,
        startTime,
        endTime,
        flattenedLogs
      );
      Alert.alert('Treino Concluído! 🎉', 'Sua sessão foi registrada no histórico.', [
        { text: 'OK', onPress: () => router.replace('/') },
      ]);
    } catch (error) {
      console.error('Erro ao salvar sessão:', error);
      Alert.alert('Erro', 'Não foi possível registrar o treino.');
    }
  };

  if (loading || !routine) {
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
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {routine.name}
          </Text>
          <View style={styles.timerBadge}>
            <Ionicons name="time-outline" size={13} color="#00ff00" />
            <Text style={styles.timerBadgeText}>{formatElapsed(elapsedSeconds)}</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.calcHeaderBtn}
            onPress={handleOpenStandalonePlateCalc}
          >
            <Ionicons name="calculator-outline" size={19} color="#38BDF8" />
          </TouchableOpacity>

          <TouchableOpacity onPress={handleFinishWorkout} style={styles.finishHeaderBtn}>
            <Text style={styles.finishHeaderBtnText}>Concluir</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          restTimeLeft !== null && { paddingBottom: 110 },
        ]}
      >
        {/* Legenda discreta dos Tipos de Série */}
        <View style={styles.setTypeLegendBar}>
          <Text style={styles.setTypeLegendHint}>Toque no nº da série:</Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>1</Text> Normal
          </Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#F59E0B', fontWeight: 'bold' }}>W</Text> Aquec.
          </Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#A855F7', fontWeight: 'bold' }}>D</Text> Drop
          </Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#EF4444', fontWeight: 'bold' }}>F</Text> Falha
          </Text>
        </View>

        {routine.exercises.map((ex, exIndex) => {
          const isFirst = exIndex === 0;
          const isLast = exIndex === routine.exercises.length - 1;
          const logs = sessionLogs[ex.exercise_id] || [];
          const storedPrKg = exercisePRs[ex.exercise_id] || 0;

          // Verifica se alguma série válida (não-aquecimento) superou o PR anterior
          const bestSessionKg = logs.reduce((maxKg, s) => {
            if (!s.completed || s.set_type === 'warmup') return maxKg;
            const entered = parseFloat(String(s.weight_kg).replace(',', '.')) || 0;
            const asKg = settingsService.fromDisplayWeight(entered, weightUnit);
            return asKg > maxKg ? asKg : maxKg;
          }, 0);

          const isNewSessionPR = bestSessionKg > storedPrKg && bestSessionKg > 0;
          const effectivePrKg = isNewSessionPR ? bestSessionKg : storedPrKg;
          const prDisplay = settingsService.toDisplayWeight(effectivePrKg, weightUnit);
          const prevSessionLogs = lastPerformances[ex.exercise_id] || [];

          return (
            <View key={ex.id} style={styles.exerciseCard}>
              {/* Topo do Card */}
              <View style={styles.exerciseHeader}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.mediaThumbBtn}
                  onPress={() => handleOpenExerciseDetail(ex)}
                >
                  <ExerciseMediaPreview
                    exerciseId={ex.exercise_id}
                    exerciseName={ex.exercise_details.name}
                    category={ex.exercise_details.category || 'Peito'}
                    variant="thumbnail"
                  />
                </TouchableOpacity>

                <View style={styles.exerciseTitleBlock}>
                  <Text style={styles.exerciseName}>{ex.exercise_details.name}</Text>

                  {/* Categoria + Badge de PR + Botão da Calculadora de Anilhas */}
                  <View style={styles.metaRow}>
                    <Text style={styles.exerciseCategory}>
                      {ex.exercise_details.category} • {ex.rest_time_seconds}s
                    </Text>

                    <View
                      style={[
                        styles.prBadge,
                        isNewSessionPR && styles.prBadgeNew,
                      ]}
                    >
                      <Ionicons
                        name="trophy"
                        size={11}
                        color={isNewSessionPR ? '#00ff00' : '#FFD700'}
                      />
                      <Text
                        style={[
                          styles.prBadgeText,
                          isNewSessionPR && { color: '#00ff00' },
                        ]}
                      >
                        {isNewSessionPR
                          ? `NOVO PR: ${prDisplay} ${weightUnit}`
                          : `PR: ${prDisplay > 0 ? `${prDisplay} ${weightUnit}` : '—'}`}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.cardCalcBadge}
                      onPress={() => handleOpenExercisePlateCalc(ex)}
                    >
                      <Ionicons name="calculator-outline" size={12} color="#38BDF8" />
                      <Text style={styles.cardCalcText}>Anilhas</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Ações do Exercício */}
                <View style={styles.actionControlsGrid}>
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      disabled={isFirst}
                      onPress={() => handleMoveExercise(ex.id, 'up')}
                      style={[styles.actionBtn, isFirst && styles.actionBtnDisabled]}
                    >
                      <Ionicons
                        name="chevron-up"
                        size={14}
                        color={isFirst ? '#334155' : '#00ff00'}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={isLast}
                      onPress={() => handleMoveExercise(ex.id, 'down')}
                      style={[styles.actionBtn, isLast && styles.actionBtnDisabled]}
                    >
                      <Ionicons
                        name="chevron-down"
                        size={14}
                        color={isLast ? '#334155' : '#00ff00'}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => openEditModal(ex)}
                    >
                      <Ionicons name="create-outline" size={14} color="#00ff00" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() =>
                        handleRemoveExercise(ex.id, ex.exercise_details.name)
                      }
                    >
                      <Ionicons name="close-circle-outline" size={14} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              {/* Tabela de Séries */}
              <View style={styles.setsTableHeader}>
                <Text style={[styles.colLabel, { width: 34 }]}>SÉRIE</Text>
                <Text style={[styles.colLabel, { width: 76 }]}>ANTERIOR</Text>
                <Text style={[styles.colLabel, { flex: 1 }]}>
                  {weightUnit.toUpperCase()}
                </Text>
                <Text style={[styles.colLabel, { flex: 1 }]}>REPS</Text>
                <Text style={[styles.colLabel, { width: 36, textAlign: 'center' }]}>OK</Text>
              </View>

              {logs.map((set, setIndex) => {
                const prevSetLog =
                  prevSessionLogs[setIndex] ??
                  (prevSessionLogs.length > 0
                    ? prevSessionLogs[prevSessionLogs.length - 1]
                    : undefined);

                const prevDisplayWeight = prevSetLog
                  ? settingsService.toDisplayWeight(prevSetLog.weight_kg, weightUnit)
                  : 0;

                const setType: SetType = set.set_type || 'normal';
                const typeStyle = SET_TYPE_STYLE[setType];
                const setIndicatorLabel =
                  setType === 'normal' ? String(set.set_number) : typeStyle.short;

                return (
                  <View
                    key={setIndex}
                    style={[styles.setRow, set.completed && styles.setRowCompleted]}
                  >
                    <TouchableOpacity
                      style={[
                        styles.setTypeBtn,
                        setType !== 'normal' && {
                          backgroundColor: typeStyle.bg,
                          borderColor: typeStyle.border,
                        },
                      ]}
                      activeOpacity={0.7}
                      onPress={() => cycleSetType(ex.exercise_id, setIndex)}
                    >
                      <Text
                        style={[
                          styles.setNumberText,
                          { color: typeStyle.color },
                        ]}
                      >
                        {setIndicatorLabel}
                      </Text>
                    </TouchableOpacity>

                    {prevSetLog ? (
                      <TouchableOpacity
                        style={styles.prevBadgeBtn}
                        activeOpacity={0.7}
                        onPress={() =>
                          handleApplyPreviousSet(ex.exercise_id, setIndex, prevSetLog)
                        }
                      >
                        <Text style={styles.prevBadgeText} numberOfLines={1}>
                          {prevDisplayWeight}×{prevSetLog.reps_completed}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.prevEmptyBox}>
                        <Text style={styles.prevEmptyText}>—</Text>
                      </View>
                    )}

                    <TextInput
                      style={styles.setInput}
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                      selectTextOnFocus
                      value={String(set.weight_kg)}
                      onChangeText={(val) =>
                        updateSetLog(ex.exercise_id, setIndex, 'weight_kg', val)
                      }
                      onEndEditing={() => propagateSetWeight(ex.exercise_id, setIndex)}
                    />

                    <TextInput
                      style={styles.setInput}
                      keyboardType="numeric"
                      returnKeyType="done"
                      selectTextOnFocus
                      value={String(set.reps_completed)}
                      onChangeText={(val) =>
                        updateSetLog(ex.exercise_id, setIndex, 'reps_completed', val)
                      }
                    />

                    <TouchableOpacity
                      style={[styles.checkBtn, set.completed && styles.checkBtnActive]}
                      onPress={() =>
                        toggleSetCompleted(
                          ex.exercise_id,
                          setIndex,
                          ex.rest_time_seconds
                        )
                      }
                    >
                      <Ionicons
                        name="checkmark"
                        size={16}
                        color={set.completed ? '#000000' : '#64748B'}
                      />
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          );
        })}
      </ScrollView>

      {/* CARD FLUTUANTE DO TIMER DE DESCANSO */}
      {restTimeLeft !== null && (
        <View style={styles.restTimerBar}>
          <View style={styles.restTimerInfo}>
            <Ionicons name="hourglass-outline" size={22} color="#00ff00" />
            <View>
              <Text style={styles.restTimerTitle}>DESCANSO EM ANDAMENTO</Text>
              <Text style={styles.restTimerValue}>
                {Math.floor(restTimeLeft / 60).toString().padStart(2, '0')}:
                {(restTimeLeft % 60).toString().padStart(2, '0')}
              </Text>
            </View>
          </View>

          <View style={styles.restTimerActions}>
            <TouchableOpacity
              style={styles.restTimerAddBtn}
              onPress={() => addRestTime(10)}
            >
              <Text style={styles.restTimerAddBtnText}>+10s</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.restTimerSkipBtn} onPress={cancelRestTimer}>
              <Text style={styles.restTimerSkipBtnText}>Pular</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* MODAL DE EXECUÇÃO E DETALHES DO EXERCÍCIO */}
      <ExerciseDetailModal
        exercise={inspectExercise}
        onClose={() => setInspectExercise(null)}
      />

      {/* MODAL DA CALCULADORA DE ANILHAS */}
      <PlateCalculatorModal
        visible={plateCalcVisible}
        onClose={() => setPlateCalcVisible(false)}
        initialTargetWeight={plateCalcWeight}
        exerciseName={plateCalcTarget?.exerciseName}
        onApplyWeight={plateCalcTarget ? handleApplyPlateWeight : undefined}
      />

      {/* MODAL DE EDIÇÃO DE METAS */}
      <Modal visible={editingExercise !== null} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Editar Exercício</Text>
            <Text style={styles.modalSubTitle}>
              {editingExercise?.exercise_details?.name}
            </Text>

            <View style={styles.modalField}>
              <Text style={styles.fieldLabel}>SÉRIES</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={editSets}
                onChangeText={setEditSets}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.fieldLabel}>REPETIÇÕES</Text>
              <TextInput
                style={styles.modalInput}
                value={editReps}
                onChangeText={setEditReps}
              />
            </View>

            <View style={styles.modalField}>
              <Text style={styles.fieldLabel}>DESCANSO (SEGUNDOS)</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={editRest}
                onChangeText={setEditRest}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditingExercise(null)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveExerciseEdit}
              >
                <Text style={styles.modalSaveText}>Salvar</Text>
              </TouchableOpacity>
            </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  headerCenter: { flex: 1, alignItems: 'center', marginHorizontal: 8 },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center' },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 2,
  },
  timerBadgeText: { color: '#00ff00', fontSize: 12, fontWeight: 'bold' },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calcHeaderBtn: {
    backgroundColor: '#1E293B',
    padding: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  finishHeaderBtn: {
    backgroundColor: '#00ff00',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  finishHeaderBtnText: { color: '#000000', fontWeight: 'bold', fontSize: 13 },

  content: { padding: 16, paddingBottom: 40 },

  setTypeLegendBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#121824',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
  },
  setTypeLegendHint: {
    color: '#64748B',
    fontSize: 11,
  },
  setTypeLegendItem: {
    color: '#94A3B8',
    fontSize: 11,
  },

  exerciseCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  mediaThumbBtn: {
    marginRight: 10,
  },
  exerciseTitleBlock: {
    flex: 1,
    paddingRight: 6,
  },
  exerciseName: { fontSize: 15, fontWeight: 'bold', color: '#FFFFFF' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 5,
  },
  exerciseCategory: { fontSize: 11, color: '#64748B' },

  prBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#1E293B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  prBadgeNew: {
    borderColor: '#00ff00',
    backgroundColor: '#0A290A',
  },
  prBadgeText: { color: '#FFD700', fontSize: 10, fontWeight: 'bold' },

  cardCalcBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#0F172A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardCalcText: {
    color: '#38BDF8',
    fontSize: 10,
    fontWeight: 'bold',
  },

  actionControlsGrid: {
    gap: 4,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 4,
  },
  actionBtn: {
    backgroundColor: '#1E293B',
    padding: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnDisabled: { opacity: 0.3 },

  setsTableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    paddingHorizontal: 6,
  },
  colLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold', textAlign: 'center' },

  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    backgroundColor: '#0B0E14',
    padding: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  setRowCompleted: { borderColor: '#00ff00', backgroundColor: '#0A290A' },
  setTypeBtn: {
    width: 34,
    height: 34,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  setNumberText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 13,
  },
  prevBadgeBtn: {
    width: 76,
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevBadgeText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  prevEmptyBox: {
    width: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prevEmptyText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: 'bold',
  },
  setInput: {
    flex: 1,
    backgroundColor: '#1E293B',
    color: '#FFFFFF',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 4,
    textAlign: 'center',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  checkBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  checkBtnActive: { backgroundColor: '#00ff00', borderColor: '#00ff00' },

  restTimerBar: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#00ff00',
    elevation: 8,
  },
  restTimerInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  restTimerTitle: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  restTimerValue: { color: '#00ff00', fontSize: 18, fontWeight: 'bold' },
  restTimerActions: { flexDirection: 'row', gap: 8 },
  restTimerAddBtn: {
    backgroundColor: '#1E293B',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  restTimerAddBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  restTimerSkipBtn: {
    backgroundColor: '#334155',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  restTimerSkipBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#121824',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  modalSubTitle: {
    color: '#00ff00',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 16,
  },
  modalField: { marginBottom: 12 },
  fieldLabel: { color: '#64748B', fontSize: 11, fontWeight: 'bold', marginBottom: 4 },
  modalInput: {
    backgroundColor: '#0B0E14',
    color: '#FFFFFF',
    padding: 10,
    borderRadius: 8,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 12,
  },
  modalCancelBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8 },
  modalCancelText: { color: '#94A3B8', fontWeight: 'bold' },
  modalSaveBtn: {
    backgroundColor: '#00ff00',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  modalSaveText: { color: '#000000', fontWeight: 'bold' },
});