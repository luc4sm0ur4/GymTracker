import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, WorkoutSession } from '../src/services/localDbService';

export default function HistoryScreen() {
  const router = useRouter();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchHistory = () => {
    try {
      const data = localDbService.getWorkoutSessions();
      setSessions(data);
    } catch (err) {
      console.error("Erro ao carregar histórico no SQLite:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchHistory();
    }, [])
  );

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('pt-BR', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderItem = ({ item }: { item: WorkoutSession }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.routineTitle}>{item.routine_name || 'Treino Concluído'}</Text>
        <Text style={styles.dateText}>{formatDate(item.start_time)}</Text>
      </View>

      <View style={styles.divider} />

      {item.logs && item.logs.length > 0 ? (
        item.logs.map((log, index) => (
          <View key={index} style={styles.logRow}>
            <Text style={styles.exerciseName} numberOfLines={1}>
              {log.exercise_name}
            </Text>
            <Text style={styles.logDetails}>
              Série {log.set_number}: <Text style={styles.highlight}>{log.weight_kg}kg</Text> × {log.reps_completed} reps
            </Text>
          </View>
        ))
      ) : (
        <Text style={styles.noLogsText}>Nenhum registro de carga salvo nesta sessão.</Text>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Cabeçalho com botão para Evolução de Cargas */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={32} color="#FFFFFF" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Histórico de Treinos</Text>
        
        <TouchableOpacity onPress={() => router.push('./progression')}>
          <Ionicons name="stats-chart" size={24} color="#00ff00" />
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
          ListEmptyComponent={<Text style={styles.emptyText}>Nenhum treino concluído ainda.</Text>}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchHistory(); }}
              tintColor="#00ff00"
              colors={['#00ff00']}
              progressBackgroundColor="#121212"
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 60, paddingBottom: 16, backgroundColor: '#121212', borderBottomWidth: 1, borderColor: '#1E1E1E' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  listContainer: { paddingHorizontal: 20, paddingVertical: 20 },
  card: { backgroundColor: '#121212', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#1E1E1E' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routineTitle: { fontSize: 18, fontWeight: 'bold', color: '#00ff00' },
  dateText: { fontSize: 12, color: '#888888' },
  divider: { height: 1, backgroundColor: '#1E1E1E', marginVertical: 12 },
  logRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 6, gap: 12 },
  exerciseName: { color: '#FFFFFF', fontSize: 14, fontWeight: '600', flex: 1 },
  logDetails: { color: '#AAAAAA', fontSize: 13, textAlign: 'right' },
  highlight: { color: '#00ff00', fontWeight: 'bold' },
  noLogsText: { color: '#666666', fontStyle: 'italic', fontSize: 12 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#888888', textAlign: 'center', marginTop: 40 }
});