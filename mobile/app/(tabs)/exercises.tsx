import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
  Alert,
  ScrollView,
  BackHandler,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, Exercise } from '../../src/services/localDbService';
import { EXERCISE_CATEGORIES, EQUIPMENT_TYPES } from '../../src/data/defaultExercises';
import { MuscleGroupIcon } from '../../src/components/MuscleGroupIcon';
import { ExerciseMediaPreview } from '../../src/components/ExerciseMediaPreview';
import { ExerciseDetailModal } from '../../src/components/ExerciseDetailModal';
import { translateCategory, translateEquipment } from '../../src/i18n/translations';
import { useTranslations } from '../../src/i18n/useTranslations';

interface MuscleGroupSummary {
  category: string;
  count: number;
}

const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export default function ExercisesTabScreen() {
  const router = useRouter();
  const { t, language } = useTranslations();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('Todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);

  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editEquipment, setEditEquipment] = useState('Livre');

  const fetchExercises = useCallback(() => {
    try {
      const data = localDbService.getExercises();
      setExercises(data);
    } catch (err) {
      console.error('Erro ao carregar exercícios:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchExercises();
    }, [fetchExercises])
  );

  useEffect(() => {
    const onBackPress = () => {
      if (selectedGroup) {
        setSelectedGroup(null);
        setSelectedEquipment('Todos');
        setSearchQuery('');
        return true;
      }
      if (searchOpen) {
        setSearchOpen(false);
        setSearchQuery('');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [selectedGroup, searchOpen]);

  const muscleGroups: MuscleGroupSummary[] = useMemo(() => {
    const counts = new Map<string, number>();
    exercises.forEach((ex) => {
      const cat = ex.category || 'Geral';
      counts.set(cat, (counts.get(cat) || 0) + 1);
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
      }))
      .filter((item) => item.count > 0);
  }, [exercises]);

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

  const handleSelectGroup = (category: string) => {
    setSelectedGroup(category);
    setSelectedEquipment('Todos');
    setSearchQuery('');
  };

  const handleBackToGroups = () => {
    setSelectedGroup(null);
    setSelectedEquipment('Todos');
    setSearchQuery('');
    setSearchOpen(false);
  };

  const toggleSearchBar = () => {
    if (searchOpen) {
      setSearchOpen(false);
      setSearchQuery('');
    } else {
      setSearchOpen(true);
    }
  };

  const handleOpenEdit = (item: Exercise) => {
    setEditingExercise(item);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditEquipment(item.equipment || 'Livre');
  };

  const handleSaveEdit = () => {
    if (!editingExercise) return;
    if (!editName.trim()) {
      Alert.alert(t.common.attentionTitle, t.exercises.nameBlankMsg);
      return;
    }

    const success = localDbService.updateExercise(
      editingExercise.id,
      editName,
      editCategory,
      editEquipment
    );
    if (success) {
      setEditingExercise(null);
      fetchExercises();
    } else {
      Alert.alert(t.common.errorTitle, t.exercises.updateErrorMsg);
    }
  };

  const handleDelete = (item: Exercise) => {
    Alert.alert(t.exercises.deleteTitle, t.exercises.deleteMsg(item.name), [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          const result = localDbService.deleteExercise(item.id);
          if (result.success) {
            fetchExercises();
          } else {
            let errorMessage = t.exercises.deleteErrorFallback;
            if (result.errorCode === 'LINKED_TO_ROUTINE') {
              errorMessage = t.exerciseErrors.linkedToRoutine;
            } else if (result.errorCode === 'DB_ERROR') {
              errorMessage = t.exerciseErrors.deleteDbError;
            }
            Alert.alert(t.common.attentionTitle, errorMessage);
          }
        },
      },
    ]);
  };

  const renderMuscleGroupItem = ({ item }: { item: MuscleGroupSummary }) => (
    <TouchableOpacity
      style={styles.groupRow}
      activeOpacity={0.7}
      onPress={() => handleSelectGroup(item.category)}
    >
      <MuscleGroupIcon category={item.category} size={48} />

      <View style={styles.groupInfo}>
        <Text style={styles.groupTitle}>{translateCategory(item.category, language)}</Text>
        <Text style={styles.groupCount}>{t.exercises.exerciseCount(item.count)}</Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color="#475569" />
    </TouchableOpacity>
  );

  const renderExerciseItem = ({ item }: { item: Exercise }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.75}
      onPress={() => setDetailExercise(item)}
    >
      <ExerciseMediaPreview
        exerciseId={item.id}
        exerciseName={item.name}
        category={item.category}
        gifUrl={item.gif_url}
        variant="thumbnail"
      />

      <View style={[styles.cardInfo, { marginLeft: 12 }]}>
        <Text style={styles.exerciseName}>{item.name}</Text>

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
        </View>

        {!!item.target_muscle && (
          <Text style={styles.targetMuscleText} numberOfLines={1}>
            {t.exercises.targetLabel(item.target_muscle)}
          </Text>
        )}
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => handleOpenEdit(item)}>
          <Ionicons name="pencil-outline" size={17} color="#38BDF8" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
          <Ionicons name="trash-outline" size={17} color="#FF3B30" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {selectedGroup ? (
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={handleBackToGroups} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>
                {translateCategory(selectedGroup, language)}
              </Text>
              <Text style={styles.headerSubtitle}>
                {t.exercises.exerciseCount(filteredExercises.length)}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.headerLeft}>
            <Ionicons name="barbell" size={22} color="#FFFFFF" />
            <View>
              <Text style={styles.headerTitle}>{t.exercises.headerTitle}</Text>
              <Text style={styles.headerSubtitle}>
                {t.exercises.catalogCount(exercises.length)}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.headerActionPill}>
          <TouchableOpacity
            style={styles.pillBtn}
            onPress={() => router.push('/create-exercise')}
          >
            <Ionicons name="add" size={21} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={styles.pillDivider} />

          <TouchableOpacity style={styles.pillBtn} onPress={toggleSearchBar}>
            <Ionicons
              name={searchOpen ? 'close' : 'search'}
              size={19}
              color={searchOpen ? '#00ff00' : '#FFFFFF'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {(searchOpen || selectedGroup) && (
        <View style={styles.searchSection}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color="#64748B" />
            <TextInput
              style={styles.searchInput}
              autoFocus={searchOpen && !selectedGroup}
              placeholder={
                selectedGroup
                  ? t.exercises.searchInGroup(translateCategory(selectedGroup, language))
                  : t.exercises.searchAll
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
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : selectedGroup || isSearchingGlobally ? (
        <FlatList
          data={filteredExercises}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderExerciseItem}
          initialNumToRender={18}
          maxToRenderPerBatch={20}
          windowSize={10}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="barbell-outline" size={38} color="#334155" />
              <Text style={styles.emptyText}>{t.exercises.emptyFiltered}</Text>
              {selectedEquipment !== 'Todos' && (
                <TouchableOpacity
                  style={styles.emptyResetBtn}
                  onPress={() => setSelectedEquipment('Todos')}
                >
                  <Text style={styles.emptyResetText}>{t.exercises.clearEquipmentFilter}</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchExercises();
              }}
              tintColor="#00ff00"
              colors={['#00ff00']}
              progressBackgroundColor="#121824"
            />
          }
        />
      ) : (
        <FlatList
          data={muscleGroups}
          keyExtractor={(item) => item.category}
          renderItem={renderMuscleGroupItem}
          contentContainerStyle={styles.groupsListContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchExercises();
              }}
              tintColor="#00ff00"
              colors={['#00ff00']}
              progressBackgroundColor="#121824"
            />
          }
        />
      )}

      <ExerciseDetailModal
        exercise={detailExercise}
        onClose={() => setDetailExercise(null)}
        onGifUpdated={fetchExercises}
      />

      <Modal
        visible={!!editingExercise}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setEditingExercise(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.exercises.editModalTitle}</Text>
              <TouchableOpacity onPress={() => setEditingExercise(null)}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>{t.exercises.nameLabel}</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder={t.exercises.namePlaceholder}
              placeholderTextColor="#64748B"
            />

            <Text style={styles.inputLabel}>{t.exercises.muscleGroupLabel}</Text>
            <View style={styles.categoryWrap}>
              {EXERCISE_CATEGORIES.map((cat) => {
                const isSelected = editCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                    onPress={() => setEditCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        isSelected && styles.categoryChipTextActive,
                      ]}
                    >
                      {translateCategory(cat, language)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>{t.exercises.equipmentLabel}</Text>
            <View style={styles.categoryWrap}>
              {EQUIPMENT_TYPES.map((eq) => {
                const isSelected = editEquipment === eq;
                return (
                  <TouchableOpacity
                    key={eq}
                    style={[styles.categoryChip, isSelected && styles.equipChipActive]}
                    onPress={() => setEditEquipment(eq)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        isSelected && styles.categoryChipTextActive,
                      ]}
                    >
                      {translateEquipment(eq, language)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditingExercise(null)}
              >
                <Text style={styles.cancelBtnText}>{t.common.cancel}</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveEdit}>
                <Text style={styles.saveBtnText}>{t.common.save}</Text>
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
  header: {
    paddingHorizontal: 18,
    paddingTop: 56,
    paddingBottom: 14,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  backBtn: { padding: 4, marginRight: 2 },
  headerTitle: { fontSize: 19, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 12, color: '#64748B', marginTop: 1 },

  headerActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 4,
    height: 38,
  },
  pillBtn: {
    paddingHorizontal: 11,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#334155',
  },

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

  listContainer: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#121824',
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardInfo: { flex: 1, paddingRight: 8 },
  exerciseName: { fontSize: 15, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 6 },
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
  targetMuscleText: { color: '#64748B', fontSize: 11, marginTop: 5 },

  cardActions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    padding: 8,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { alignItems: 'center', marginTop: 48, paddingHorizontal: 24 },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 10, fontSize: 13 },
  emptyResetBtn: {
    marginTop: 14,
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  emptyResetText: { color: '#00ff00', fontSize: 12, fontWeight: 'bold' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#121824',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  inputLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 8,
  },
  modalInput: {
    backgroundColor: '#0F172A',
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 12,
    color: '#FFFFFF',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
    marginBottom: 10,
  },
  categoryChip: {
    backgroundColor: '#0F172A',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  categoryChipActive: { backgroundColor: '#00ff00', borderColor: '#00ff00' },
  equipChipActive: { backgroundColor: '#38BDF8', borderColor: '#38BDF8' },
  categoryChipText: { color: '#94A3B8', fontSize: 11, fontWeight: 'bold' },
  categoryChipTextActive: { color: '#000000' },

  modalActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#1E293B',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelBtnText: { color: '#94A3B8', fontWeight: 'bold', fontSize: 13 },
  saveBtn: {
    flex: 1,
    paddingVertical: 12,
    backgroundColor: '#00ff00',
    borderRadius: 8,
    alignItems: 'center',
  },
  saveBtnText: { color: '#000000', fontWeight: 'bold', fontSize: 13 },
});
