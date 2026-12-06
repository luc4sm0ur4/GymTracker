import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, Exercise } from '../../src/services/localDbService';

export default function AddToRoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const rawId = Array.isArray(id) ? id[0] : id;
  const routineId = parseInt(rawId || '0', 10);

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [existingExerciseIds, setExistingExerciseIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedExerciseIds, setSelectedExerciseIds] = useState<number[]>([]);
  const [targetSets, setTargetSets] = useState('3');
  const [targetReps, setTargetReps] = useState('10');
  const [restTime, setRestTime] = useState('60');

  const loadData = useCallback(() => {
    if (!routineId) return;
    setLoading(true);
    try {
      // Carrega o catálogo completo
      const allExercises = localDbService.getExercises();
      setExercises(allExercises);

      // Carrega exercícios que já pertencem à rotina
      const currentRoutine = localDbService.getRoutineById(routineId);
      if (currentRoutine) {
        const addedIds = currentRoutine.exercises.map((e) => e.exercise_id);
        setExistingExerciseIds(addedIds);
      }
    } catch (error) {
      console.error("Erro ao carregar exercícios:", error);
      Alert.alert("Erro", "Não foi possível carregar a lista de exercícios.");
    } finally {
      setLoading(false);
    }
  }, [routineId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const toggleSelectExercise = (exerciseId: number) => {
    // Impede seleção de exercício já cadastrado
    if (existingExerciseIds.includes(exerciseId)) return;

    setSelectedExerciseIds((prev) =>
      prev.includes(exerciseId)
        ? prev.filter((item) => item !== exerciseId)
        : [...prev, exerciseId]
    );
  };

  const handleAddBatch = () => {
    if (selectedExerciseIds.length === 0) {
      Alert.alert("Atenção", "Selecione ao menos um exercício novo da lista.");
      return;
    }

    try {
      const sets = parseInt(targetSets, 10) || 3;
      const reps = targetReps || '10';
      const rest = parseInt(restTime, 10) || 60;

      for (const exerciseId of selectedExerciseIds) {
        localDbService.addExerciseToRoutine(routineId, exerciseId, sets, reps, rest);
      }

      const totalAdded = selectedExerciseIds.length;
      Alert.alert(
        "Sucesso! 🎉",
        `${totalAdded} ${totalAdded === 1 ? 'exercício adicionado' : 'exercícios adicionados'} à rotina.`,
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (error) {
      console.error("Erro ao vincular exercícios em lote:", error);
      Alert.alert("Erro", "Não foi possível vincular os exercícios à rotina.");
    }
  };

  const renderItem = ({ item }: { item: Exercise }) => {
    const isAlreadyAdded = existingExerciseIds.includes(item.id);
    const isSelected = selectedExerciseIds.includes(item.id);

    return (
      <TouchableOpacity
        style={[
          styles.card,
          isSelected && styles.cardSelected,
          isAlreadyAdded && styles.cardDisabled,
        ]}
        onPress={() => toggleSelectExercise(item.id)}
        disabled={isAlreadyAdded}
        activeOpacity={0.7}
      >
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[styles.exerciseName, isAlreadyAdded && styles.textDisabled]}>
              {item.name}
            </Text>
            {isAlreadyAdded && (
              <View style={styles.badgeAlreadyAdded}>
                <Text style={styles.badgeText}>Já no treino</Text>
              </View>
            )}
          </View>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>

        <Ionicons
          name={isAlreadyAdded ? "checkmark-circle" : isSelected ? "checkbox" : "square-outline"}
          size={24}
          color={isAlreadyAdded ? "#334155" : isSelected ? "#00ff00" : "#64748B"}
        />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={28} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Adicionar Exercícios</Text>
        <TouchableOpacity onPress={handleAddBatch} disabled={selectedExerciseIds.length === 0}>
          <Text style={[styles.saveText, selectedExerciseIds.length === 0 && styles.saveTextDisabled]}>
            {selectedExerciseIds.length > 0 ? `Salvar (${selectedExerciseIds.length})` : 'Salvar'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.configBar}>
        <View style={styles.configItem}>
          <Text style={styles.configLabel}>SÉRIES</Text>
          <TextInput
            style={styles.configInput}
            keyboardType="numeric"
            value={targetSets}
            onChangeText={setTargetSets}
          />
        </View>

        <View style={styles.configItem}>
          <Text style={styles.configLabel}>REPETIÇÕES</Text>
          <TextInput
            style={styles.configInput}
            value={targetReps}
            onChangeText={setTargetReps}
          />
        </View>

        <View style={styles.configItem}>
          <Text style={styles.configLabel}>DESCANSO (S)</Text>
          <TextInput
            style={styles.configInput}
            keyboardType="numeric"
            value={restTime}
            onChangeText={setRestTime}
          />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : (
        <FlatList
          data={exercises}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 56, paddingBottom: 16, backgroundColor: '#121824', borderBottomWidth: 1, borderColor: '#1E293B' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  saveText: { color: '#00ff00', fontSize: 15, fontWeight: 'bold' },
  saveTextDisabled: { color: '#475569' },
  configBar: { flexDirection: 'row', justifyContent: 'space-around', padding: 16, backgroundColor: '#121824', borderBottomWidth: 1, borderColor: '#1E293B' },
  configItem: { alignItems: 'center', width: '30%' },
  configLabel: { color: '#64748B', fontSize: 11, fontWeight: 'bold', marginBottom: 4 },
  configInput: { backgroundColor: '#1E293B', color: '#FFFFFF', textAlign: 'center', borderRadius: 8, padding: 8, width: '100%', fontSize: 15, borderWidth: 1, borderColor: '#334155' },
  listContainer: { padding: 16 },
  card: { backgroundColor: '#121824', padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#1E293B', flexDirection: 'row', alignItems: 'center' },
  cardSelected: { borderColor: '#00ff00', backgroundColor: '#0A290A' },
  cardDisabled: { opacity: 0.5, backgroundColor: '#0B0E14' },
  exerciseName: { fontSize: 15, fontWeight: 'bold', color: '#FFFFFF' },
  textDisabled: { color: '#64748B' },
  categoryText: { color: '#64748B', fontSize: 12, marginTop: 2 },
  badgeAlreadyAdded: { backgroundColor: '#1E293B', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: '#334155' },
  badgeText: { color: '#94A3B8', fontSize: 10, fontWeight: 'bold' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});