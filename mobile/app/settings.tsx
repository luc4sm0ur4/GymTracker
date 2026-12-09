import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Switch,
  Vibration,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import {
  settingsService,
  AppSettings,
  DEFAULT_SETTINGS,
  ONE_RM_FORMULAS,
  WeightUnit,
  OneRmFormula,
} from '../src/services/settingsService';
import { localDbService } from '../src/services/localDbService';

const ALERT_SOUND_URL = 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';
const REST_PRESETS = [30, 45, 60, 90, 120, 180];
const WEEKLY_GOAL_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

type ActiveModalType =
  | 'profile'
  | 'workout'
  | 'alerts'
  | 'unit'
  | 'formula'
  | 'appearance'
  | 'about'
  | null;

const UNIT_OPTIONS: { id: WeightUnit; label: string; sub: string }[] = [
  { id: 'kg', label: 'kg', sub: 'Quilogramas' },
  { id: 'lb', label: 'lb', sub: 'Libras' },
];

const formatRestDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function SettingsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [nameDraft, setNameDraft] = useState(DEFAULT_SETTINGS.athleteName);
  const [catalogStats, setCatalogStats] = useState({ exercises: 201, routines: 0 });

  const loadSettingsData = useCallback(() => {
    const current = settingsService.getSettings();
    setSettings(current);
    setNameDraft(current.athleteName);

    try {
      const exercisesCount = localDbService.getExercises().length;
      const routinesCount =
        typeof (localDbService as any).getRoutines === 'function'
          ? (localDbService as any).getRoutines().length
          : 0;
      setCatalogStats({ exercises: exercisesCount, routines: routinesCount });
    } catch {
      // mantém valores padrão caso o banco ainda esteja inicializando
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSettingsData();
    }, [loadSettingsData])
  );

  const handleUpdateSetting = <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    const updated = settingsService.updateSetting(key, value);
    setSettings(updated);
  };

  const handleSaveAthleteName = () => {
    const trimmed = nameDraft.trim() || DEFAULT_SETTINGS.athleteName;
    handleUpdateSetting('athleteName', trimmed);
    setActiveModal(null);
  };

  const handleTestAlerts = async () => {
    if (settings.soundAlertEnabled) {
      try {
        await setAudioModeAsync({ playsInSilentMode: true });
        const player = createAudioPlayer({ uri: ALERT_SOUND_URL });
        player.play();
      } catch (err) {
        console.warn('Erro ao testar som:', err);
      }
    }

    if (settings.vibrationAlertEnabled) {
      Vibration.vibrate([0, 300, 150, 300]);
    }

    if (!settings.soundAlertEnabled && !settings.vibrationAlertEnabled) {
      Alert.alert(
        'Alertas Silenciados',
        'Ative o bip sonoro ou a vibração acima para testar o aviso do temporizador.'
      );
    }
  };

  const alertsStatusText = useMemo(() => {
    if (settings.soundAlertEnabled && settings.vibrationAlertEnabled) {
      return 'Som e Vibração';
    }
    if (settings.soundAlertEnabled) return 'Som';
    if (settings.vibrationAlertEnabled) return 'Vibração';
    return 'Silencioso';
  }, [settings.soundAlertEnabled, settings.vibrationAlertEnabled]);

  const workoutStatusText = useMemo(() => {
    const timeLabel = `${formatRestDuration(settings.defaultRestSeconds)} de descanso`;
    const timerMode = settings.autoStartRestTimer ? 'Auto' : 'Manual';
    return `${timeLabel} • ${timerMode}`;
  }, [settings.defaultRestSeconds, settings.autoStartRestTimer]);

  const activeFormulaLabel = useMemo(
    () => settingsService.getOneRmFormulaLabel(settings.oneRmFormula),
    [settings.oneRmFormula]
  );

  const matchesSearch = useCallback(
    (keywords: string) => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return keywords.toLowerCase().includes(q);
    },
    [searchQuery]
  );

  const showProfileCard = matchesSearch(
    `${settings.athleteName} perfil atleta meta semanal ${settings.weeklyGoal} dados locais`
  );
  const showWorkoutRow = matchesSearch(
    `treino descanso temporizador auto meta semanal ${workoutStatusText}`
  );
  const showAlertsRow = matchesSearch(
    `alertas do temporizador som bip vibracao haptica ${alertsStatusText}`
  );
  const showUnitRow = matchesSearch(
    'unidade de carga medida peso kg quilogramas lb libra libras'
  );
  const showFormulaRow = matchesSearch(
    'formula de 1rm estimado calculo epley brzycki lander'
  );
  const showLanguageRow = matchesSearch('idioma portugues brasil');
  const showAppearanceRow = matchesSearch('aparencia e inicio tema escuro verde neon');
  const showBackupRow = matchesSearch('dados e backup exportar importar json restaurar resetar');
  const showAboutRow = matchesSearch('sobre e atualizacoes versao v1.0.0 pro offline sqlite');

  const showPreferencesGroup =
    showUnitRow || showFormulaRow || showLanguageRow || showAppearanceRow;

  const hasAnyResult =
    showProfileCard ||
    showWorkoutRow ||
    showAlertsRow ||
    showPreferencesGroup ||
    showBackupRow ||
    showAboutRow;

  return (
    <View style={styles.container}>
      {/* Botão Voltar */}
      <TouchableOpacity style={styles.backHeader} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={22} color="#00ff00" />
        <Text style={styles.backHeaderText}>Início</Text>
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>Configurações</Text>

        {/* Barra de Pesquisa */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar..."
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

        {!hasAnyResult && (
          <View style={styles.emptySearch}>
            <Ionicons name="search-outline" size={34} color="#334155" />
            <Text style={styles.emptySearchText}>
              Nenhuma configuração encontrada para "{searchQuery}"
            </Text>
          </View>
        )}

        {/* Card do Usuário */}
        {showProfileCard && (
          <View style={styles.groupCard}>
            <TouchableOpacity
              style={styles.rowItem}
              activeOpacity={0.7}
              onPress={() => {
                setNameDraft(settings.athleteName);
                setActiveModal('profile');
              }}
            >
              <View style={styles.iconBox}>
                <Ionicons name="person-circle-outline" size={28} color="#94A3B8" />
              </View>
              <View style={styles.rowTextGroup}>
                <Text style={styles.rowTitle}>{settings.athleteName}</Text>
                <Text style={styles.rowSub}>
                  Meta: {settings.weeklyGoal}× por semana • Offline-first
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#64748B" />
            </TouchableOpacity>
          </View>
        )}

        {/* Grupo: Treino e Alertas */}
        {(showWorkoutRow || showAlertsRow) && (
          <View style={styles.groupCard}>
            {showWorkoutRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                onPress={() => setActiveModal('workout')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#10B981' }]}>
                  <Ionicons name="play" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Treino</Text>
                </View>
                <Text style={styles.rowStatusText}>{workoutStatusText}</Text>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}

            {showWorkoutRow && showAlertsRow && <View style={styles.divider} />}

            {showAlertsRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                onPress={() => setActiveModal('alerts')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#EF4444' }]}>
                  <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Alertas do temporizador</Text>
                </View>
                <Text style={styles.rowStatusText}>{alertsStatusText}</Text>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Grupo: Preferências (Estilo Befit) */}
        {showPreferencesGroup && (
          <View style={styles.groupCard}>
            {showUnitRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                onPress={() => setActiveModal('unit')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#F59E0B' }]}>
                  <Ionicons name="barbell-outline" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Unidade de carga</Text>
                </View>
                <Text style={styles.rowStatusText}>{settings.weightUnit}</Text>
              </TouchableOpacity>
            )}

            {showUnitRow && showFormulaRow && <View style={styles.divider} />}

            {showFormulaRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                onPress={() => setActiveModal('formula')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#06B6D4' }]}>
                  <Ionicons name="calculator-outline" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Fórmula de 1RM</Text>
                </View>
                <Text style={styles.rowStatusText}>{activeFormulaLabel}</Text>
              </TouchableOpacity>
            )}

            {(showUnitRow || showFormulaRow) && showLanguageRow && (
              <View style={styles.divider} />
            )}

            {showLanguageRow && (
              <View style={styles.rowItem}>
                <View style={[styles.iconBox, { backgroundColor: '#3B82F6' }]}>
                  <Ionicons name="language-outline" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Idioma</Text>
                </View>
                <Text style={styles.rowStatusText}>Português</Text>
              </View>
            )}

            {(showUnitRow || showFormulaRow || showLanguageRow) && showAppearanceRow && (
              <View style={styles.divider} />
            )}

            {showAppearanceRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                onPress={() => setActiveModal('appearance')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#8B5CF6' }]}>
                  <Ionicons name="color-palette" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Aparência e Início</Text>
                </View>
                <Text style={styles.rowStatusText}>Escuro • Verde</Text>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Grupo: Dados, Backup e Sobre */}
        {(showBackupRow || showAboutRow) && (
          <View style={styles.groupCard}>
            {showBackupRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                onPress={() => router.push('/settings/data-backup')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#3B82F6' }]}>
                  <Ionicons name="folder-open" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Dados e backup</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}

            {showBackupRow && showAboutRow && <View style={styles.divider} />}

            {showAboutRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                onPress={() => setActiveModal('about')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#64748B' }]}>
                  <Ionicons name="information-circle" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>Sobre e atualizações</Text>
                </View>
                <Text style={styles.rowStatusText}>v1.0.0 PRO</Text>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
        )}

        <Text style={styles.footerVersion}>GymTracker PRO v1.0.0 • Local-First</Text>
      </ScrollView>

      {/* MODAL BEFIT: UNIDADE DE CARGA */}
      <Modal
        visible={activeModal === 'unit'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setActiveModal(null)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.befitSheet}>
            <View style={styles.sheetDragHandle} />
            <Text style={styles.befitSheetTitle}>Unidade de Carga</Text>

            <View style={styles.befitPillsContainer}>
              {UNIT_OPTIONS.map((item) => {
                const isSelected = settings.weightUnit === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.8}
                    style={[
                      styles.befitPill,
                      isSelected && styles.befitPillSelected,
                    ]}
                    onPress={() => {
                      handleUpdateSetting('weightUnit', item.id);
                      setActiveModal(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.befitPillTitle,
                        isSelected && styles.befitPillTitleSelected,
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={[
                        styles.befitPillSub,
                        isSelected && styles.befitPillSubSelected,
                      ]}
                    >
                      {item.sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* MODAL BEFIT: FÓRMULA DE 1RM */}
      <Modal
        visible={activeModal === 'formula'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setActiveModal(null)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.befitSheet}>
            <View style={styles.sheetDragHandle} />
            <Text style={styles.befitSheetTitle}>Fórmula de 1RM</Text>

            <View style={styles.befitPillsContainer}>
              {ONE_RM_FORMULAS.map((formula) => {
                const isSelected = settings.oneRmFormula === formula.id;
                return (
                  <TouchableOpacity
                    key={formula.id}
                    activeOpacity={0.8}
                    style={[
                      styles.befitPill,
                      isSelected && styles.befitPillSelected,
                    ]}
                    onPress={() => {
                      handleUpdateSetting(
                        'oneRmFormula',
                        formula.id as OneRmFormula
                      );
                      setActiveModal(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.befitPillTitle,
                        isSelected && styles.befitPillTitleSelected,
                      ]}
                    >
                      {formula.name}
                    </Text>
                    <Text
                      style={[
                        styles.befitPillEquation,
                        isSelected && styles.befitPillEquationSelected,
                      ]}
                    >
                      {formula.equation}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* MODAL: PERFIL E META SEMANAL */}
      <Modal
        visible={activeModal === 'profile'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Perfil do Atleta</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setActiveModal(null)}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>NOME DE EXIBIÇÃO</Text>
            <TextInput
              style={styles.modalInput}
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder="Seu nome ou apelido"
              placeholderTextColor="#64748B"
            />

            <Text style={[styles.modalLabel, { marginTop: 16 }]}>
              META SEMANAL DE TREINOS ({settings.weeklyGoal}× / SEMANA)
            </Text>
            <View style={styles.goalRow}>
              {WEEKLY_GOAL_OPTIONS.map((days) => {
                const active = settings.weeklyGoal === days;
                return (
                  <TouchableOpacity
                    key={days}
                    style={[styles.goalChip, active && styles.goalChipActive]}
                    onPress={() => handleUpdateSetting('weeklyGoal', days)}
                  >
                    <Text
                      style={[
                        styles.goalChipText,
                        active && styles.goalChipTextActive,
                      ]}
                    >
                      {days}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              onPress={handleSaveAthleteName}
            >
              <Text style={styles.primaryModalBtnText}>Salvar Perfil</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: CONFIGURAÇÕES DE TREINO */}
      <Modal
        visible={activeModal === 'workout'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Preferências de Treino</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setActiveModal(null)}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>DESCANSO PADRÃO ENTRE SÉRIES</Text>
            <View style={styles.presetsWrap}>
              {REST_PRESETS.map((secs) => {
                const active = settings.defaultRestSeconds === secs;
                return (
                  <TouchableOpacity
                    key={secs}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                    onPress={() => handleUpdateSetting('defaultRestSeconds', secs)}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        active && styles.presetChipTextActive,
                      ]}
                    >
                      {formatRestDuration(secs)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalDivider} />

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.switchTitle}>Iniciar Descanso Automaticamente</Text>
                <Text style={styles.switchSub}>
                  Dispara o temporizador assim que você conclui uma série
                </Text>
              </View>
              <Switch
                value={settings.autoStartRestTimer}
                onValueChange={(val) =>
                  handleUpdateSetting('autoStartRestTimer', val)
                }
                trackColor={{ false: '#1E293B', true: '#166534' }}
                thumbColor={settings.autoStartRestTimer ? '#00ff00' : '#64748B'}
              />
            </View>

            <View style={styles.modalDivider} />

            <Text style={styles.modalLabel}>
              META SEMANAL ({settings.weeklyGoal} TREINOS)
            </Text>
            <View style={styles.goalRow}>
              {WEEKLY_GOAL_OPTIONS.map((days) => {
                const active = settings.weeklyGoal === days;
                return (
                  <TouchableOpacity
                    key={days}
                    style={[styles.goalChip, active && styles.goalChipActive]}
                    onPress={() => handleUpdateSetting('weeklyGoal', days)}
                  >
                    <Text
                      style={[
                        styles.goalChipText,
                        active && styles.goalChipTextActive,
                      ]}
                    >
                      {days}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              onPress={() => setActiveModal(null)}
            >
              <Text style={styles.primaryModalBtnText}>Concluir</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: ALERTAS DO TEMPORIZADOR */}
      <Modal
        visible={activeModal === 'alerts'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Alertas do Temporizador</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setActiveModal(null)}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.switchTitle}>Bip Sonoro</Text>
                <Text style={styles.switchSub}>
                  Aviso sonoro nos últimos 5 segundos e ao finalizar o descanso
                </Text>
              </View>
              <Switch
                value={settings.soundAlertEnabled}
                onValueChange={(val) =>
                  handleUpdateSetting('soundAlertEnabled', val)
                }
                trackColor={{ false: '#1E293B', true: '#166534' }}
                thumbColor={settings.soundAlertEnabled ? '#00ff00' : '#64748B'}
              />
            </View>

            <View style={styles.modalDivider} />

            <View style={styles.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.switchTitle}>Vibração Háptica</Text>
                <Text style={styles.switchSub}>
                  Pulso de vibração no aparelho ao zerar o cronômetro
                </Text>
              </View>
              <Switch
                value={settings.vibrationAlertEnabled}
                onValueChange={(val) =>
                  handleUpdateSetting('vibrationAlertEnabled', val)
                }
                trackColor={{ false: '#1E293B', true: '#166534' }}
                thumbColor={settings.vibrationAlertEnabled ? '#00ff00' : '#64748B'}
              />
            </View>

            <TouchableOpacity style={styles.secondaryModalBtn} onPress={handleTestAlerts}>
              <Ionicons name="notifications-outline" size={17} color="#38BDF8" />
              <Text style={styles.secondaryModalBtnText}>Testar Alerta Agora</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              onPress={() => setActiveModal(null)}
            >
              <Text style={styles.primaryModalBtnText}>Concluir</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: APARÊNCIA E INÍCIO */}
      <Modal
        visible={activeModal === 'appearance'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Aparência e Início</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setActiveModal(null)}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.infoPanel}>
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>Tema Visual</Text>
                <Text style={styles.infoPanelVal}>OLED Dark (#0B0E14)</Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>Cor de Destaque</Text>
                <Text style={[styles.infoPanelVal, { color: '#00ff00' }]}>
                  Verde Neon (#00FF00)
                </Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>Animações de Exercício</Text>
                <Text style={styles.infoPanelVal}>WebP Offline Embutido</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              onPress={() => setActiveModal(null)}
            >
              <Text style={styles.primaryModalBtnText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL: SOBRE E ATUALIZAÇÕES */}
      <Modal
        visible={activeModal === 'about'}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sobre o GymTracker PRO</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setActiveModal(null)}
              >
                <Ionicons name="close" size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <View style={styles.infoPanel}>
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>Versão</Text>
                <Text style={styles.infoPanelVal}>1.0.0 PRO</Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>Arquitetura</Text>
                <Text style={styles.infoPanelVal}>100% Offline (SQLite Local)</Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>Catálogo Embutido</Text>
                <Text style={styles.infoPanelVal}>
                  {catalogStats.exercises} exercícios
                </Text>
              </View>
              <View style={styles.modalDivider} />
              <View style={styles.infoPanelRow}>
                <Text style={styles.infoPanelKey}>Rotinas Salvas</Text>
                <Text style={styles.infoPanelVal}>
                  {catalogStats.routines}{' '}
                  {catalogStats.routines === 1 ? 'rotina' : 'rotinas'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.primaryModalBtn}
              onPress={() => setActiveModal(null)}
            >
              <Text style={styles.primaryModalBtnText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  backHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: 56,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  backHeaderText: { color: '#00ff00', fontSize: 16, fontWeight: 'bold' },

  content: { padding: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 16 },

  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    paddingHorizontal: 12,
    borderRadius: 12,
    height: 44,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 8,
  },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 14 },

  emptySearch: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptySearchText: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 10,
    textAlign: 'center',
  },

  groupCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
    overflow: 'hidden',
  },
  rowItem: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowTextGroup: { flex: 1 },
  rowTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  rowSub: { color: '#64748B', fontSize: 11, marginTop: 2 },
  rowStatusText: { color: '#64748B', fontSize: 13, marginRight: 2 },

  divider: { height: 1, backgroundColor: '#1E293B', marginLeft: 56 },
  footerVersion: {
    color: '#475569',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 12,
    fontWeight: 'bold',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },

  // --- ESTILO BEFIT BOTTOM SHEET ---
  befitSheet: {
    backgroundColor: '#121824',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 42,
    borderTopWidth: 1,
    borderColor: '#1E293B',
  },
  sheetDragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#334155',
    alignSelf: 'center',
    marginBottom: 22,
  },
  befitSheetTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 34,
  },
  befitPillsContainer: {
    gap: 10,
  },
  befitPill: {
    width: '100%',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  befitPillSelected: {
    backgroundColor: '#1E293B',
  },
  befitPillTitle: {
    color: '#64748B',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  befitPillTitleSelected: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  befitPillSub: {
    color: '#475569',
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },
  befitPillSubSelected: {
    color: '#94A3B8',
  },
  befitPillEquation: {
    color: '#475569',
    fontSize: 11,
    marginTop: 3,
    textAlign: 'center',
  },
  befitPillEquationSelected: {
    color: '#00ff00',
  },

  // --- DEMAIS MODAIS ---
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