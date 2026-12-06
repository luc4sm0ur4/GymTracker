import { useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl, TextInput, Modal, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, Exercise } from '../../src/services/localDbService';

const CATEGORIES = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Braços', 'Abdômen', 'Cardio', 'Geral'];

export default function ExercisesTabScreen() {
  const router = useRouter();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Estados do Modal de Edição
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');

  const fetchExercises = useCallback(() => {
    try {
      const data = localDbService.getExercises();
      setExercises(data);
    } catch (err) {
      console.error("Erro ao carregar exercícios:", err);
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

  // Filtro de pesquisa em tempo real
  const filteredExercises = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return exercises;
    return exercises.filter(
      (ex) => ex.name.toLowerCase().includes(query) || ex.category.toLowerCase().includes(query)
    );
  }, [exercises, searchQuery]);

  // Abre Modal de Edição
  const handleOpenEdit = (item: Exercise) => {
    setEditingExercise(item);
    setEditName(item.name);
    setEditCategory(item.category);
  };

  // Salva alterações do Exercício
  const handleSaveEdit = () => {
    if (!editingExercise) return;
    if (!editName.trim()) {
      Alert.alert("Atenção", "O nome do exercício não pode ficar em branco.");
      return;
    }

    const success = localDbService.updateExercise(editingExercise.id, editName, editCategory);
    if (success) {
      setEditingExercise(null);
      fetchExercises();
    } else {
      Alert.alert("Erro", "Não foi possível atualizar o exercício.");
    }
  };

  // Confirmação de Exclusão
  const handleDelete = (item: Exercise) => {
    Alert.alert(
      "Excluir Exercício",
      `Tem certeza que deseja apagar "${item.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () => {
            const result = localDbService.deleteExercise(item.id);
            if (result.success) {
              fetchExercises();
            } else {
              Alert.alert("Atenção", result.message || "Erro ao excluir.");
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }: { item: Exercise }) => (
    <View style={styles.card}>
      <View style={styles.cardInfo}>
        <Text style={styles.exerciseName}>{item.name}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.category}</Text>
        </View>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => handleOpenEdit(item)}>
          <Ionicons name="pencil-outline" size={18} color="#38BDF8" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(item)}>
          <Ionicons name="trash-outline" size={18} color="#FF3B30" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Catálogo de Exercícios</Text>
      </View>

      {/* Barra de Pesquisa */}
      <View style={styles.searchSection}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por nome ou categoria..."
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
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#00ff00" style={styles.loader} />
      ) : (
        <FlatList
          data={filteredExercises}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {searchQuery ? "Nenhum exercício encontrado." : "Nenhum exercício cadastrado."}
            </Text>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchExercises(); }}
              tintColor="#00ff00"
              colors={['#00ff00']}
              progressBackgroundColor="#121824"
            />
          }
        />
      )}

      {/* Botão Flutuante de Adição */}
      <TouchableOpacity style={styles.fab} onPress={() => router.push('/create-exercise')}>
        <Ionicons name="add" size={32} color="#000000" />
      </TouchableOpacity>

      {/* Modal de Edição de Exercício */}
      <Modal
        visible={!!editingExercise}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setEditingExercise(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Editar Exercício</Text>
              <TouchableOpacity onPress={() => setEditingExercise(null)}>
                <Ionicons name="close" size={24} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>NOME DO EXERCÍCIO</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              placeholder="Ex: Supino Reto"
              placeholderTextColor="#64748B"
            />

            <Text style={styles.inputLabel}>CATEGORIA</Text>
            <View style={styles.categoryWrap}>
              {CATEGORIES.map((cat) => {
                const isSelected = editCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                    onPress={() => setEditCategory(cat)}
                  >
                    <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditingExercise(null)}>
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveEdit}>
                <Text style={styles.saveBtnText}>Salvar</Text>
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
  header: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 12, backgroundColor: '#121824', borderBottomWidth: 1, borderColor: '#1E293B' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },

  searchSection: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: '#0F172A', borderBottomWidth: 1, borderColor: '#1E293B' },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#121824', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#1E293B', gap: 8, height: 42 },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 13 },

  listContainer: { padding: 20, paddingBottom: 100 },
  card: { backgroundColor: '#121824', padding: 14, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#1E293B', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardInfo: { flex: 1 },
  exerciseName: { fontSize: 15, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 6 },
  badge: { backgroundColor: '#1E293B', paddingVertical: 3, paddingHorizontal: 8, borderRadius: 6, alignSelf: 'flex-start' },
  badgeText: { color: '#00ff00', fontSize: 11, fontWeight: 'bold' },

  cardActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 8, backgroundColor: '#1E293B', borderRadius: 8, borderWidth: 1, borderColor: '#334155' },

  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: '#64748B', textAlign: 'center', marginTop: 40, fontSize: 13 },
  fab: { position: 'absolute', bottom: 24, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#00ff00', justifyContent: 'center', alignItems: 'center', elevation: 5 },

  // Estilos do Modal de Edição
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#121824', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#1E293B' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  inputLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5, marginBottom: 6, marginTop: 10 },
  modalInput: { backgroundColor: '#0F172A', borderRadius: 8, height: 44, paddingHorizontal: 12, color: '#FFFFFF', fontSize: 14, borderWidth: 1, borderColor: '#1E293B' },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, marginBottom: 20 },
  categoryChip: { backgroundColor: '#0F172A', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#1E293B' },
  categoryChipActive: { backgroundColor: '#00ff00', borderColor: '#00ff00' },
  categoryChipText: { color: '#94A3B8', fontSize: 12, fontWeight: 'bold' },
  categoryChipTextActive: { color: '#000000' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  cancelBtn: { flex: 1, paddingVertical: 12, backgroundColor: '#1E293B', borderRadius: 8, alignItems: 'center' },
  cancelBtnText: { color: '#94A3B8', fontWeight: 'bold', fontSize: 13 },
  saveBtn: { flex: 1, paddingVertical: 12, backgroundColor: '#00ff00', borderRadius: 8, alignItems: 'center' },
  saveBtnText: { color: '#000000', fontWeight: 'bold', fontSize: 13 }
});