import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, WorkoutSession, SetType } from '../src/services/localDbService';
import { settingsService, WeightUnit } from '../src/services/settingsService';
import { useTranslations } from '../src/i18n/useTranslations';

const SET_TYPE_BADGE: Record<
  Exclude<SetType, 'normal'>,
  { short: string; color: string; bg: string }
> = {
  warmup: { short: 'W', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.16)' },
  dropset: { short: 'D', color: '#A855F7', bg: 'rgba(168, 85, 247, 0.16)' },
  failure: { short: 'F', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.16)' },
};

export default function HistoryScreen() {
  const router = useRouter();
  const { t, language } = useTranslations();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHistory = useCallback(() => {
    try {
      const prefs = settingsService.getSettings();
      setWeightUnit(prefs.weightUnit);

      const data = localDbService.getWorkoutSessions();
      setSessions(data);
    } catch (err) {
      console.error('Erro ao carregar histórico no SQLite:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [fetchHistory])
  );

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString(language === 'en' ? 'en-US' : 'pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculateDurationMinutes = (startIso: string, endIso: string) => {
    const diff = Math.round(
      (new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000
    );
    return diff > 0 ? diff : 1;
  };

  const renderItem = ({ item }: { item: WorkoutSession }) => {
    const totalVolumeKg = item.logs.reduce(
      (acc, l) => acc + l.weight_kg * l.reps_completed,
      0
    );
    const totalVolumeDisplay = settingsService.toDisplayWeight(totalVolumeKg, weightUnit);
    const durationMin = calculateDurationMinutes(item.start_time, item.end_time);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.8}
        onPress={() => router.push(`/workout-history/${item.id}`)}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.routineTitle} numberOfLines={1}>
              {item.routine_name || t.history.completedWorkoutFallback}
            </Text>
            <Text style={styles.dateText}>{formatDate(item.start_time)}</Text>
          </View>

          <View style={styles.cardMetaRight}>
            <Text style={styles.metaPillText}>
              {durationMin} min • {totalVolumeDisplay} {weightUnit}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#64748B" />
          </View>
        </View>

        <View style={styles.divider} />

        {item.logs && item.logs.length > 0 ? (
          item.logs.map((log, index) => {
            const displayWeight = settingsService.toDisplayWeight(log.weight_kg, weightUnit);
            const setType = log.set_type || 'normal';
            const badge = setType !== 'normal' ? SET_TYPE_BADGE[setType] : null;

            return (
              <View key={index} style={styles.logRow}>
                <View style={styles.logLeft}>
                  {badge && (
                    <View style={[styles.typeBadge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.typeBadgeText, { color: badge.color }]}>
                        {badge.short}
                      </Text>
                    </View>
                  )}
                  <Text style={styles.exerciseName} numberOfLines={1}>
                    {log.exercise_name}
                  </Text>
                </View>

                <Text style={styles.logDetails}>
                  {t.history.setPrefix} {log.set_number}:{' '}
                  <Text style={styles.highlight}>
                    {displayWeight} {weightUnit}
                  </Text>{' '}
                  × {log.reps_completed}
                </Text>
              </View>
            );
          })
        ) : (
          <Text style={styles.noLogsText}>{t.history.noLogs}</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>{t.history.headerTitle}</Text>

        <TouchableOpacity onPress={() => router.push('/(tabs)/progress')}>
          <Ionicons name="stats-chart" size={22} color="#00ff00" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={<Text style={styles.emptyText}>{t.history.emptyList}</Text>}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchHistory();
              }}
              tintColor="#00ff00"
              colors={['#00ff00']}
              progressBackgroundColor="#121824"
            />
          }
        />
      )}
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
    paddingTop: 58,
    paddingBottom: 16,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  listContainer: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routineTitle: { fontSize: 16, fontWeight: 'bold', color: '#00ff00' },
  dateText: { fontSize: 12, color: '#64748B', marginTop: 2 },
  cardMetaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaPillText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: 'bold',
    backgroundColor: '#0B0E14',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  divider: { height: 1, backgroundColor: '#1E293B', marginVertical: 12 },
  logRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 5,
    gap: 10,
  },
  logLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  typeBadge: {
    width: 18,
    height: 18,
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  exerciseName: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', flex: 1 },
  logDetails: { color: '#94A3B8', fontSize: 12, textAlign: 'right' },
  highlight: { color: '#00ff00', fontWeight: 'bold' },
  noLogsText: { color: '#64748B', fontStyle: 'italic', fontSize: 12 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 40 },
});
