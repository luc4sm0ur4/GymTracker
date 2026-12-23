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
import { translateCategory } from '../src/i18n/translations';
import { useTranslations } from '../src/i18n/useTranslations';

const CATEGORIES: string[] = [
  'Peito',
  'Costas',
  'Pernas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Abdômen',
  'Cardio',
  'Outro',
];

export default function CreateExerciseScreen() {
  const router = useRouter();
  const { t, language } = useTranslations();
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);

  const handleSave = () => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      Alert.alert(t.common.attentionTitle, t.createExercise.nameRequiredMsg);
      return;
    }

    try {
      localDbService.createExercise(trimmedName, category);
      Alert.alert(t.common.successTitle, t.createExercise.createdMsg, [
        { text: t.common.ok, onPress: () => router.back() },
      ]);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Erro ao salvar exercício:', error);
      Alert.alert(t.createExercise.saveErrorTitle, message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={32} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.createExercise.headerTitle}</Text>
        <TouchableOpacity onPress={handleSave}>
          <Text style={styles.saveText}>{t.common.save}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>{t.createExercise.nameLabel}</Text>
        <TextInput
          style={styles.input}
          placeholder={t.createExercise.namePlaceholder}
          placeholderTextColor="#555555"
          value={name}
          onChangeText={setName}
        />

        <Text style={[styles.label, { marginTop: 24 }]}>{t.createExercise.categoryLabel}</Text>
        <View style={styles.categoryContainer}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryChip, category === cat && styles.categoryChipActive]}
              onPress={() => setCategory(cat)}
            >
              <Text
                style={[styles.categoryText, category === cat && styles.categoryTextActive]}
              >
                {translateCategory(cat, language)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>{t.createExercise.submitBtn}</Text>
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
  categoryContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  categoryChip: {
    backgroundColor: '#121212',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1E1E1E',
  },
  categoryChipActive: { backgroundColor: '#00ff00', borderColor: '#00ff00' },
  categoryText: { color: '#888888', fontSize: 14, fontWeight: '600' },
  categoryTextActive: { color: '#000000', fontWeight: 'bold' },
  saveButton: {
    backgroundColor: '#00ff00',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
  },
  saveButtonText: { color: '#000000', fontSize: 18, fontWeight: 'bold' },
});
