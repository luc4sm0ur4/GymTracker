import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  BackHandler,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { localDbService, Exercise, Routine } from '../../src/services/localDbService';
import { EXERCISE_CATEGORIES, EQUIPMENT_TYPES } from '../../src/data/defaultExercises';
import { MuscleGroupIcon } from '../../src/components/MuscleGroupIcon';
import { ExerciseDetailModal } from '../../src/components/ExerciseDetailModal';
import { ExerciseMediaPreview } from '../../src/components/ExerciseMediaPreview';
import { translateCategory, translateEquipment } from '../../src/i18n/translations';
import { useTranslations } from '../../src/i18n/useTranslations';

interface SelectedExerciseConfig {
  sets: string;
  reps: string;
  rest: string;
}

interface MuscleGroupSummary {
  category: string;
  count: number;
  selectedInGroup: number;
}

const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export default function AddToRoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, language } = useTranslations();

  const routineId = parseInt(Array.isArray(id) ? id[0] : id || '0', 10);

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('Todos');
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);

  const [selectedConfigs, setSelectedConfigs] = useState<
    Record<number, SelectedExerciseConfig>
  >({});

  const loadData = useCallback(() => {
    try {
      if (routineId) {
        const currentRoutine = localDbService.getRoutineById(routineId);
        setRoutine(currentRoutine);
      }
      const catalog = localDbService.getExercises();
      setExercises(catalog);
    } catch (err) {
      console.error('Erro ao carregar catálogo para rotina:', err);
    } finally {
      setLoading(false);
    }
  }, [routineId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const onBackPress = () => {
      if (selectedGroup) {
        setSelectedGroup(null);
        setSelectedEquipment('Todos');
        setSearchQuery('');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [selectedGroup]);

  const alreadyInRoutineIds = useMemo(() => {
    const ids = new Set<number>();
    routine?.exercises.forEach((item) => ids.add(item.exercise_id));
    return ids;
  }, [routine]);

  const muscleGroups: MuscleGroupSummary[] = useMemo(() => {
    const counts = new Map<string, number>();
    const selectedCounts = new Map<string, number>();

    exercises.forEach((ex) => {
      const cat = ex.category || 'Geral';
      counts.set(cat, (counts.get(cat) || 0) + 1);
      if (selectedConfigs[ex.id]) {
        selectedCounts.set(cat, (selectedCounts.get(cat) || 0) + 1);
      }
    });

    const orderedCategories: string[] = [...EXERCISE_CATEGORIES];
    counts.forEach((_, key) => {
      if (!orderedCategories.includes(key)) {
        orderedCategories.push(key);
      }
    });

    return orderedCategories
      .map((cat) => ({
        category: cat,
        count: counts.get(cat) || 0,
        selectedInGroup: selectedCounts.get(cat) || 0,
      }))
      .filter((item) => item.count > 0);
  }, [exercises, selectedConfigs]);

  const isSearchingGlobally = searchQuery.trim().length > 0 && !selectedGroup;

  const filteredExercises = useMemo(() => {
    const query = normalizeText(searchQuery);

    return exercises.filter((ex) => {
      if (selectedGroup && ex.category !== selectedGroup) return false;

      const exEquipment = ex.equipment || 'Livre';
      if (selectedEquipment !== 'Todos' && exEquipment !== selectedEquipment) {
        return false;
      }

      if (!query) return true;

      const haystack = normalizeText(
        `${ex.name} ${ex.category} ${translateCategory(ex.category, language)} ${exEquipment} ${translateEquipment(exEquipment, language)} ${ex.target_muscle || ''}`
      );
      return haystack.includes(query);
    });
  }, [exercises, selectedGroup, selectedEquipment, searchQuery, language]);

  const handleHeaderBack = () => {
    if (selectedGroup) {
      setSelectedGroup(null);
      setSelectedEquipment('Todos');
      setSearchQuery('');
    } else {
      router.back();
    }
  };

  const toggleSelectExercise = (exerciseId: number) => {
    if (alreadyInRoutineIds.has(exerciseId)) return;

    setSelectedConfigs((prev) => {
      const updated = { ...prev };
      if (updated[exerciseId]) {
        delete updated[exerciseId];
      } else {
        updated[exerciseId] = { sets: '3', reps: '10', rest: '60' };
      }
      return updated;
    });
  };

  const updateSelectedConfig = (
    exerciseId: number,
    field: keyof SelectedExerciseConfig,
    value: string
  ) => {
    setSelectedConfigs((prev) => {
      const current = prev[exerciseId];
      if (!current) return prev;
      return {
        ...prev,
        [exerciseId]: { ...current, [field]: value },
      };
    });
  };

  const selectedCount = Object.keys(selectedConfigs).length;

  const handleConfirmBatchAdd = () => {
    if (!routineId || selectedCount === 0) return;

    try {
      Object.entries(selectedConfigs).forEach(([exIdStr, cfg]) => {
        const exerciseId = Number(exIdStr);
        const sets = parseInt(cfg.sets, 10) || 3;
        const reps = cfg.reps.trim() || '10';
        const rest = parseInt(cfg.rest, 10) || 60;

        localDbService.addExerciseToRoutine(routineId, exerciseId, sets, reps, rest);
      });

      router.back();
    } catch (err) {
      console.error('Erro ao adicionar exercícios à rotina:', err);
      Alert.alert(t.common.errorTitle, t.addToRoutine.addErrorMsg);
    }
  };

  const renderGroupItem = ({ item }: { item: MuscleGroupSummary }) => (
    <TouchableOpacity
      style={styles.groupRow}
      activeOpacity={0.7}
      onPress={() => {
        setSelectedGroup(item.category);
        setSelectedEquipment('Todos');
        setSearchQuery('');
      }}
    >
      <MuscleGroupIcon category={item.category} size={48} />

      <View style={styles.groupInfo}>
        <Text style={styles.groupTitle}>{translateCategory(item.category, language)}</Text>
        <Text style={styles.groupCount}>{t.exercises.exerciseCount(item.count)}</Text>
      </View>

      {item.selectedInGroup > 0 && (
        <View style={styles.groupSelectedPill}>
          <Text style={styles.groupSelectedText}>+{item.selectedInGroup}</Text>
        </View>
      )}

      <Ionicons name="chevron-forward" size={18} color="#475569" />
    </TouchableOpacity>
  );

  const renderExerciseItem = ({ item }: { item: Exercise }) => {
    const isAlreadyAdded = alreadyInRoutineIds.has(item.id);
    const config = selectedConfigs[item.id];
    const isSelected = Boolean(config);

    return (
      <View
        style={[
          styles.card,
          isSelected && styles.cardSelected,
          isAlreadyAdded && styles.cardDisabled,
        ]}
      >
        <TouchableOpacity
          style={styles.cardTopRow}
          activeOpacity={0.75}
          disabled={isAlreadyAdded}
          onPress={() => toggleSelectExercise(item.id)}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setPreviewExercise(item)}
            style={{ marginRight: 12 }}
          >
            <ExerciseMediaPreview
              exerciseId={item.id}
              exerciseName={item.name}
              category={item.category}
              gifUrl={item.gif_url}
              variant="thumbnail"
            />
          </TouchableOpacity>

          <View style={styles.cardInfo}>
            <Text style={[styles.exerciseName, isAlreadyAdded && styles.exerciseNameDisabled]}>
              {item.name}
            </Text>

            <View style={styles.badgesRow}>
              {!selectedGroup && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {translateCategory(item.category, language)}
                  </Text>
                </View>
              )}

              {!!item.equipment && (
                <View style={styles.equipBadge}>
                  <Text style={styles.equipBadgeText}>
                    {translateEquipment(item.equipment, language)}
                  </Text>
                </View>
              )}

              {isAlreadyAdded && (
                <View style={styles.addedBadge}>
                  <Text style={styles.addedBadgeText}>{t.addToRoutine.alreadyInRoutine}</Text>
                </View>
              )}
            </View>

            {!!item.target_muscle && (
              <Text style={styles.targetMuscleText} numberOfLines={1}>
                {t.exercises.targetLabel(item.target_muscle)}
              </Text>
            )}
          </View>

          <View
            style={[
              styles.checkbox,
              isSelected && styles.checkboxSelected,
              isAlreadyAdded && styles.checkboxDisabled,
            ]}
          >
            {(isSelected || isAlreadyAdded) && (
              <Ionicons
                name="checkmark"
                size={16}
                color={isAlreadyAdded ? '#64748B' : '#000000'}
              />
            )}
          </View>
        </TouchableOpacity>

        {isSelected && config && (
          <View style={styles.configRow}>
            <View style={styles.configField}>
              <Text style={styles.configLabel}>{t.addToRoutine.setsLabel}</Text>
              <TextInput
                style={styles.configInput}
                keyboardType="numeric"
                selectTextOnFocus
                value={config.sets}
                onChangeText={(val) => updateSelectedConfig(item.id, 'sets', val)}
              />
            </View>

            <View style={styles.configField}>
              <Text style={styles.configLabel}>{t.addToRoutine.repsLabel}</Text>
              <TextInput
                style={styles.configInput}
                selectTextOnFocus
                value={config.reps}
                onChangeText={(val) => updateSelectedConfig(item.id, 'reps', val)}
              />
            </View>

            <View style={styles.configField}>
              <Text style={styles.configLabel}>{t.addToRoutine.restLabel}</Text>
              <TextInput
                style={styles.configInput}
                keyboardType="numeric"
                selectTextOnFocus
                value={config.rest}
                onChangeText={(val) => updateSelectedConfig(item.id, 'rest', val)}
              />
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleHeaderBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {selectedGroup
              ? translateCategory(selectedGroup, language)
              : t.addToRoutine.headerTitle}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {selectedGroup
              ? t.exercises.exerciseCount(filteredExercises.length)
              : routine?.name || t.addToRoutine.availableCount(exercises.length)}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.newExerciseBtn}
          onPress={() => router.push('/create-exercise')}
        >
          <Ionicons name="add" size={16} color="#00ff00" />
          <Text style={styles.newExerciseText}>{t.addToRoutine.newBtn}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchSection}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder={
              selectedGroup
                ? t.exercises.searchInGroup(translateCategory(selectedGroup, language))
                : t.addToRoutine.searchPlaceholder
            }
            placeholderTextColor="#64748B"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#64748B" />
            </TouchableOpacity>
          )}
        </View>

        {(selectedGroup || isSearchingGlobally) && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}
          >
            {['Todos', ...EQUIPMENT_TYPES].map((eq) => {
              const active = selectedEquipment === eq;
              return (
                <TouchableOpacity
                  key={`eq-${eq}`}
                  style={[styles.equipFilterChip, active && styles.equipFilterChipActive]}
                  onPress={() => setSelectedEquipment(eq)}
                >
                  <Text
                    style={[
                      styles.equipFilterChipText,
                      active && styles.equipFilterChipTextActive,
                    ]}
                  >
                    {eq === 'Todos' ? t.common.all : translateEquipment(eq, language)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : selectedGroup || isSearchingGlobally ? (
        <FlatList
          data={filteredExercises}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderExerciseItem}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={18}
          maxToRenderPerBatch={20}
          windowSize={10}
          contentContainerStyle={[
            styles.listContainer,
            selectedCount > 0 && { paddingBottom: 110 + insets.bottom },
          ]}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="barbell-outline" size={38} color="#334155" />
              <Text style={styles.emptyText}>{t.exercises.emptyFiltered}</Text>
            </View>
          }
        />
      ) : (
        <FlatList
          data={muscleGroups}
          keyExtractor={(item) => item.category}
          renderItem={renderGroupItem}
          contentContainerStyle={[
            styles.groupsListContainer,
            selectedCount > 0 && { paddingBottom: 110 + insets.bottom },
          ]}
        />
      )}

      {selectedCount > 0 && (
        <View style={[styles.footerBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmBatchAdd}>
            <Ionicons name="checkmark-circle" size={20} color="#000000" />
            <Text style={styles.confirmBtnText}>
              {t.addToRoutine.confirmAdd(selectedCount)}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ExerciseDetailModal
        exercise={previewExercise}
        onClose={() => setPreviewExercise(null)}
        onGifUpdated={loadData}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  newExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  newExerciseText: { color: '#00ff00', fontSize: 12, fontWeight: 'bold' },

  searchSection: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 8,
    height: 42,
  },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 13 },

  filterScroll: { gap: 6, paddingRight: 16, marginTop: 8 },
  equipFilterChip: {
    backgroundColor: '#121824',
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  equipFilterChipActive: { backgroundColor: '#1E293B', borderColor: '#00ff00' },
  equipFilterChipText: { color: '#94A3B8', fontSize: 11, fontWeight: '600' },
  equipFilterChipTextActive: { color: '#00ff00', fontWeight: 'bold' },

  groupsListContainer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 40,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderColor: '#141C2B',
    gap: 14,
  },
  groupInfo: { flex: 1 },
  groupTitle: { fontSize: 16, fontWeight: 'bold', color: '#FFFFFF' },
  groupCount: { fontSize: 12, color: '#64748B', marginTop: 2 },
  groupSelectedPill: {
    backgroundColor: '#00ff00',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  groupSelectedText: { color: '#000000', fontSize: 11, fontWeight: 'bold' },

  listContainer: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#121824',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  cardSelected: {
    borderColor: '#00ff00',
    backgroundColor: '#0A290A',
  },
  cardDisabled: {
    opacity: 0.5,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardInfo: { flex: 1, paddingRight: 10 },
  exerciseName: { fontSize: 15, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 6 },
  exerciseNameDisabled: { color: '#94A3B8' },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  badge: {
    backgroundColor: '#1E293B',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  badgeText: { color: '#00ff00', fontSize: 11, fontWeight: 'bold' },
  equipBadge: {
    backgroundColor: '#0F172A',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#334155',
  },
  equipBadgeText: { color: '#38BDF8', fontSize: 11, fontWeight: '600' },
  addedBadge: {
    backgroundColor: '#1E293B',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#475569',
  },
  addedBadgeText: { color: '#94A3B8', fontSize: 10, fontWeight: 'bold' },
  targetMuscleText: { color: '#64748B', fontSize: 11, marginTop: 5 },

  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#475569',
    backgroundColor: '#0B0E14',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#00ff00',
    borderColor: '#00ff00',
  },
  checkboxDisabled: {
    backgroundColor: '#1E293B',
    borderColor: '#334155',
  },

  configRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: '#1E3A1E',
  },
  configField: { flex: 1 },
  configLabel: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  configInput: {
    backgroundColor: '#0B0E14',
    color: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: 'bold',
    borderWidth: 1,
    borderColor: '#334155',
  },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { alignItems: 'center', marginTop: 48, paddingHorizontal: 24 },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 10, fontSize: 13 },

  footerBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#121824',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: '#1E293B',
  },
  confirmBtn: {
    backgroundColor: '#00ff00',
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  confirmBtnText: { color: '#000000', fontSize: 15, fontWeight: 'bold' },
});
