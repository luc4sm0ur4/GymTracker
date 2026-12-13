import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  RoutineExercise,
  ExerciseLog,
  SetType,
} from '../../services/localDbService';
import { settingsService, WeightUnit } from '../../services/settingsService';
import { ExerciseMediaPreview } from '../ExerciseMediaPreview';
import {
  evaluatePersonalRecord,
  parseNumericInput,
} from '../../utils/workoutMetrics';

export interface DraftSetItem {
  set_number: number;
  reps_completed: string;
  weight_kg: string;
  set_type: SetType;
  completed: boolean;
}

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

interface WorkoutExerciseCardProps {
  exercise: RoutineExercise;
  isFirst: boolean;
  isLast: boolean;
  logs: DraftSetItem[];
  storedPrKg: number;
  prevSessionLogs: ExerciseLog[];
  weightUnit: WeightUnit;
  onInspectExercise: (ex: RoutineExercise) => void;
  onOpenPlateCalc: (ex: RoutineExercise) => void;
  onMoveExercise: (routineExerciseId: number, direction: 'up' | 'down') => void;
  onRemoveExercise: (routineExerciseId: number, exerciseName: string) => void;
  onOpenEditModal: (ex: RoutineExercise) => void;
  onCycleSetType: (exerciseId: number, setIndex: number) => void;
  onApplyPreviousSet: (
    exerciseId: number,
    setIndex: number,
    prevLog: ExerciseLog
  ) => void;
  onUpdateSetLog: (
    exerciseId: number,
    setIndex: number,
    field: 'weight_kg' | 'reps_completed',
    value: string
  ) => void;
  onPropagateSetWeight: (exerciseId: number, setIndex: number) => void;
  onToggleSetCompleted: (
    exerciseId: number,
    setIndex: number,
    defaultRestSeconds: number
  ) => void;
}

export function WorkoutExerciseCard({
  exercise,
  isFirst,
  isLast,
  logs,
  storedPrKg,
  prevSessionLogs,
  weightUnit,
  onInspectExercise,
  onOpenPlateCalc,
  onMoveExercise,
  onRemoveExercise,
  onOpenEditModal,
  onCycleSetType,
  onApplyPreviousSet,
  onUpdateSetLog,
  onPropagateSetWeight,
  onToggleSetCompleted,
}: WorkoutExerciseCardProps) {
  const normalizedSetsForPr = logs.map((s) => ({
    weight_kg: settingsService.fromDisplayWeight(
      parseNumericInput(s.weight_kg),
      weightUnit
    ),
    reps_completed: s.reps_completed,
    set_type: s.set_type,
    completed: s.completed,
  }));

  const { effectivePrKg, isNewPR: isNewSessionPR } = evaluatePersonalRecord(
    normalizedSetsForPr,
    storedPrKg
  );
  const prDisplay = settingsService.toDisplayWeight(effectivePrKg, weightUnit);

  return (
    <View style={styles.exerciseCard}>
      {/* Topo do Card */}
      <View style={styles.exerciseHeader}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.mediaThumbBtn}
          onPress={() => onInspectExercise(exercise)}
        >
          <ExerciseMediaPreview
            exerciseId={exercise.exercise_id}
            exerciseName={exercise.exercise_details.name}
            category={exercise.exercise_details.category || 'Peito'}
            variant="thumbnail"
          />
        </TouchableOpacity>

        <View style={styles.exerciseTitleBlock}>
          <Text style={styles.exerciseName}>{exercise.exercise_details.name}</Text>

          <View style={styles.metaRow}>
            <Text style={styles.exerciseCategory}>
              {exercise.exercise_details.category} • {exercise.rest_time_seconds}s
            </Text>

            <View
              style={[styles.prBadge, isNewSessionPR && styles.prBadgeNew]}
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
              onPress={() => onOpenPlateCalc(exercise)}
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
              onPress={() => onMoveExercise(exercise.id, 'up')}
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
              onPress={() => onMoveExercise(exercise.id, 'down')}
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
              onPress={() => onOpenEditModal(exercise)}
            >
              <Ionicons name="create-outline" size={14} color="#00ff00" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() =>
                onRemoveExercise(exercise.id, exercise.exercise_details.name)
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
              onPress={() => onCycleSetType(exercise.exercise_id, setIndex)}
            >
              <Text
                style={[styles.setNumberText, { color: typeStyle.color }]}
              >
                {setIndicatorLabel}
              </Text>
            </TouchableOpacity>

            {prevSetLog ? (
              <TouchableOpacity
                style={styles.prevBadgeBtn}
                activeOpacity={0.7}
                onPress={() =>
                  onApplyPreviousSet(exercise.exercise_id, setIndex, prevSetLog)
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
                onUpdateSetLog(exercise.exercise_id, setIndex, 'weight_kg', val)
              }
              onEndEditing={() =>
                onPropagateSetWeight(exercise.exercise_id, setIndex)
              }
            />

            <TextInput
              style={styles.setInput}
              keyboardType="numeric"
              returnKeyType="done"
              selectTextOnFocus
              value={String(set.reps_completed)}
              onChangeText={(val) =>
                onUpdateSetLog(
                  exercise.exercise_id,
                  setIndex,
                  'reps_completed',
                  val
                )
              }
            />

            <TouchableOpacity
              style={[styles.checkBtn, set.completed && styles.checkBtnActive]}
              onPress={() =>
                onToggleSetCompleted(
                  exercise.exercise_id,
                  setIndex,
                  exercise.rest_time_seconds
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
}

const styles = StyleSheet.create({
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
  colLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
  },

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
});