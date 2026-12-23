import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput } from 'react-native';
import { RoutineExercise } from '../../services/localDbService';
import { settingsService } from '../../services/settingsService';
import { useTranslations } from '../../i18n/useTranslations';

interface EditRoutineExerciseModalProps {
  exercise: RoutineExercise | null;
  onClose: () => void;
  onSave: (routineExerciseId: number, sets: number, reps: string, restSeconds: number) => void;
}

export function EditRoutineExerciseModal({
  exercise,
  onClose,
  onSave,
}: EditRoutineExerciseModalProps) {
  const { t } = useTranslations();
  const [editSets, setEditSets] = useState('3');
  const [editReps, setEditReps] = useState('10');
  const [editRest, setEditRest] = useState('60');

  useEffect(() => {
    if (!exercise) return;
    setEditSets(String(exercise.target_sets));
    setEditReps(String(exercise.target_reps));
    setEditRest(String(exercise.rest_time_seconds));
  }, [exercise]);

  const handleConfirm = () => {
    if (!exercise) return;
    const sets = parseInt(editSets, 10) || 3;
    const reps = editReps.trim() || '10';
    const rest = parseInt(editRest, 10) || settingsService.getSettings().defaultRestSeconds;

    onSave(exercise.id, sets, reps, rest);
  };

  return (
    <Modal
      visible={exercise !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{t.editRoutineExercise.title}</Text>
          <Text style={styles.modalSubTitle}>{exercise?.exercise_details?.name}</Text>

          <View style={styles.modalField}>
            <Text style={styles.fieldLabel}>{t.editRoutineExercise.setsLabel}</Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="numeric"
              value={editSets}
              onChangeText={setEditSets}
            />
          </View>

          <View style={styles.modalField}>
            <Text style={styles.fieldLabel}>{t.editRoutineExercise.repsLabel}</Text>
            <TextInput style={styles.modalInput} value={editReps} onChangeText={setEditReps} />
          </View>

          <View style={styles.modalField}>
            <Text style={styles.fieldLabel}>{t.editRoutineExercise.restLabel}</Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="numeric"
              value={editRest}
              onChangeText={setEditRest}
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={onClose}>
              <Text style={styles.modalCancelText}>{t.editRoutineExercise.cancel}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalSaveBtn} onPress={handleConfirm}>
              <Text style={styles.modalSaveText}>{t.editRoutineExercise.save}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
