import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import {
  localDbService,
  Routine,
  RoutineExercise,
  ExerciseLog,
  Exercise,
  SetType,
} from '../../src/services/localDbService';
import { settingsService, WeightUnit } from '../../src/services/settingsService';
import { useWorkoutTimers } from '../../src/hooks/useWorkoutTimers';
import {
  WorkoutExerciseCard,
  DraftSetItem,
} from '../../src/components/workout/WorkoutExerciseCard';
import { EditRoutineExerciseModal } from '../../src/components/workout/EditRoutineExerciseModal';
import { ExerciseDetailModal } from '../../src/components/ExerciseDetailModal';
import { PlateCalculatorModal } from '../../src/components/PlateCalculatorModal';
import { getTranslations, AppLanguage } from '../../src/i18n/translations';

const SET_TYPE_CYCLE: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];

interface WorkoutDraftPayload {
  unit: WeightUnit;
  sessionLogs: { [exerciseId: number]: DraftSetItem[] };
  restEndAtMs?: number | null;
}

interface RestTimerBarProps {
  restTimeLeft: number;
  language: AppLanguage;
  onAddTime: (seconds: number) => void;
  onCancel: () => void;
}

function RestTimerBar({ restTimeLeft, language, onAddTime, onCancel }: RestTimerBarProps) {
  const t = getTranslations(language);
  const minutes = Math.floor(restTimeLeft / 60);
  const seconds = restTimeLeft % 60;
  const formattedTime = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <View
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#121824',
        borderWidth: 1,
        borderColor: '#334155',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <Text style={{ color: '#94A3B8', fontSize: 12, fontWeight: 'bold' }}>
        {t.workout.restLabel}
      </Text>
      <Text style={{ color: '#00ff00', fontSize: 20, fontWeight: 'bold' }}>
        {formattedTime}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t.workout.addRestA11y}
          onPress={() => onAddTime(15)}
          style={{
            backgroundColor: '#1E293B',
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: 8,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>+15s</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t.workout.closeRestA11y}
          onPress={onCancel}
          style={{
            backgroundColor: '#1E293B',
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: 8,
          }}
        >
          <Text style={{ color: '#EF4444', fontWeight: 'bold' }}>{t.workout.closeRest}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function WorkoutSessionScreen() {
  useKeepAwake();

  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const routineId = parseInt(Array.isArray(id) ? id[0] : id || '0', 10);

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(
    () => settingsService.getSettings().weightUnit
  );
  const [language, setLanguage] = useState<AppLanguage>(
    () => settingsService.getSettings().language
  );
  const activeUnitRef = useRef<WeightUnit>(weightUnit);
  const t = getTranslations(language);

  // Controle de ciclo de vida do rascunho
  const hasHydratedDraftRef = useRef(false);
  const isFinalizedOrDiscardedRef = useRef(false);
  const latestDraftSnapshotRef = useRef<{
    routineId: number;
    routineName: string;
    startedAtMs: number;
    draftJson: string;
  } | null>(null);

  // Recordes pessoais e última sessão
  const [exercisePRs, setExercisePRs] = useState<{ [key: number]: number }>({});
  const [lastPerformances, setLastPerformances] = useState<{
    [key: number]: ExerciseLog[];
  }>({});

  // Modais
  const [inspectExercise, setInspectExercise] = useState<Exercise | null>(null);
  const [editingExercise, setEditingExercise] = useState<RoutineExercise | null>(null);
  const [plateCalcVisible, setPlateCalcVisible] = useState(false);
  const [plateCalcWeight, setPlateCalcWeight] = useState<number>(60);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{
    exerciseId: number;
    exerciseName: string;
    setIndex: number;
  } | null>(null);

  const [sessionLogs, setSessionLogs] = useState<{ [key: number]: DraftSetItem[] }>({});

  const flushDraftNow = useCallback(() => {
    if (isFinalizedOrDiscardedRef.current) return;
    if (!hasHydratedDraftRef.current) return;
    if (!latestDraftSnapshotRef.current) return;
    localDbService.saveActiveWorkoutDraft(latestDraftSnapshotRef.current);
  }, []);

  const {
    elapsedSeconds,
    restTimeLeft,
    startedAtMsRef,
    restEndAtMsRef,
    startRestTimer,
    addRestTime,
    cancelRestTimer,
    restoreTimersFromDraft,
    clearRestReference,
    formatElapsed,
  } = useWorkoutTimers({ onAppBackground: flushDraftNow });

  // Sincroniza unidade de carga e idioma caso o usuário altere nas Configurações durante o treino
  useFocusEffect(
    useCallback(() => {
      const latestPrefs = settingsService.getSettings();
      const latestUnit = latestPrefs.weightUnit;
      const previousUnit = activeUnitRef.current;

      setLanguage(latestPrefs.language);

      if (latestUnit !== previousUnit) {
        setSessionLogs((prevLogs) => {
          const converted: { [key: number]: DraftSetItem[] } = {};
          for (const [exId, sets] of Object.entries(prevLogs)) {
            converted[Number(exId)] = sets.map((s) => {
              const numericVal = parseFloat(String(s.weight_kg ?? '0').replace(',', '.'));
              if (!Number.isFinite(numericVal) || numericVal <= 0) {
                return s;
              }
              const inKg = settingsService.fromDisplayWeight(numericVal, previousUnit);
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

  // Persiste o rascunho automaticamente (debounced + snapshot atualizado)
  useEffect(() => {
    if (!routine || !hasHydratedDraftRef.current || isFinalizedOrDiscardedRef.current) {
      return;
    }

    const effectiveStartedAtMs = startedAtMsRef.current ?? Date.now();
    if (startedAtMsRef.current === null) {
      startedAtMsRef.current = effectiveStartedAtMs;
    }

    const payload: WorkoutDraftPayload = {
      unit: weightUnit,
      sessionLogs,
      restEndAtMs: restEndAtMsRef.current,
    };

    const snapshot = {
      routineId: routine.id,
      routineName: routine.name,
      startedAtMs: effectiveStartedAtMs,
      draftJson: JSON.stringify(payload),
    };

    latestDraftSnapshotRef.current = snapshot;

    const timeout = setTimeout(() => {
      if (!isFinalizedOrDiscardedRef.current) {
        localDbService.saveActiveWorkoutDraft(snapshot);
      }
    }, 400);

    return () => clearTimeout(timeout);
  }, [routine, sessionLogs, weightUnit, restTimeLeft, restEndAtMsRef, startedAtMsRef]);

  // Carrega dados da rotina, restaura rascunho ativo e busca PRs + última sessão
  const loadRoutineData = useCallback(() => {
    if (!routineId) return;
    try {
      const prefs = settingsService.getSettings();
      const strings = getTranslations(prefs.language);
      activeUnitRef.current = prefs.weightUnit;
      setWeightUnit(prefs.weightUnit);
      setLanguage(prefs.language);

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

        let restoredLogs: { [key: number]: DraftSetItem[] } | null = null;
        if (!hasHydratedDraftRef.current) {
          const existingDraft = localDbService.getActiveWorkoutDraft();

          if (existingDraft && existingDraft.routineId === routineId) {
            try {
              const parsed = JSON.parse(existingDraft.draftJson) as WorkoutDraftPayload;
              if (parsed && typeof parsed.sessionLogs === 'object') {
                restoreTimersFromDraft(existingDraft.startedAtMs, parsed.restEndAtMs);

                const draftUnit: WeightUnit = parsed.unit === 'lb' ? 'lb' : 'kg';
                const convertedRestored: { [key: number]: DraftSetItem[] } = {};

                for (const [exIdStr, sets] of Object.entries(parsed.sessionLogs)) {
                  if (!Array.isArray(sets)) continue;
                  convertedRestored[Number(exIdStr)] = sets.map((s, idx) => {
                    let weightStr = String(s.weight_kg ?? '0');
                    if (draftUnit !== prefs.weightUnit) {
                      const num = parseFloat(weightStr.replace(',', '.'));
                      if (Number.isFinite(num) && num > 0) {
                        const inKg = settingsService.fromDisplayWeight(num, draftUnit);
                        weightStr = String(
                          settingsService.toDisplayWeight(inKg, prefs.weightUnit)
                        );
                      }
                    }

                    return {
                      set_number: Number(s.set_number) || idx + 1,
                      reps_completed: String(s.reps_completed ?? '10'),
                      weight_kg: weightStr,
                      set_type:
                        s.set_type === 'warmup' ||
                        s.set_type === 'dropset' ||
                        s.set_type === 'failure'
                          ? s.set_type
                          : 'normal',
                      completed: Boolean(s.completed),
                    };
                  });
                }

                restoredLogs = convertedRestored;
              }
            } catch (parseErr) {
              console.warn('Rascunho inválido ignorado:', parseErr);
              localDbService.clearActiveWorkoutDraft();
            }
          } else if (existingDraft && existingDraft.routineId !== routineId) {
            Alert.alert(
              strings.workout.inProgressTitle,
              strings.workout.inProgressMsg(existingDraft.routineName, data.name),
              [
                {
                  text: strings.workout.resumePrevious,
                  onPress: () => {
                    isFinalizedOrDiscardedRef.current = true;
                    router.replace(`/workout/${existingDraft.routineId}`);
                  },
                },
                {
                  text: strings.workout.startThisWorkout,
                  style: 'destructive',
                  onPress: () => {
                    localDbService.clearActiveWorkoutDraft();
                    hasHydratedDraftRef.current = true;
                  },
                },
              ]
            );
          }
        }

        setSessionLogs((prevLogs) => {
          const baseLogs = restoredLogs ?? prevLogs;
          const updatedLogs: { [key: number]: DraftSetItem[] } = { ...baseLogs };

          data.exercises.forEach((ex) => {
            const setsCount = ex.target_sets || 3;
            const existingSets = updatedLogs[ex.exercise_id] || [];

            if (existingSets.length > 0) {
              if (existingSets.length < setsCount) {
                const diff = setsCount - existingSets.length;
                const lastWeight = existingSets[existingSets.length - 1]?.weight_kg || '0';
                const extraSets: DraftSetItem[] = Array.from({ length: diff }, (_, i) => ({
                  set_number: existingSets.length + i + 1,
                  reps_completed: ex.target_reps || '10',
                  weight_kg: lastWeight,
                  set_type: 'normal',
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
                set_type: 'normal',
                completed: false,
              }));
            }
          });

          return updatedLogs;
        });

        hasHydratedDraftRef.current = true;
      }
    } catch (error) {
      console.error('Erro ao carregar dados do treino:', error);
    } finally {
      setLoading(false);
    }
  }, [routineId, router, restoreTimersFromDraft]);

  useEffect(() => {
    loadRoutineData();
  }, [loadRoutineData]);

  // Confirmação ao sair da tela de treino (Salvar Rascunho vs. Descartar)
  const handleRequestExit = useCallback(() => {
    if (isFinalizedOrDiscardedRef.current) {
      clearRestReference();
      router.back();
      return;
    }

    const hasAnyCompletedSet = Object.values(sessionLogs).some((sets) =>
      sets.some((s) => s.completed)
    );
    const hasAnyEnteredWeight = Object.values(sessionLogs).some((sets) =>
      sets.some((s) => {
        const w = parseFloat(String(s.weight_kg ?? '0').replace(',', '.'));
        return Number.isFinite(w) && w > 0;
      })
    );

    if (!hasAnyCompletedSet && !hasAnyEnteredWeight) {
      isFinalizedOrDiscardedRef.current = true;
      clearRestReference();
      localDbService.clearActiveWorkoutDraft();
      router.back();
      return;
    }

    Alert.alert(t.workout.exitTitle, t.workout.exitMsg, [
      { text: t.workout.continueTraining, style: 'cancel' },
      {
        text: t.workout.saveAndExit,
        onPress: () => {
          flushDraftNow();
          router.back();
        },
      },
      {
        text: t.workout.discardWorkout,
        style: 'destructive',
        onPress: () => {
          isFinalizedOrDiscardedRef.current = true;
          clearRestReference();
          localDbService.clearActiveWorkoutDraft();
          router.back();
        },
      },
    ]);
  }, [sessionLogs, flushDraftNow, clearRestReference, router, t.workout]);

  useEffect(() => {
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleRequestExit();
      return true;
    });
    return () => backSub.remove();
  }, [handleRequestExit]);

  const handleOpenExerciseDetail = (ex: RoutineExercise) => {
    const fullExercise = localDbService.getExerciseById(ex.exercise_id);
    setInspectExercise(
      fullExercise ?? {
        id: ex.exercise_id,
        name: ex.exercise_details.name,
        category: ex.exercise_details.category,
      }
    );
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
    const pr = exercisePRs[ex.exercise_id] || 0;
    const fallbackWeightKg =
      prevLogs[targetIdx]?.weight_kg || prevLogs[0]?.weight_kg || (pr > 0 ? pr : 40);
    const fallbackDisplay = settingsService.toDisplayWeight(fallbackWeightKg, weightUnit);

    setPlateCalcTarget({
      exerciseId: ex.exercise_id,
      exerciseName: ex.exercise_details.name,
      setIndex: targetIdx,
    });
    setPlateCalcWeight(currentWeight > 0 ? currentWeight : fallbackDisplay);
    setPlateCalcVisible(true);
  };

  const handleApplyPlateWeight = (totalWeight: number) => {
    if (!plateCalcTarget) return;
    const { exerciseId, setIndex } = plateCalcTarget;
    const strWeight = String(totalWeight);

    setSessionLogs((prev) => {
      const current = prev[exerciseId] ? [...prev[exerciseId]] : [];
      const updated = current.map((set, idx) =>
        idx === setIndex || (idx > setIndex && !set.completed)
          ? { ...set, weight_kg: strWeight }
          : set
      );
      return { ...prev, [exerciseId]: updated };
    });
  };

  const handleApplyPreviousSet = (
    exerciseId: number,
    setIndex: number,
    prevLog: ExerciseLog
  ) => {
    const weightStr = String(settingsService.toDisplayWeight(prevLog.weight_kg, weightUnit));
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
      const nextIdx = (SET_TYPE_CYCLE.indexOf(currentType) + 1) % SET_TYPE_CYCLE.length;
      current[setIndex] = { ...current[setIndex], set_type: SET_TYPE_CYCLE[nextIdx] };

      return { ...prev, [exerciseId]: current };
    });
  };

  const handleMoveExercise = (routineExerciseId: number, direction: 'up' | 'down') => {
    if (localDbService.moveRoutineExercise(routineId, routineExerciseId, direction)) {
      loadRoutineData();
    }
  };

  const handleRemoveExercise = (routineExerciseId: number, exerciseName: string) => {
    Alert.alert(t.workout.removeExerciseTitle, t.workout.removeExerciseMsg(exerciseName), [
      { text: t.workout.cancel, style: 'cancel' },
      {
        text: t.workout.remove,
        style: 'destructive',
        onPress: () => {
          localDbService.deleteRoutineExercise(routineExerciseId);
          loadRoutineData();
        },
      },
    ]);
  };

  const handleSaveExerciseEdit = (
    routineExerciseId: number,
    sets: number,
    reps: string,
    restSeconds: number
  ) => {
    try {
      localDbService.updateRoutineExerciseTarget(routineExerciseId, sets, reps, restSeconds);
      setEditingExercise(null);
      loadRoutineData();
    } catch (error) {
      console.error('Erro ao atualizar metas:', error);
      Alert.alert(t.workout.saveErrorTitle, t.workout.updateTargetsError);
    }
  };

  const updateSetLog = (
    exerciseId: number,
    setIndex: number,
    field: 'weight_kg' | 'reps_completed',
    value: string
  ) => {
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

      const updated = current.map((set, idx) =>
        idx > setIndex && !set.completed ? { ...set, weight_kg: rawWeight } : set
      );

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
      Alert.alert(t.workout.emptySessionTitle, t.workout.emptySessionMsg);
      return;
    }

    try {
      const effectiveStartedAtMs = startedAtMsRef.current ?? Date.now();
      const startTimeIso = new Date(effectiveStartedAtMs).toISOString();
      const endTimeIso = new Date().toISOString();

      isFinalizedOrDiscardedRef.current = true;
      clearRestReference();

      localDbService.saveWorkoutSession(
        routine.id,
        routine.name,
        startTimeIso,
        endTimeIso,
        flattenedLogs
      );

      Alert.alert(t.workout.workoutDoneTitle, t.workout.workoutDoneMsg, [
        { text: 'OK', onPress: () => router.replace('/') },
      ]);
    } catch (error) {
      isFinalizedOrDiscardedRef.current = false;
      console.error('Erro ao salvar sessão:', error);
      Alert.alert(t.workout.saveErrorTitle, t.workout.saveErrorMsg);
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
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t.workout.exitWorkoutA11y}
          onPress={handleRequestExit}
        >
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
            accessibilityRole="button"
            accessibilityLabel={t.workout.plateCalcA11y}
            onPress={handleOpenStandalonePlateCalc}
          >
            <Ionicons name="calculator-outline" size={19} color="#38BDF8" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleFinishWorkout}
            style={styles.finishHeaderBtn}
            accessibilityRole="button"
            accessibilityLabel={t.workout.finishWorkoutA11y}
          >
            <Text style={styles.finishHeaderBtnText}>{t.workout.finishWorkout}</Text>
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
        <View style={styles.setTypeLegendBar}>
          <Text style={styles.setTypeLegendHint}>{t.workout.tapSetHint}</Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>1</Text> {t.workout.normal}
          </Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#F59E0B', fontWeight: 'bold' }}>W</Text> {t.workout.warmup}
          </Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#A855F7', fontWeight: 'bold' }}>D</Text> {t.workout.dropset}
          </Text>
          <Text style={styles.setTypeLegendItem}>
            <Text style={{ color: '#EF4444', fontWeight: 'bold' }}>F</Text> {t.workout.failure}
          </Text>
        </View>

        {routine.exercises.map((ex, exIndex) => (
          <WorkoutExerciseCard
            key={ex.id}
            exercise={ex}
            isFirst={exIndex === 0}
            isLast={exIndex === routine.exercises.length - 1}
            logs={sessionLogs[ex.exercise_id] || []}
            storedPrKg={exercisePRs[ex.exercise_id] || 0}
            prevSessionLogs={lastPerformances[ex.exercise_id] || []}
            weightUnit={weightUnit}
            language={language}
            onInspectExercise={handleOpenExerciseDetail}
            onOpenPlateCalc={handleOpenExercisePlateCalc}
            onMoveExercise={handleMoveExercise}
            onRemoveExercise={handleRemoveExercise}
            onOpenEditModal={setEditingExercise}
            onCycleSetType={cycleSetType}
            onApplyPreviousSet={handleApplyPreviousSet}
            onUpdateSetLog={updateSetLog}
            onPropagateSetWeight={propagateSetWeight}
            onToggleSetCompleted={toggleSetCompleted}
          />
        ))}
      </ScrollView>

      {restTimeLeft !== null && (
        <RestTimerBar
          restTimeLeft={restTimeLeft}
          language={language}
          onAddTime={addRestTime}
          onCancel={cancelRestTimer}
        />
      )}

      <ExerciseDetailModal
        exercise={inspectExercise}
        onClose={() => setInspectExercise(null)}
      />

      <PlateCalculatorModal
        visible={plateCalcVisible}
        onClose={() => setPlateCalcVisible(false)}
        initialTargetWeight={plateCalcWeight}
        exerciseName={plateCalcTarget?.exerciseName}
        onApplyWeight={plateCalcTarget ? handleApplyPlateWeight : undefined}
      />

      <EditRoutineExerciseModal
        exercise={editingExercise}
        onClose={() => setEditingExercise(null)}
        onSave={handleSaveExerciseEdit}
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
});
