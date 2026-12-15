import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppSettings, DEFAULT_SETTINGS } from '../../services/settingsService';
import { getTranslations } from '../../i18n/translations';

const REST_PRESETS = [30, 45, 60, 90, 120, 180];
const WEEKLY_GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

export type DetailModalType = 'profile' | 'workout' | 'alerts' | 'appearance' | 'about' | null;

interface SettingsDetailModalsProps {
  activeModal: DetailModalType;
  settings: AppSettings;
  catalogStats: { exercises: number; routines: number };
  formatRestDuration: (seconds: number) => string;
  onClose: () => void;
  onUpdateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  onTestAlerts: () => void;
}

export function SettingsDetailModals({
  activeModal,
  settings,
  catalogStats,
  formatRestDuration,
  onClose,
  onUpdateSetting,
  onTestAlerts,
}: SettingsDetailModalsProps) {
  const [nameDraft, setNameDraft] = useState(settings.athleteName);
  const t = getTranslations(settings.language);

  useEffect(() => {
    if (activeModal === 'profile') {
      setNameDraft(settings.athleteName);
    }
  }, [activeModal, settings.athleteName]);

  const handleSaveAthleteName = () => {
    const trimmed = nameDraft.trim() || DEFAULT_SETTINGS.athleteName;
    onUpdateSetting('athleteName', trimmed);
    onClose();
  };

  return (
    <>
      {/* MODAL: PERFIL E META SEMANAL */}
      <Modal
        visible={activeModal === 'profile'}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.modals.athleteProfile}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel={t.modals.closeModalA11y}
                onPress={onClose}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>{t.modals.displayName}</Text>
            <TextInput
              style={styles.modalInput}
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder={t.modals.namePlaceholder}
              placeholderTextColor="#64748B"
              accessibilityLabel={t.modals.displayName}
            />

            <Text style={[styles.modalLabel, { marginTop: 16 }]}>
              {t.modals.weeklyWorkoutGoal(settings.weeklyGoal)}
            </Text>
            <View style={styles.goalRow}>
              {WEEKLY_GOAL_OPTIONS.map((days) => {
                const active = settings.weeklyGoal === days;
                return (
                  <TouchableOpacity
                    key={days}
                    accessibilityRole="button"
                    accessibilityLabel={`${days}×`}
                    accessibilityState={{ selected: active }}
                    style={[styles.goalChip, active && styles.goalChipActive]}
                    onPress={() => onUpdateSetting('weeklyGoal', days)}
                  >
                    <Text style={[styles.goalChipText, active && styles.goalChipTextActive]}>
                      {days}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              accessibilityRole="button"
              accessibilityLabel={t.modals.saveProfile}
              onPress={handleSaveAthleteName}
            >
              <Text style={styles.primaryModalBtnText}>{t.modals.saveProfile}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: CONFIGURAÇÕES DE TREINO */}
      <Modal
        visible={activeModal === 'workout'}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.modals.workoutPreferences}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel={t.modals.closeModalA11y}
                onPress={onClose}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>{t.modals.defaultRestBetweenSets}</Text>
            <View style={styles.presetsWrap}>
              {REST_PRESETS.map((secs) => {
                const active = settings.defaultRestSeconds === secs;
                const formatted = formatRestDuration(secs);
                return (
                  <TouchableOpacity
                    key={secs}
                    accessibilityRole="button"
                    accessibilityLabel={formatted}
                    accessibilityState={{ selected: active }}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                    onPress={() => onUpdateSetting('defaultRestSeconds', secs)}
                  >
                    <Text
                      style={[styles.presetChipText, active && styles.presetChipTextActive]}
                    >
                      {formatted}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalDivider} />

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.switchTitle}>{t.modals.autoStartRest}</Text>
                <Text style={styles.switchSub}>{t.modals.autoStartRestSub}</Text>
              </View>
              <Switch
                accessibilityLabel={t.modals.autoStartRest}
                value={settings.autoStartRestTimer}
                onValueChange={(val) => onUpdateSetting('autoStartRestTimer', val)}
                trackColor={{ false: '#1E293B', true: '#166534' }}
                thumbColor={settings.autoStartRestTimer ? '#00ff00' : '#64748B'}
              />
            </View>

            <View style={styles.modalDivider} />

            <Text style={styles.modalLabel}>
              {t.modals.weeklyWorkoutGoal(settings.weeklyGoal)}
            </Text>
            <View style={styles.goalRow}>
              {WEEKLY_GOAL_OPTIONS.map((days) => {
                const active = settings.weeklyGoal === days;
                return (
                  <TouchableOpacity
                    key={days}
                    accessibilityRole="button"
                    accessibilityLabel={`${days}×`}
                    accessibilityState={{ selected: active }}
                    style={[styles.goalChip, active && styles.goalChipActive]}
                    onPress={() => onUpdateSetting('weeklyGoal', days)}
                  >
                    <Text style={[styles.goalChipText, active && styles.goalChipTextActive]}>
                      {days}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              accessibilityRole="button"
              accessibilityLabel={t.modals.done}
              onPress={onClose}
            >
              <Text style={styles.primaryModalBtnText}>{t.modals.done}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: ALERTAS DO TEMPORIZADOR */}
      <Modal
        visible={activeModal === 'alerts'}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.modals.timerAlertsTitle}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel={t.modals.closeModalA11y}
                onPress={onClose}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.switchTitle}>{t.modals.beepSound}</Text>
                <Text style={styles.switchSub}>{t.modals.beepSoundSub}</Text>
              </View>
              <Switch
                accessibilityLabel={t.modals.beepSound}
                value={settings.soundAlertEnabled}
                onValueChange={(val) => onUpdateSetting('soundAlertEnabled', val)}
                trackColor={{ false: '#1E293B', true: '#166534' }}
                thumbColor={settings.soundAlertEnabled ? '#00ff00' : '#64748B'}
              />
            </View>

            <View style={styles.modalDivider} />

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.switchTitle}>{t.modals.hapticVibration}</Text>
                <Text style={styles.switchSub}>{t.modals.hapticVibrationSub}</Text>
              </View>
              <Switch
                accessibilityLabel={t.modals.hapticVibration}
                value={settings.vibrationAlertEnabled}
                onValueChange={(val) => onUpdateSetting('vibrationAlertEnabled', val)}
                trackColor={{ false: '#1E293B', true: '#166534' }}
                thumbColor={settings.vibrationAlertEnabled ? '#00ff00' : '#64748B'}
              />
            </View>

            <TouchableOpacity
              style={styles.secondaryModalBtn}
              accessibilityRole="button"
              accessibilityLabel={t.modals.testAlertNow}
              onPress={onTestAlerts}
            >
              <Ionicons name="notifications-outline" size={17} color="#38BDF8" />
              <Text style={styles.secondaryModalBtnText}>{t.modals.testAlertNow}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              accessibilityRole="button"
              accessibilityLabel={t.modals.done}
              onPress={onClose}
            >
              <Text style={styles.primaryModalBtnText}>{t.modals.done}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: APARÊNCIA E INÍCIO */}
      <Modal
        visible={activeModal === 'appearance'}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.modals.appearanceTitle}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel={t.modals.closeModalA11y}
                onPress={onClose}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.infoPanel}>
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>{t.modals.visualTheme}</Text>
                <Text style={styles.infoPanelVal}>OLED Dark (#0B0E14)</Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>{t.modals.accentColor}</Text>
                <Text style={[styles.infoPanelVal, { color: '#00ff00' }]}>
                  {t.modals.accentColorVal}
                </Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>{t.modals.exerciseAnimations}</Text>
                <Text style={styles.infoPanelVal}>{t.modals.exerciseAnimationsVal}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              accessibilityRole="button"
              accessibilityLabel={t.modals.close}
              onPress={onClose}
            >
              <Text style={styles.primaryModalBtnText}>{t.modals.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: SOBRE E ATUALIZAÇÕES */}
      <Modal
        visible={activeModal === 'about'}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.modals.aboutTitle}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                accessibilityRole="button"
                accessibilityLabel={t.modals.closeModalA11y}
                onPress={onClose}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.infoPanel}>
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>{t.modals.version}</Text>
                <Text style={styles.infoPanelVal}>1.0.0 PRO</Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>{t.modals.architecture}</Text>
                <Text style={styles.infoPanelVal}>{t.modals.architectureVal}</Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>{t.modals.embeddedCatalog}</Text>
                <Text style={styles.infoPanelVal}>
                  {t.modals.exercisesCount(catalogStats.exercises)}
                </Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>{t.modals.savedRoutines}</Text>
                <Text style={styles.infoPanelVal}>
                  {t.modals.routinesCount(catalogStats.routines)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              accessibilityRole="button"
              accessibilityLabel={t.modals.close}
              onPress={onClose}
            >
              <Text style={styles.primaryModalBtnText}>{t.modals.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#121824',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    borderTopWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalCloseBtn: {
    backgroundColor: '#1E293B',
    padding: 6,
    borderRadius: 10,
  },
  modalLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#0B0E14',
    color: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#1E293B',
    marginVertical: 14,
  },
  presetsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    backgroundColor: '#0B0E14',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  presetChipActive: {
    backgroundColor: '#1E293B',
    borderColor: '#00ff00',
  },
  presetChipText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: 'bold',
  },
  presetChipTextActive: {
    color: '#00ff00',
  },
  goalRow: {
    flexDirection: 'row',
    gap: 6,
  },
  goalChip: {
    flex: 1,
    backgroundColor: '#0B0E14',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  goalChipActive: {
    backgroundColor: '#1E293B',
    borderColor: '#00ff00',
  },
  goalChipText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: 'bold',
  },
  goalChipTextActive: {
    color: '#00ff00',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  switchSub: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  infoPanel: {
    backgroundColor: '#0B0E14',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  infoPanelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoPanelKey: {
    color: '#94A3B8',
    fontSize: 13,
  },
  infoPanelVal: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  secondaryModalBtn: {
    marginTop: 16,
    backgroundColor: '#0B0E14',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  secondaryModalBtnText: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: 'bold',
  },
  primaryModalBtn: {
    marginTop: 16,
    backgroundColor: '#00ff00',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryModalBtnText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
