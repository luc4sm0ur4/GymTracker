import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService } from '../src/services/localDbService';

export default function CreateRoutineScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Atenção', 'Por favor, informe o nome do treino.');
      return;
    }

    try {
      localDbService.createRoutine(name.trim(), description.trim());
      Alert.alert('Sucesso', 'Treino criado com sucesso!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Erro ao criar treino:', error);
      Alert.alert('Erro ao Salvar', message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={32} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Novo Treino</Text>
        <TouchableOpacity onPress={handleSave}>
          <Text style={styles.saveText}>Salvar</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>NOME DO TREINO</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Treino A - Peito e Tríceps"
          placeholderTextColor="#555555"
          value={name}
          onChangeText={setName}
        />

        <Text style={[styles.label, { marginTop: 24 }]}>DESCRIÇÃO (OPCIONAL)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Ex: Foco em hipertrofia com descanso de 60s"
          placeholderTextColor="#555555"
          multiline
          numberOfLines={3}
          value={description}
          onChangeText={setDescription}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Criar Treino</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#121212',
    borderBottomWidth: 1,
    borderColor: '#1E1E1E',
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  saveText: { color: '#00ff00', fontSize: 16, fontWeight: 'bold' },
  content: { padding: 20 },
  label: { color: '#888888', fontSize: 12, fontWeight: 'bold', marginBottom: 8 },
  input: {
    backgroundColor: '#121212',
    color: '#FFFFFF',
    fontSize: 16,
    borderRadius: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E1E1E',
  },
  textArea: { height: 90, textAlignVertical: 'top' },
  saveButton: {
    backgroundColor: '#00ff00',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
  },
  saveButtonText: { color: '#000000', fontSize: 18, fontWeight: 'bold' },
});
