import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, Exercise, ProgressionLog } from '../src/services/localDbService';
import { translateCategory } from '../src/i18n/translations';
import { useTranslations } from '../src/i18n/useTranslations';

type PeriodFilter = '1M' | '3M' | '1A' | 'Geral';
type SortOrder = 'alphabetical' | 'category';

interface GroupedSession {
  date: string;
  routine_name: string;
  maxWeight: number;
  est1RM: number;
  sessionVolume: number;
  sets: ProgressionLog[];
}

const ALL_EXERCISES_ITEM: Exercise = {
  id: 0,
  name: 'Todos (Visão Geral)',
  category: 'Geral',
};

export default function ProgressionScreen() {
  const router = useRouter();
  const { t, language } = useTranslations();

  const [exercises, setExercises] = useState<Exercise[]>([ALL_EXERCISES_ITEM]);
  const [selectedExerciseId, setSelectedExerciseId] = useState<number>(0);
  const [logs, setLogs] = useState<ProgressionLog[]>([]);
  const [period, setPeriod] = useState<PeriodFilter>('3M');
  const [loading, setLoading] = useState(true);

  // Estados do Modal de Filtro
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('category');
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);

  // 1. Carrega a lista de exercícios do SQLite
  useFocusEffect(
    useCallback(() => {
      try {
        const data = localDbService.getExercises();
        setExercises([ALL_EXERCISES_ITEM, ...data]);
      } catch (err) {
        console.error('Erro ao carregar exercícios:', err);
      } finally {
        setLoading(false);
      }
    }, [])
  );

  // 2. Carrega histórico de cargas do exercício selecionado
  useFocusEffect(
    useCallback(() => {
      const historyData = localDbService.getExerciseProgression(
        selectedExerciseId === 0 ? null : selectedExerciseId
      );
      setLogs(historyData);
    }, [selectedExerciseId])
  );

  // Exercício selecionado atualmente
  const selectedExerciseObj = useMemo(() => {
    return exercises.find((ex) => ex.id === selectedExerciseId) || ALL_EXERCISES_ITEM;
  }, [exercises, selectedExerciseId]);

  // Alterna expansão de categorias (Accordion)
  const toggleCategoryExpand = (category: string) => {
    setExpandedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  // Lista de exercícios para modo A-Z
  const alphabeticalExercises = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const filtered = exercises.filter((ex) => {
      if (ex.id === 0) return true;
      const translatedCat = translateCategory(ex.category, language).toLowerCase();
      return (
        ex.name.toLowerCase().includes(query) ||
        ex.category.toLowerCase().includes(query) ||
        translatedCat.includes(query)
      );
    });

    return filtered.sort((a, b) => {
      if (a.id === 0) return -1;
      if (b.id === 0) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [exercises, searchQuery, language]);

  // Agrupamento por Categoria para o modo "Categoria"
  const exercisesByCategory = useMemo(() => {
    const map: { [key: string]: Exercise[] } = {};
    const query = searchQuery.toLowerCase().trim();

    exercises.forEach((ex) => {
      if (ex.id === 0) return;

      const translatedCat = translateCategory(ex.category, language).toLowerCase();
      const matchesQuery =
        ex.name.toLowerCase().includes(query) ||
        ex.category.toLowerCase().includes(query) ||
        translatedCat.includes(query);

      if (matchesQuery) {
        if (!map[ex.category]) {
          map[ex.category] = [];
        }
        map[ex.category].push(ex);
      }
    });

    return map;
  }, [exercises, searchQuery, language]);

  // Categorias disponíveis filtradas
  const categoryKeys = useMemo(() => {
    const locale = language === 'en' ? 'en-US' : 'pt-BR';
    return Object.keys(exercisesByCategory).sort((a, b) =>
      translateCategory(a, language).localeCompare(translateCategory(b, language), locale)
    );
  }, [exercisesByCategory, language]);

  // Filtro de logs ajustado para '1A' e 'Geral'
  const filteredLogs = useMemo(() => {
    if (period === 'Geral') return logs;

    const now = new Date();
    const cutoffDate = new Date();

    if (period === '1M') cutoffDate.setDate(now.getDate() - 30);
    if (period === '3M') cutoffDate.setDate(now.getDate() - 90);
    if (period === '1A') cutoffDate.setDate(now.getDate() - 365);

    return logs.filter((log) => new Date(log.start_time) >= cutoffDate);
  }, [logs, period]);

  // Agrupamento por sessão
  const groupedSessions: GroupedSession[] = useMemo(() => {
    const accMap: { [key: string]: GroupedSession } = {};

    filteredLogs.forEach((log) => {
      const dateKey = log.start_time.split('T')[0];
      if (!accMap[dateKey]) {
        accMap[dateKey] = {
          date: log.start_time,
          routine_name: log.routine_name,
          maxWeight: 0,
          est1RM: 0,
          sessionVolume: 0,
          sets: [],
        };
      }

      accMap[dateKey].sets.push(log);
      accMap[dateKey].sessionVolume += log.weight_kg * log.reps_completed;

      if (log.weight_kg > accMap[dateKey].maxWeight) {
        accMap[dateKey].maxWeight = log.weight_kg;
      }

      const epley1RM = Math.round(log.weight_kg * (1 + log.reps_completed / 30));
      if (epley1RM > accMap[dateKey].est1RM) {
        accMap[dateKey].est1RM = epley1RM;
      }
    });

    return Object.values(accMap);
  }, [filteredLogs]);

  // KPIs
  const stats = useMemo(() => {
    const maxWeight = filteredLogs.reduce(
      (max, log) => (log.weight_kg > max ? log.weight_kg : max),
      0
    );

    const max1RM = filteredLogs.reduce((max, log) => {
      const epley = Math.round(log.weight_kg * (1 + log.reps_completed / 30));
      return epley > max ? epley : max;
    }, 0);

    const totalVolume = filteredLogs.reduce(
      (sum, log) => sum + log.weight_kg * log.reps_completed,
      0
    );
    const totalSets = filteredLogs.length;
    const totalSessions = groupedSessions.length;

    return { maxWeight, max1RM, totalVolume, totalSets, totalSessions };
  }, [filteredLogs, groupedSessions]);

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString(language === 'en' ? 'en-US' : 'pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatVolume = (kg: number) => {
    if (kg >= 1000) {
      return `${(kg / 1000).toFixed(1)} t`;
    }
    return `${kg} kg`;
  };

  const isAllMode = selectedExerciseId === 0;

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{t.progression.headerTitle}</Text>
          <Text style={styles.headerSubtitle}>{t.progression.headerSubtitle}</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {/* Seletor de Período (1M / 3M / 1A / Geral) */}
      <View style={styles.periodBar}>
        {(['1M', '3M', '1A', 'Geral'] as PeriodFilter[]).map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.periodTab, period === p && styles.periodTabActive]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.periodTabText, period === p && styles.periodTabTextActive]}>
              {t.progression.periodLabels[p]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Botão Gatilho do Filtro de Exercício */}
      <View style={styles.filterSection}>
        <TouchableOpacity
          style={styles.filterTriggerBtn}
          onPress={() => setIsFilterModalOpen(true)}
          activeOpacity={0.8}
        >
          <View style={styles.filterTriggerLeft}>
            <View style={styles.filterIconBox}>
              <Ionicons name="funnel" size={18} color="#00ff00" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.filterTriggerLabel}>
                {t.progress.selectedExerciseEyebrow}
              </Text>
              <Text style={styles.filterTriggerValue} numberOfLines={1}>
                {selectedExerciseObj.id === 0
                  ? t.progression.allExercisesLabel
                  : `${selectedExerciseObj.name} (${translateCategory(selectedExerciseObj.category, language)})`}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-down" size={20} color="#94A3B8" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : (
        <ScrollView contentContainerStyle={styles.contentContainer}>
          {/* Painel KPI 2x2 */}
          <View style={styles.kpiGrid}>
            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Ionicons name="trophy-outline" size={18} color="#FFD700" />
                <Text style={styles.kpiLabel}>
                  {isAllMode ? t.progression.kpiMaxWeightAll : t.progression.kpiMaxWeight}
                </Text>
              </View>
              <Text style={styles.kpiValue}>
                {stats.maxWeight} <Text style={styles.kpiUnit}>kg</Text>
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Ionicons name="flash-outline" size={18} color="#00ff00" />
                <Text style={styles.kpiLabel}>{t.progression.kpiEstimated1Rm}</Text>
              </View>
              <Text style={styles.kpiValue}>
                {stats.max1RM} <Text style={styles.kpiUnit}>kg</Text>
              </Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Ionicons name="barbell-outline" size={18} color="#38BDF8" />
                <Text style={styles.kpiLabel}>{t.progression.kpiTotalVolume}</Text>
              </View>
              <Text style={styles.kpiValue}>{formatVolume(stats.totalVolume)}</Text>
            </View>

            <View style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Ionicons name="repeat-outline" size={18} color="#A855F7" />
                <Text style={styles.kpiLabel}>{t.progression.kpiSetsWorkouts}</Text>
              </View>
              <Text style={styles.kpiValue}>
                {stats.totalSets} <Text style={styles.kpiUnit}>({stats.totalSessions}x)</Text>
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            {isAllMode ? t.progression.historyTitleAll : t.progression.historyTitleExercise}
          </Text>

          {groupedSessions.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="analytics-outline" size={48} color="#334155" />
              <Text style={styles.emptyText}>{t.progression.emptyText}</Text>
            </View>
          ) : (
            groupedSessions.map((session, index) => {
              const previousSession = groupedSessions[index + 1];
              const diff = previousSession ? session.maxWeight - previousSession.maxWeight : 0;

              return (
                <View key={index} style={styles.sessionCard}>
                  <View style={styles.sessionHeader}>
                    <View>
                      <Text style={styles.sessionDate}>{formatDate(session.date)}</Text>
                      <Text style={styles.sessionRoutine}>
                        {session.routine_name || t.progression.freeWorkoutFallback}
                      </Text>
                    </View>

                    <View style={styles.sessionHeaderRight}>
                      {diff !== 0 && !isAllMode && (
                        <View
                          style={[
                            styles.diffBadge,
                            diff > 0 ? styles.diffUp : styles.diffDown,
                          ]}
                        >
                          <Ionicons
                            name={diff > 0 ? 'trending-up' : 'trending-down'}
                            size={14}
                            color={diff > 0 ? '#00ff00' : '#FF3B30'}
                          />
                          <Text
                            style={[
                              styles.diffText,
                              { color: diff > 0 ? '#00ff00' : '#FF3B30' },
                            ]}
                          >
                            {diff > 0 ? `+${diff}kg` : `${diff}kg`}
                          </Text>
                        </View>
                      )}
                      <View style={styles.volumeBadge}>
                        <Text style={styles.volumeBadgeText}>
                          {formatVolume(session.sessionVolume)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {session.sets.map((set, sIndex) => {
                    const set1RM = Math.round(set.weight_kg * (1 + set.reps_completed / 30));
                    return (
                      <View key={sIndex} style={styles.setRow}>
                        <View style={{ flex: 1 }}>
                          {isAllMode && (
                            <Text style={styles.exerciseNameLabel}>{set.exercise_name}</Text>
                          )}
                          <Text style={styles.setText}>
                            {t.history.setPrefix} {set.set_number}
                          </Text>
                        </View>

                        <View style={styles.setDataGroup}>
                          <Text style={styles.setDataText}>
                            <Text style={styles.weightHighlight}>{set.weight_kg} kg</Text> ×{' '}
                            {set.reps_completed} reps
                          </Text>
                          <Text style={styles.est1RMTag}>1RM ~{set1RM}kg</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Modal de Filtro de Exercício */}
      <Modal
        visible={isFilterModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsFilterModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {/* Cabeçalho do Modal */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.progression.filterModalTitle}</Text>
              <TouchableOpacity onPress={() => setIsFilterModalOpen(false)}>
                <Ionicons name="close" size={26} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Campo de Pesquisa */}
            <View style={styles.searchBox}>
              <Ionicons name="search" size={20} color="#64748B" />
              <TextInput
                style={styles.searchInput}
                placeholder={t.progression.searchPlaceholder}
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

            {/* Alternador de Ordenação (Categoria vs A-Z) */}
            <View style={styles.sortToggleRow}>
              <Text style={styles.sortLabel}>{t.progression.viewLabel}</Text>
              <View style={styles.sortBtnGroup}>
                <TouchableOpacity
                  style={[styles.sortBtn, sortOrder === 'category' && styles.sortBtnActive]}
                  onPress={() => setSortOrder('category')}
                >
                  <Text
                    style={[
                      styles.sortBtnText,
                      sortOrder === 'category' && styles.sortBtnTextActive,
                    ]}
                  >
                    {t.progression.sortCategories}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.sortBtn,
                    sortOrder === 'alphabetical' && styles.sortBtnActive,
                  ]}
                  onPress={() => setSortOrder('alphabetical')}
                >
                  <Text
                    style={[
                      styles.sortBtnText,
                      sortOrder === 'alphabetical' && styles.sortBtnTextActive,
                    ]}
                  >
                    A-Z
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Conteúdo do Modal */}
            <ScrollView contentContainerStyle={styles.modalListContent}>
              {/* Opção Fixo "Todos (Visão Geral)" */}
              <TouchableOpacity
                style={[styles.modalItem, selectedExerciseId === 0 && styles.modalItemActive]}
                onPress={() => {
                  setSelectedExerciseId(0);
                  setIsFilterModalOpen(false);
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.modalItemName,
                      selectedExerciseId === 0 && styles.modalItemNameActive,
                    ]}
                  >
                    {t.progression.allExercisesLabel}
                  </Text>
                  <Text style={styles.modalItemCategory}>
                    {t.progression.allExercisesSubtitle}
                  </Text>
                </View>
                {selectedExerciseId === 0 && (
                  <Ionicons name="checkmark-circle" size={22} color="#00ff00" />
                )}
              </TouchableOpacity>

              {sortOrder === 'category' ? (
                categoryKeys.length === 0 ? (
                  <Text style={styles.modalEmptyText}>{t.progression.noCategoriesFound}</Text>
                ) : (
                  categoryKeys.map((cat) => {
                    const isExpanded =
                      expandedCategories.includes(cat) || searchQuery.length > 0;
                    const catExercises = exercisesByCategory[cat] || [];

                    return (
                      <View key={cat} style={styles.categoryCardGroup}>
                        <TouchableOpacity
                          style={styles.categoryHeaderRow}
                          onPress={() => toggleCategoryExpand(cat)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.categoryTitleGroup}>
                            <Ionicons name="folder-open-outline" size={18} color="#00ff00" />
                            <Text style={styles.categoryHeaderText}>
                              {translateCategory(cat, language)}
                            </Text>
                            <View style={styles.countBadge}>
                              <Text style={styles.countBadgeText}>{catExercises.length}</Text>
                            </View>
                          </View>
                          <Ionicons
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={18}
                            color="#94A3B8"
                          />
                        </TouchableOpacity>

                        {isExpanded && (
                          <View style={styles.categoryChildContainer}>
                            {catExercises.map((ex) => {
                              const isSelected = selectedExerciseId === ex.id;
                              return (
                                <TouchableOpacity
                                  key={ex.id}
                                  style={[
                                    styles.childExerciseItem,
                                    isSelected && styles.modalItemActive,
                                  ]}
                                  onPress={() => {
                                    setSelectedExerciseId(ex.id);
                                    setIsFilterModalOpen(false);
                                  }}
                                >
                                  <Text
                                    style={[
                                      styles.modalItemName,
                                      isSelected && styles.modalItemNameActive,
                                    ]}
                                  >
                                    {ex.name}
                                  </Text>
                                  {isSelected && (
                                    <Ionicons
                                      name="checkmark-circle"
                                      size={18}
                                      color="#00ff00"
                                    />
                                  )}
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    );
                  })
                )
              ) : (
                alphabeticalExercises
                  .filter((ex) => ex.id !== 0)
                  .map((item) => {
                    const isSelected = selectedExerciseId === item.id;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[styles.modalItem, isSelected && styles.modalItemActive]}
                        onPress={() => {
                          setSelectedExerciseId(item.id);
                          setIsFilterModalOpen(false);
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.modalItemName,
                              isSelected && styles.modalItemNameActive,
                            ]}
                          >
                            {item.name}
                          </Text>
                          <Text style={styles.modalItemCategory}>
                            {translateCategory(item.category, language)}
                          </Text>
                        </View>
                        {isSelected && (
                          <Ionicons name="checkmark-circle" size={22} color="#00ff00" />
                        )}
                      </TouchableOpacity>
                    );
                  })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 14,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  closeBtn: { padding: 4 },
  headerTitleContainer: { alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 11, color: '#00ff00', fontWeight: 'bold', letterSpacing: 1 },

  periodBar: {
    flexDirection: 'row',
    backgroundColor: '#121824',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  periodTab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#1E293B',
    alignItems: 'center',
  },
  periodTabActive: { backgroundColor: '#00ff00' },
  periodTabText: { color: '#94A3B8', fontSize: 12, fontWeight: 'bold' },
  periodTabTextActive: { color: '#000000' },

  filterSection: {
    padding: 16,
    backgroundColor: '#0F172A',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  filterTriggerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#121824',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  filterTriggerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  filterIconBox: { backgroundColor: '#1E293B', padding: 8, borderRadius: 8 },
  filterTriggerLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  filterTriggerValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 2,
    marginRight: 10,
  },

  contentContainer: { padding: 16, paddingBottom: 40 },

  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  kpiCard: {
    width: '48.5%',
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  kpiHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  kpiLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  kpiValue: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  kpiUnit: { fontSize: 14, color: '#94A3B8', fontWeight: 'normal' },

  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 12 },
  sessionCard: {
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionDate: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  sessionRoutine: { color: '#64748B', fontSize: 12, marginTop: 2 },
  sessionHeaderRight: { alignItems: 'flex-end', gap: 4 },
  diffBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  diffUp: { backgroundColor: 'rgba(0, 255, 0, 0.1)' },
  diffDown: { backgroundColor: 'rgba(255, 59, 48, 0.1)' },
  diffText: { fontSize: 11, fontWeight: 'bold' },
  volumeBadge: {
    backgroundColor: '#1E293B',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  volumeBadgeText: { color: '#38BDF8', fontSize: 11, fontWeight: 'bold' },

  divider: { height: 1, backgroundColor: '#1E293B', marginVertical: 10 },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  exerciseNameLabel: { color: '#00ff00', fontSize: 12, fontWeight: 'bold', marginBottom: 2 },
  setText: { color: '#64748B', fontSize: 12 },
  setDataGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  setDataText: { color: '#E2E8F0', fontSize: 13 },
  weightHighlight: { color: '#00ff00', fontWeight: 'bold' },
  est1RMTag: {
    color: '#64748B',
    fontSize: 11,
    backgroundColor: '#0F172A',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyCard: {
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 12, fontSize: 13 },

  // Estilos do Modal de Filtro
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
  modalContainer: {
    backgroundColor: '#121824',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 8,
    height: 44,
    marginBottom: 14,
  },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 14 },
  sortToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sortLabel: { color: '#64748B', fontSize: 11, fontWeight: 'bold' },
  sortBtnGroup: { flexDirection: 'row', gap: 6 },
  sortBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#1E293B',
  },
  sortBtnActive: { backgroundColor: '#00ff00' },
  sortBtnText: { color: '#94A3B8', fontSize: 11, fontWeight: 'bold' },
  sortBtnTextActive: { color: '#000000' },
  modalListContent: { paddingBottom: 30 },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#0F172A',
  },
  modalItemActive: { backgroundColor: '#1E293B', borderWidth: 1, borderColor: '#00ff00' },
  modalItemName: { color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
  modalItemNameActive: { color: '#00ff00', fontWeight: 'bold' },
  modalItemCategory: { color: '#64748B', fontSize: 12, marginTop: 2 },
  modalEmptyText: { color: '#64748B', textAlign: 'center', marginVertical: 20 },

  // Estilos do Accordion por Categoria
  categoryCardGroup: {
    marginBottom: 8,
    backgroundColor: '#0F172A',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    overflow: 'hidden',
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  categoryTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryHeaderText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  countBadge: {
    backgroundColor: '#1E293B',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  countBadgeText: { color: '#00ff00', fontSize: 11, fontWeight: 'bold' },
  categoryChildContainer: {
    backgroundColor: '#121824',
    paddingHorizontal: 10,
    paddingBottom: 8,
    paddingTop: 4,
  },
  childExerciseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginVertical: 2,
  },
});
