import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  localDbService,
  WeeklyStats,
  WorkoutSession,
  Routine,
  BodyWeightLog,
  ActiveWorkoutDraft,
} from '../../src/services/localDbService';
import {
  settingsService,
  DEFAULT_SETTINGS,
  WeightUnit,
} from '../../src/services/settingsService';
import { getTranslations, AppLanguage } from '../../src/i18n/translations';

export default function DashboardHomeScreen() {
  const router = useRouter();

  const [athleteName, setAthleteName] = useState(DEFAULT_SETTINGS.athleteName);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(DEFAULT_SETTINGS.weightUnit);
  const [language, setLanguage] = useState<AppLanguage>(DEFAULT_SETTINGS.language);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats>({
    completedThisWeek: 0,
    targetWeekly: DEFAULT_SETTINGS.weeklyGoal,
    activeDays: [false, false, false, false, false, false, false],
  });
  const [bodyWeightSummary, setBodyWeightSummary] = useState<{
    current: BodyWeightLog | null;
    previous: BodyWeightLog | null;
  }>({ current: null, previous: null });
  const [latestSession, setLatestSession] = useState<WorkoutSession | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [activeDraft, setActiveDraft] = useState<ActiveWorkoutDraft | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const t = getTranslations(language);

  const loadDashboardData = useCallback(() => {
    try {
      const prefs = settingsService.getSettings();
      const stats = localDbService.getWeeklyStats(prefs.weeklyGoal);
      const bwSummary = localDbService.getLatestBodyWeight();
      const last = localDbService.getLatestWorkoutSession();
      const allRoutines = localDbService.getRoutines();
      const draft = localDbService.getActiveWorkoutDraft();

      setAthleteName(prefs.athleteName);
      setWeightUnit(prefs.weightUnit);
      setLanguage(prefs.language);
      setWeeklyStats(stats);
      setBodyWeightSummary(bwSummary);
      setLatestSession(last);
      setRoutines(allRoutines);
      setActiveDraft(draft);
      setNowMs(Date.now());
    } catch (error) {
      console.error('Erro ao carregar dados do Dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  useEffect(() => {
    if (!activeDraft) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 30000);
    return () => clearInterval(interval);
  }, [activeDraft]);

  const handleDiscardDraft = () => {
    Alert.alert(t.home.discardDraftTitle, t.home.discardDraftMsg, [
      { text: t.home.cancel, style: 'cancel' },
      {
        text: t.home.discard,
        style: 'destructive',
        onPress: () => {
          localDbService.clearActiveWorkoutDraft();
          setActiveDraft(null);
        },
      },
    ]);
  };

  const formatElapsedSince = (startedAtMs: number) => {
    const referenceNow = nowMs > 0 ? nowMs : startedAtMs;
    const mins = Math.max(1, Math.floor((referenceNow - startedAtMs) / 60000));
    if (mins < 60) return t.home.startedMinsAgo(mins);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return t.home.startedHoursMinsAgo(hrs, remMins);
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString(language === 'en' ? 'en-US' : 'pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const calculateDurationMinutes = (startIso: string, endIso: string) => {
    const start = new Date(startIso).getTime();
    const end = new Date(endIso).getTime();
    const diffMins = Math.round((end - start) / (1000 * 60));
    return diffMins > 0 ? diffMins : 1;
  };

  const calculateSessionVolume = (session: WorkoutSession) => {
    const totalKg = session.logs.reduce((acc, l) => acc + l.weight_kg * l.reps_completed, 0);
    return settingsService.toDisplayWeight(totalKg, weightUnit);
  };

  const safeWeeklyTarget = Math.max(1, weeklyStats.targetWeekly);
  const greetingLabel =
    athleteName && athleteName !== DEFAULT_SETTINGS.athleteName
      ? `${t.home.helloPrefix}, ${athleteName.toUpperCase()}`
      : t.home.welcome;

  const currentBwDisplay = bodyWeightSummary.current
    ? settingsService.toDisplayWeight(bodyWeightSummary.current.weight_kg, weightUnit)
    : null;
  const previousBwDisplay = bodyWeightSummary.previous
    ? settingsService.toDisplayWeight(bodyWeightSummary.previous.weight_kg, weightUnit)
    : null;
  const bwDelta =
    currentBwDisplay !== null && previousBwDisplay !== null
      ? Math.round((currentBwDisplay - previousBwDisplay) * 10) / 10
      : null;

  return (
    <View style={styles.container}>
      {/* Cabeçalho com Atalhos: Histórico, Estatísticas e Configurações */}
      <View style={styles.header}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.greetingText} numberOfLines={1}>
            {greetingLabel}
          </Text>
          <Text style={styles.brandTitle}>
            GymTracker <Text style={styles.brandAccent}>PRO</Text>
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel={t.home.historyA11y}
            onPress={() => router.push('/history')}
          >
            <Ionicons name="time-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel={t.home.progressionA11y}
            onPress={() => router.push('/progression')}
          >
            <Ionicons name="stats-chart" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.iconBtnActive}
            accessibilityRole="button"
            accessibilityLabel={t.home.settingsA11y}
            onPress={() => router.push('/settings')}
          >
            <Ionicons name="settings-outline" size={20} color="#00ff00" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadDashboardData();
              }}
              tintColor="#00ff00"
              colors={['#00ff00']}
              progressBackgroundColor="#121824"
            />
          }
        >
          {/* Banner de Retomada de Treino em Andamento */}
          {activeDraft && (
            <View style={styles.draftBanner}>
              <View style={styles.draftBannerTop}>
                <View style={styles.draftBadge}>
                  <Ionicons name="pulse" size={14} color="#000000" />
                  <Text style={styles.draftBadgeText}>{t.home.workoutInProgress}</Text>
                </View>
                <Text style={styles.draftElapsedText}>
                  {formatElapsedSince(activeDraft.startedAtMs)}
                </Text>
              </View>

              <Text style={styles.draftRoutineTitle} numberOfLines={1}>
                {activeDraft.routineName}
              </Text>

              <View style={styles.draftActionsRow}>
                <TouchableOpacity
                  style={styles.resumeDraftBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`${t.home.resumeWorkout}: ${activeDraft.routineName}`}
                  onPress={() => router.push(`/workout/${activeDraft.routineId}`)}
                >
                  <Ionicons name="play" size={16} color="#000000" />
                  <Text style={styles.resumeDraftBtnText}>{t.home.resumeWorkout}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.discardDraftBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t.home.discardDraftA11y}
                  onPress={handleDiscardDraft}
                >
                  <Ionicons name="trash-outline" size={16} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Card: Frequência Semanal e Metas */}
          <View
            style={styles.widgetCard}
            accessible
            accessibilityLabel={`${t.home.weeklyGoal}: ${weeklyStats.completedThisWeek} / ${weeklyStats.targetWeekly} ${t.home.workoutsUnit}`}
          >
            <View style={styles.widgetHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="calendar-outline" size={18} color="#00ff00" />
                <Text style={styles.widgetTitle}>{t.home.weeklyGoal}</Text>
              </View>
              <Text style={styles.widgetHighlight}>
                {weeklyStats.completedThisWeek} / {weeklyStats.targetWeekly}{' '}
                {t.home.workoutsUnit}
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${Math.min(
                      (weeklyStats.completedThisWeek / safeWeeklyTarget) * 100,
                      100
                    )}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.weekDaysRow}>
              {t.home.weekDays.map((dayLabel, index) => {
                const isActive = weeklyStats.activeDays[index];
                return (
                  <View key={index} style={styles.dayCol}>
                    <View style={[styles.dayDot, isActive && styles.dayDotActive]}>
                      {isActive && <Ionicons name="checkmark" size={12} color="#000000" />}
                    </View>
                    <Text style={[styles.dayLabelText, isActive && styles.dayLabelTextActive]}>
                      {dayLabel}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Card: Peso Corporal */}
          <TouchableOpacity
            style={styles.bodyWeightCard}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={t.home.bodyWeightCardA11y}
            onPress={() => router.push('/body-weight')}
          >
            <View style={styles.bodyWeightLeft}>
              <View style={styles.bodyWeightIconBox}>
                <Ionicons name="scale-outline" size={20} color="#38BDF8" />
              </View>
              <View>
                <Text style={styles.widgetTitle}>{t.home.bodyWeight}</Text>
                {currentBwDisplay !== null && bodyWeightSummary.current ? (
                  <View style={styles.bodyWeightValueRow}>
                    <Text style={styles.bodyWeightValue}>
                      {currentBwDisplay} {weightUnit}
                    </Text>
                    {bwDelta !== null && bwDelta !== 0 && (
                      <View
                        style={[
                          styles.deltaBadge,
                          {
                            backgroundColor:
                              bwDelta > 0
                                ? 'rgba(56, 189, 248, 0.14)'
                                : 'rgba(0, 255, 0, 0.14)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.deltaBadgeText,
                            { color: bwDelta > 0 ? '#38BDF8' : '#00ff00' },
                          ]}
                        >
                          {bwDelta > 0 ? `+${bwDelta}` : `${bwDelta}`} {weightUnit}
                        </Text>
                      </View>
                    )}
                  </View>
                ) : (
                  <Text style={styles.bodyWeightEmpty}>{t.home.logFirstWeight}</Text>
                )}
              </View>
            </View>

            <View style={styles.bodyWeightRight}>
              {bodyWeightSummary.current && (
                <Text style={styles.bodyWeightDate}>
                  {formatDate(bodyWeightSummary.current.date)}
                </Text>
              )}
              <Ionicons name="chevron-forward" size={18} color="#64748B" />
            </View>
          </TouchableOpacity>

          {/* Card: Último Treino */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{t.home.lastSession}</Text>
            {latestSession && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.home.seeHistory}
                onPress={() => router.push('/history')}
              >
                <Text style={styles.seeAllText}>{t.home.seeHistory}</Text>
              </TouchableOpacity>
            )}
          </View>

          {latestSession ? (
            <TouchableOpacity
              style={styles.latestCard}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${t.home.lastSession}: ${latestSession.routine_name || t.home.workoutCompleted}`}
              onPress={() => router.push(`/workout-history/${latestSession.id}`)}
            >
              <View style={styles.latestHeader}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.latestRoutineName}>
                    {latestSession.routine_name || t.home.workoutCompleted}
                  </Text>
                  <Text style={styles.latestDate}>
                    {formatDate(latestSession.start_time)} • {t.home.tapForDetails}
                  </Text>
                </View>

                {latestSession.routine_id && (
                  <TouchableOpacity
                    style={styles.repeatBtn}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.home.repeat} ${latestSession.routine_name || ''}`}
                    onPress={(e) => {
                      e.stopPropagation();
                      router.push(`/workout/${latestSession.routine_id}`);
                    }}
                  >
                    <Ionicons name="play" size={14} color="#000000" />
                    <Text style={styles.repeatBtnText}>{t.home.repeat}</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.divider} />

              <View style={styles.metricsRow}>
                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>{t.home.duration}</Text>
                  <Text style={styles.metricValue}>
                    {calculateDurationMinutes(
                      latestSession.start_time,
                      latestSession.end_time
                    )}{' '}
                    min
                  </Text>
                </View>

                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>{t.home.totalVolume}</Text>
                  <Text style={styles.metricValue}>
                    {calculateSessionVolume(latestSession)} {weightUnit}
                  </Text>
                </View>

                <View style={styles.metricItem}>
                  <Text style={styles.metricLabel}>{t.home.sets}</Text>
                  <Text style={styles.metricValue}>{latestSession.logs.length}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>{t.home.noCompletedWorkouts}</Text>
            </View>
          )}

          {/* Atalho Rápido de Treinos */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>{t.home.quickStart}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.home.newWorkout}
              onPress={() => router.push('/create-routine')}
            >
              <Text style={styles.seeAllText}>{t.home.newWorkout}</Text>
            </TouchableOpacity>
          </View>

          {routines.length === 0 ? (
            <TouchableOpacity
              style={styles.createRoutinePrompt}
              accessibilityRole="button"
              accessibilityLabel={t.home.createFirstRoutine}
              onPress={() => router.push('/create-routine')}
            >
              <Ionicons name="add-circle-outline" size={32} color="#00ff00" />
              <Text style={styles.createPromptText}>{t.home.createFirstRoutine}</Text>
            </TouchableOpacity>
          ) : (
            routines.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.routineStartCard}
                accessibilityRole="button"
                accessibilityLabel={t.home.startRoutineA11y(item.name)}
                onPress={() => router.push(`/workout/${item.id}`)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.routineStartName}>{item.name}</Text>
                  <Text style={styles.routineStartCount}>
                    {t.home.linkedExercises(item.exercises.length)}
                  </Text>
                </View>

                <View style={styles.playIconBox}>
                  <Ionicons name="play" size={18} color="#000000" />
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  greetingText: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  brandTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  brandAccent: { color: '#00ff00' },
  headerActions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    backgroundColor: '#1E293B',
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  iconBtnActive: {
    backgroundColor: '#1E293B',
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00ff00',
  },

  content: { padding: 20, paddingBottom: 40 },

  draftBanner: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#00ff00',
    marginBottom: 14,
  },
  draftBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  draftBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#00ff00',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  draftBadgeText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  draftElapsedText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
  },
  draftRoutineTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  draftActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  resumeDraftBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#00ff00',
    paddingVertical: 10,
    borderRadius: 10,
  },
  resumeDraftBtnText: {
    color: '#000000',
    fontSize: 13,
    fontWeight: 'bold',
  },
  discardDraftBtn: {
    backgroundColor: '#1E293B',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },

  widgetCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 12,
  },
  widgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  widgetTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  widgetHighlight: { color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' },
  progressTrack: {
    height: 6,
    backgroundColor: '#1E293B',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: { height: '100%', backgroundColor: '#00ff00', borderRadius: 3 },
  weekDaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayCol: { alignItems: 'center', gap: 6 },
  dayDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  dayDotActive: { backgroundColor: '#00ff00', borderColor: '#00ff00' },
  dayLabelText: { color: '#64748B', fontSize: 11, fontWeight: 'bold' },
  dayLabelTextActive: { color: '#00ff00' },

  bodyWeightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  bodyWeightLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bodyWeightIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bodyWeightValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  bodyWeightValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  deltaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  deltaBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  bodyWeightEmpty: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  bodyWeightRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bodyWeightDate: {
    color: '#64748B',
    fontSize: 11,
  },

  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  seeAllText: { color: '#00ff00', fontSize: 13, fontWeight: 'bold' },

  latestCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  latestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  latestRoutineName: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  latestDate: { color: '#64748B', fontSize: 12, marginTop: 2 },
  repeatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#00ff00',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  repeatBtnText: { color: '#000000', fontWeight: 'bold', fontSize: 12 },
  divider: { height: 1, backgroundColor: '#1E293B', marginVertical: 12 },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  metricItem: { alignItems: 'center' },
  metricLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  metricValue: { color: '#00ff00', fontSize: 15, fontWeight: 'bold' },

  emptyCard: {
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 20,
  },
  emptyText: { color: '#64748B', textAlign: 'center', fontSize: 13 },

  routineStartCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  routineStartName: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  routineStartCount: { color: '#64748B', fontSize: 12, marginTop: 2 },
  playIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#00ff00',
    justifyContent: 'center',
    alignItems: 'center',
  },

  createRoutinePrompt: {
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
    borderStyle: 'dashed',
  },
  createPromptText: { color: '#00ff00', fontSize: 14, fontWeight: 'bold' },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
