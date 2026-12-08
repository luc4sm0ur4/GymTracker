import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Exercise, localDbService } from '../services/localDbService';
import { MuscleGroupIcon } from './MuscleGroupIcon';
import { ExerciseMediaPreview } from './ExerciseMediaPreview';

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  onClose: () => void;
  onGifUpdated?: () => void;
}

type DetailTab = 'overview' | 'instructions' | 'gif';

export function ExerciseDetailModal({
  exercise,
  onClose,
  onGifUpdated,
}: ExerciseDetailModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [contentFit, setContentFit] = useState<'contain' | 'cover'>('contain');
  const [gifInput, setGifInput] = useState('');
  const [currentGifUrl, setCurrentGifUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!exercise) return;
    setActiveTab('overview');
    setContentFit('contain');
    const latest = localDbService.getExerciseById(exercise.id);
    const savedUrl = latest?.gif_url ?? exercise.gif_url ?? null;
    setCurrentGifUrl(savedUrl);
    setGifInput(savedUrl || '');
  }, [exercise]);

  if (!exercise) return null;

  const handleSaveGif = () => {
    const trimmed = gifInput.trim();
    const ok = localDbService.updateExerciseGif(exercise.id, trimmed || null);
    if (ok) {
      setCurrentGifUrl(trimmed || null);
      onGifUpdated?.();
      Alert.alert(
        'GIF Atualizado',
        trimmed
          ? 'O GIF personalizado foi vinculado a este exercício.'
          : 'GIF personalizado removido. Animação padrão do catálogo restaurada.'
      );
    } else {
      Alert.alert('Erro', 'Não foi possível salvar o link do GIF.');
    }
  };

  return (
    <Modal
      visible={!!exercise}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.topStage}>
          <ExerciseMediaPreview
            exerciseId={exercise.id}
            exerciseName={exercise.name}
            category={exercise.category}
            gifUrl={currentGifUrl}
            variant="stage"
            contentFit={contentFit}
          />

          <View style={styles.topControls}>
            <TouchableOpacity style={styles.circleBtn} onPress={onClose}>
              <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.circleBtn}
              onPress={() => setActiveTab('gif')}
            >
              <Ionicons
                name={currentGifUrl ? 'film' : 'link-outline'}
                size={20}
                color={currentGifUrl ? '#00ff00' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.zoomBtn}
            onPress={() =>
              setContentFit((prev) => (prev === 'contain' ? 'cover' : 'contain'))
            }
          >
            <Ionicons
              name={contentFit === 'contain' ? 'scan-outline' : 'contract-outline'}
              size={18}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSheet}>
          <View style={styles.dragHandle} />

          <View style={styles.badgesRow}>
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeText}>{exercise.category.toUpperCase()}</Text>
            </View>

            {!!exercise.equipment && (
              <View style={styles.equipBadge}>
                <Text style={styles.equipBadgeText}>
                  {exercise.equipment.toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.title}>{exercise.name}</Text>

          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'overview' && styles.tabBtnActive]}
              onPress={() => setActiveTab('overview')}
            >
              <Text
                style={[styles.tabText, activeTab === 'overview' && styles.tabTextActive]}
              >
                VISÃO GERAL
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'instructions' && styles.tabBtnActive]}
              onPress={() => setActiveTab('instructions')}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === 'instructions' && styles.tabTextActive,
                ]}
              >
                INSTRUÇÕES
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'gif' && styles.tabBtnActive]}
              onPress={() => setActiveTab('gif')}
            >
              <Text style={[styles.tabText, activeTab === 'gif' && styles.tabTextActive]}>
                GIF
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.tabContent}
          >
            {activeTab === 'overview' && (
              <View>
                <Text style={styles.sectionHeader}>MÚSCULOS</Text>

                <View style={styles.muscleCard}>
                  <MuscleGroupIcon category={exercise.category} size={50} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.musclePrimaryTitle}>{exercise.category}</Text>
                    <Text style={styles.muscleTargetSubtitle}>
                      {exercise.target_muscle || exercise.category}
                    </Text>
                  </View>
                  <View style={styles.primaryTag}>
                    <Text style={styles.primaryTagText}>PRIMÁRIO</Text>
                  </View>
                </View>

                <Text style={[styles.sectionHeader, { marginTop: 18 }]}>RESUMO</Text>
                <Text style={styles.summaryText}>
                  {exercise.instructions && exercise.instructions.trim().length > 0
                    ? exercise.instructions
                    : 'Execute o movimento com amplitude completa e controle na fase excêntrica.'}
                </Text>
              </View>
            )}

            {activeTab === 'instructions' && (
              <View style={styles.instructionsCard}>
                <Text style={styles.instructionsText}>
                  {exercise.instructions && exercise.instructions.trim().length > 0
                    ? exercise.instructions
                    : '1. Posicione-se com postura estável e escápulas encaixadas.\n2. Execute a fase concêntrica com controle.\n3. Retorne devagar mantendo tensão no músculo alvo.'}
                </Text>
              </View>
            )}

            {activeTab === 'gif' && (
              <View>
                <Text style={styles.sectionHeader}>GIF PERSONALIZADO (OPCIONAL)</Text>
                <Text style={styles.gifHelperText}>
                  Este exercício já utiliza a animação embutida do aplicativo. Caso queira
                  substituir por uma URL externa, cole o link abaixo:
                </Text>

                <TextInput
                  style={styles.gifInput}
                  placeholder="https://exemplo.com/exercicio.gif"
                  placeholderTextColor="#64748B"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={gifInput}
                  onChangeText={setGifInput}
                />

                <View style={styles.gifActionsRow}>
                  {Boolean(currentGifUrl) && (
                    <TouchableOpacity
                      style={styles.clearGifBtn}
                      onPress={() => {
                        setGifInput('');
                        localDbService.updateExerciseGif(exercise.id, null);
                        setCurrentGifUrl(null);
                        onGifUpdated?.();
                      }}
                    >
                      <Text style={styles.clearGifText}>Restaurar Padrão</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity style={styles.saveGifBtn} onPress={handleSaveGif}>
                    <Ionicons name="checkmark" size={18} color="#000000" />
                    <Text style={styles.saveGifText}>Salvar URL</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  topStage: {
    height: '44%',
    backgroundColor: '#FFFFFF',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topControls: {
    position: 'absolute',
    top: 48,
    left: 18,
    right: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#121824',
    justifyContent: 'center',
    alignItems: 'center',
  },
  zoomBtn: {
    position: 'absolute',
    bottom: 18,
    right: 18,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(18, 24, 36, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  bottomSheet: {
    flex: 1,
    backgroundColor: '#0B0E14',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    marginTop: -16,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1E293B',
    alignSelf: 'center',
    marginBottom: 14,
  },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  catBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  catBadgeText: { color: '#94A3B8', fontSize: 11, fontWeight: 'bold' },
  equipBadge: {
    backgroundColor: '#00ff00',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  equipBadgeText: { color: '#000000', fontSize: 11, fontWeight: 'bold' },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
  },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#121824',
    borderRadius: 24,
    padding: 4,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#1E293B',
  },
  tabText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.4,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },

  tabContent: { paddingBottom: 36 },
  sectionHeader: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  muscleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#121824',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  musclePrimaryTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  muscleTargetSubtitle: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  primaryTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
  },
  primaryTagText: { color: '#94A3B8', fontSize: 10, fontWeight: 'bold' },

  summaryText: { color: '#CBD5E1', fontSize: 13, lineHeight: 20 },
  instructionsCard: {
    backgroundColor: '#121824',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  instructionsText: { color: '#E2E8F0', fontSize: 14, lineHeight: 22 },

  gifHelperText: { color: '#94A3B8', fontSize: 12, lineHeight: 18, marginBottom: 12 },
  gifInput: {
    backgroundColor: '#121824',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
    height: 46,
    color: '#FFFFFF',
    fontSize: 13,
  },
  gifActionsRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  clearGifBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
  },
  clearGifText: { color: '#FF3B30', fontSize: 13, fontWeight: 'bold' },
  saveGifBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#00ff00',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveGifText: { color: '#000000', fontSize: 14, fontWeight: 'bold' },
});