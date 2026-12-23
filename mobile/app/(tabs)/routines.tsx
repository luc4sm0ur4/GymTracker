import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, Routine } from '../../src/services/localDbService';
import { useTranslations } from '../../src/i18n/useTranslations';

export default function RoutinesTabScreen() {
  const router = useRouter();
  const { t } = useTranslations();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRoutines = useCallback(() => {
    try {
      const data = localDbService.getRoutines();
      setRoutines(data);
    } catch (err) {
      console.error('Erro ao carregar rotinas:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchRoutines();
    }, [fetchRoutines])
  );

  const handleDeleteRoutine = (id: number, name: string) => {
    Alert.alert(t.routines.deleteTitle, t.routines.deleteMsg(name), [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.common.delete,
        style: 'destructive',
        onPress: () => {
          localDbService.deleteRoutine(id);
          fetchRoutines();
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Routine }) => (
    <View style={styles.card}>
      {/* Cabeçalho do Card */}
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.routineTitle}>{item.name}</Text>
          {item.description ? (
            <Text style={styles.routineDesc}>{item.description}</Text>
          ) : null}
        </View>

        <TouchableOpacity
          onPress={() => handleDeleteRoutine(item.id, item.name)}
          style={styles.trashBtn}
        >
          <Ionicons name="trash-outline" size={18} color="#FF3B30" />
        </TouchableOpacity>
      </View>

      <View style={styles.divider} />

      {/* Corpo Minimalista: Lista Clean de Exercícios */}
      <View style={styles.cardBody}>
        {item.exercises && item.exercises.length > 0 ? (
          <View style={styles.exercisePreviewContainer}>
            {item.exercises.map((ex) => (
              <View key={ex.id} style={styles.previewRow}>
                <Ionicons name="ellipse" size={6} color="#00ff00" />
                <Text style={styles.previewName}>{ex.exercise_details?.name}</Text>
                <Text style={styles.previewMeta}>
                  {ex.target_sets}x{ex.target_reps}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyExercisesText}>{t.routines.emptyExercises}</Text>
        )}

        {/* Linha de Botões */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.addExBtn}
            onPress={() => router.push(`/add-to-routine/${item.id}`)}
          >
            <Ionicons name="add" size={18} color="#00ff00" />
            <Text style={styles.addExBtnText}>{t.routines.exercisesBtn}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.startBtn}
            onPress={() => router.push(`/workout/${item.id}`)}
          >
            <Ionicons name="play" size={15} color="#000000" />
            <Text style={styles.startBtnText}>{t.routines.startBtn}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.routines.headerTitle}</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : (
        <FlatList
          data={routines}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={<Text style={styles.emptyText}>{t.routines.emptyList}</Text>}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchRoutines();
              }}
              tintColor="#00ff00"
              colors={['#00ff00']}
              progressBackgroundColor="#121824"
            />
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => router.push('/create-routine')}>
        <Ionicons name="add" size={32} color="#000000" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  listContainer: { padding: 20, paddingBottom: 100 },

  card: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routineTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  routineDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },
  trashBtn: { padding: 4 },
  divider: { height: 1, backgroundColor: '#1E293B', marginVertical: 12 },

  cardBody: { flexDirection: 'column' },

  // Lista de Resumo Clean
  exercisePreviewContainer: { marginBottom: 16, gap: 8, paddingHorizontal: 4 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewName: { color: '#E2E8F0', fontSize: 14, fontWeight: '500', flex: 1 },
  previewMeta: { color: '#64748B', fontSize: 13, fontWeight: '600' },
  emptyExercisesText: {
    color: '#64748B',
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 14,
  },

  // Botões de Ação
  actionRow: { flexDirection: 'row', gap: 10 },
  addExBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#1E293B',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  addExBtnText: { color: '#00ff00', fontSize: 13, fontWeight: 'bold' },
  startBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#00ff00',
    paddingVertical: 10,
    borderRadius: 8,
  },
  startBtnText: { color: '#000000', fontSize: 13, fontWeight: 'bold' },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 40 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#00ff00',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
  },
});
