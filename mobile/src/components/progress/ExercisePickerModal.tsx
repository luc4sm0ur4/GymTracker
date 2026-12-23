import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ExerciseMediaPreview } from '../ExerciseMediaPreview';
import { ProgressExerciseOption } from '../../utils/progressAnalytics';
import { translateCategory } from '../../i18n/translations';
import { useTranslations } from '../../i18n/useTranslations';

interface ExercisePickerModalProps {
  visible: boolean;
  exercises: ProgressExerciseOption[];
  selectedExerciseId: number | null;
  onSelect: (option: ProgressExerciseOption) => void;
  onClose: () => void;
}

export function ExercisePickerModal({
  visible,
  exercises,
  selectedExerciseId,
  onSelect,
  onClose,
}: ExercisePickerModalProps) {
  const { t, language } = useTranslations();
  const [pickerSearch, setPickerSearch] = useState('');

  useEffect(() => {
    if (!visible) {
      setPickerSearch('');
    }
  }, [visible]);

  const filteredExercises = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return exercises;
    return exercises.filter(
      (item) =>
        item.exercise_name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        translateCategory(item.category, language).toLowerCase().includes(q)
    );
  }, [exercises, pickerSearch, language]);

  const handleChoose = (item: ProgressExerciseOption) => {
    setPickerSearch('');
    onSelect(item);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.progress.pickerTitle}</Text>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalSearchBox}>
            <Ionicons name="search" size={17} color="#64748B" />
            <TextInput
              style={styles.modalSearchInput}
              placeholder={t.progress.pickerSearchPlaceholder}
              placeholderTextColor="#64748B"
              value={pickerSearch}
              onChangeText={setPickerSearch}
            />
          </View>

          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => String(item.exercise_id)}
            renderItem={({ item }) => {
              const isSelected = selectedExerciseId === item.exercise_id;
              return (
                <TouchableOpacity
                  style={[styles.pickerRow, isSelected && styles.pickerRowSelected]}
                  onPress={() => handleChoose(item)}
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
                      {translateCategory(item.category, language)} •{' '}
                      {t.progress.sessionCountShort(item.session_count)}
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
  );
}

const styles = StyleSheet.create({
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
