import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Exercise } from '../services/localDbService';
import { MuscleGroupIcon } from './MuscleGroupIcon';
import { ExerciseMediaPreview } from './ExerciseMediaPreview';

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  onClose: () => void;
  onGifUpdated?: () => void;
}

type DetailTab = 'overview' | 'instructions';

export function ExerciseDetailModal({
  exercise,
  onClose,
}: ExerciseDetailModalProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [contentFit, setContentFit] = useState<'contain' | 'cover'>('contain');

  useEffect(() => {
    if (!exercise) return;
    setActiveTab('overview');
    setContentFit('contain');
  }, [exercise]);

  if (!exercise) return null;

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
            variant="stage"
            contentFit={contentFit}
          />

          <View style={styles.topControls}>
            <TouchableOpacity style={styles.circleBtn} onPress={onClose}>
              <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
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
});