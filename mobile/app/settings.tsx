import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  settingsService,
  AppSettings,
  DEFAULT_SETTINGS,
  ONE_RM_FORMULAS,
  WeightUnit,
  OneRmFormula,
  AppLanguage,
} from '../src/services/settingsService';
import { localDbService } from '../src/services/localDbService';
import { alertService } from '../src/services/alertService';
import {
  BefitBottomSheetModal,
  BefitPillOption,
} from '../src/components/settings/BefitBottomSheetModal';
import {
  SettingsDetailModals,
  DetailModalType,
} from '../src/components/settings/SettingsDetailModals';
import { getTranslations } from '../src/i18n/translations';

type ActiveModalType = DetailModalType | 'unit' | 'formula' | 'language';

const LANGUAGE_OPTIONS: BefitPillOption[] = [
  { id: 'pt-BR', title: 'Português', subtitle: 'Português (Brasil)' },
  { id: 'en', title: 'English', subtitle: 'English (US)' },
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
  const [catalogStats, setCatalogStats] = useState({ exercises: 201, routines: 0 });

  const t = useMemo(() => getTranslations(settings.language), [settings.language]);
  const formulaOptions = useMemo<BefitPillOption[]>(
    () =>
      ONE_RM_FORMULAS.map((formula) => ({
        id: formula.id,
        title: formula.name,
        subtitle: t.oneRmEquations[formula.id],
        subtitleAccent: true,
      })),
    [t]
  );

  const unitOptions: BefitPillOption[] = useMemo(
    () => [
      { id: 'kg', title: 'kg', subtitle: t.settings.unitKgSub },
      { id: 'lb', title: 'lb', subtitle: t.settings.unitLbSub },
    ],
    [t.settings.unitKgSub, t.settings.unitLbSub]
  );

  const loadSettingsData = useCallback(() => {
    const current = settingsService.getSettings();
    setSettings(current);

    try {
      const exercisesCount = localDbService.getExercises().length;
      const routinesCount = localDbService.getRoutines().length;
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

  const handleUpdateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    const updated = settingsService.updateSetting(key, value);
    setSettings(updated);
  };

  const handleTestAlerts = async () => {
    if (!settings.soundAlertEnabled && !settings.vibrationAlertEnabled) {
      Alert.alert(t.settings.alertsSilencedTitle, t.settings.alertsSilencedMsg);
      return;
    }

    await alertService.playBeep();
    alertService.vibrateDone();
  };

  const alertsStatusText = useMemo(() => {
    if (settings.soundAlertEnabled && settings.vibrationAlertEnabled) {
      return t.settings.soundAndVibration;
    }
    if (settings.soundAlertEnabled) return t.settings.soundOnly;
    if (settings.vibrationAlertEnabled) return t.settings.vibrationOnly;
    return t.settings.silent;
  }, [
    settings.soundAlertEnabled,
    settings.vibrationAlertEnabled,
    t.settings.soundAndVibration,
    t.settings.soundOnly,
    t.settings.vibrationOnly,
    t.settings.silent,
  ]);

  const workoutStatusText = useMemo(
    () =>
      t.settings.restStatus(
        formatRestDuration(settings.defaultRestSeconds),
        settings.autoStartRestTimer
      ),
    [settings.defaultRestSeconds, settings.autoStartRestTimer, t.settings]
  );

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
    `${settings.athleteName} perfil profile atleta athlete meta goal ${settings.weeklyGoal}`
  );
  const showWorkoutRow = matchesSearch(
    `treino workout descanso rest temporizador timer auto meta goal ${workoutStatusText}`
  );
  const showAlertsRow = matchesSearch(
    `alertas alerts temporizador timer som sound bip beep vibracao vibration ${alertsStatusText}`
  );
  const showUnitRow = matchesSearch(
    'unidade weight unit carga medida peso kg quilogramas kilograms lb libra libras pounds'
  );
  const showFormulaRow = matchesSearch(
    'formula de 1rm estimado calculo calculation epley brzycki lander'
  );
  const showLanguageRow = matchesSearch('idioma language portugues english brasil');
  const showAppearanceRow = matchesSearch(
    'aparencia appearance inicio home tema theme escuro dark verde green'
  );
  const showBackupRow = matchesSearch(
    'dados data backup exportar export importar import json restaurar restore resetar reset'
  );
  const showAboutRow = matchesSearch(
    'sobre about atualizacoes updates versao version v1.0.0 pro'
  );

  const showPreferencesGroup =
    showUnitRow || showFormulaRow || showLanguageRow || showAppearanceRow;

  const hasAnyResult =
    showProfileCard ||
    showWorkoutRow ||
    showAlertsRow ||
    showPreferencesGroup ||
    showBackupRow ||
    showAboutRow;

  const detailModalType: DetailModalType =
    activeModal === 'unit' || activeModal === 'formula' || activeModal === 'language'
      ? null
      : activeModal;

  return (
    <View style={styles.container}>
      {/* Botão Voltar */}
      <TouchableOpacity
        style={styles.backHeader}
        accessibilityRole="button"
        accessibilityLabel={t.settings.backHome}
        onPress={() => router.back()}
      >
        <Ionicons name="chevron-back" size={22} color="#00ff00" />
        <Text style={styles.backHeaderText}>{t.settings.backHome}</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.pageTitle}>{t.settings.title}</Text>

        {/* Barra de Pesquisa */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder={t.settings.searchPlaceholder}
            placeholderTextColor="#64748B"
            accessibilityLabel={t.settings.searchPlaceholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.settings.clearSearchA11y}
              onPress={() => setSearchQuery('')}
            >
              <Ionicons name="close-circle" size={18} color="#64748B" />
            </TouchableOpacity>
          )}
        </View>

        {!hasAnyResult && (
          <View style={styles.emptySearch}>
            <Ionicons name="search-outline" size={34} color="#334155" />
            <Text style={styles.emptySearchText}>{t.settings.noResults(searchQuery)}</Text>
          </View>
        )}

        {/* Card do Usuário */}
        {showProfileCard && (
          <View style={styles.groupCard}>
            <TouchableOpacity
              style={styles.rowItem}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`${settings.athleteName}, ${t.settings.goalSummary(settings.weeklyGoal)}`}
              onPress={() => setActiveModal('profile')}
            >
              <View style={styles.iconBox}>
                <Ionicons name="person-circle-outline" size={28} color="#94A3B8" />
              </View>
              <View style={styles.rowTextGroup}>
                <Text style={styles.rowTitle}>{settings.athleteName}</Text>
                <Text style={styles.rowSub}>
                  {t.settings.goalSummary(settings.weeklyGoal)}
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
                accessibilityRole="button"
                accessibilityLabel={`${t.settings.workout}: ${workoutStatusText}`}
                onPress={() => setActiveModal('workout')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#10B981' }]}>
                  <Ionicons name="play" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.workout}</Text>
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
                accessibilityRole="button"
                accessibilityLabel={`${t.settings.timerAlerts}: ${alertsStatusText}`}
                onPress={() => setActiveModal('alerts')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#EF4444' }]}>
                  <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.timerAlerts}</Text>
                </View>
                <Text style={styles.rowStatusText}>{alertsStatusText}</Text>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Grupo: Preferências */}
        {showPreferencesGroup && (
          <View style={styles.groupCard}>
            {showUnitRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`${t.settings.weightUnit}: ${settings.weightUnit}`}
                onPress={() => setActiveModal('unit')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#F59E0B' }]}>
                  <Ionicons name="barbell-outline" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.weightUnit}</Text>
                </View>
                <Text style={styles.rowStatusText}>{settings.weightUnit}</Text>
              </TouchableOpacity>
            )}

            {showUnitRow && showFormulaRow && <View style={styles.divider} />}

            {showFormulaRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`${t.settings.oneRmFormula}: ${activeFormulaLabel}`}
                onPress={() => setActiveModal('formula')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#06B6D4' }]}>
                  <Ionicons name="calculator-outline" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.oneRmFormula}</Text>
                </View>
                <Text style={styles.rowStatusText}>{activeFormulaLabel}</Text>
              </TouchableOpacity>
            )}

            {(showUnitRow || showFormulaRow) && showLanguageRow && (
              <View style={styles.divider} />
            )}

            {showLanguageRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`${t.settings.language}: ${t.settings.languageDisplayName}`}
                onPress={() => setActiveModal('language')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#3B82F6' }]}>
                  <Ionicons name="language-outline" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.language}</Text>
                </View>
                <Text style={styles.rowStatusText}>{t.settings.languageDisplayName}</Text>
              </TouchableOpacity>
            )}

            {(showUnitRow || showFormulaRow || showLanguageRow) && showAppearanceRow && (
              <View style={styles.divider} />
            )}

            {showAppearanceRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`${t.settings.appearanceAndHome}: ${t.settings.darkGreen}`}
                onPress={() => setActiveModal('appearance')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#8B5CF6' }]}>
                  <Ionicons name="color-palette" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.appearanceAndHome}</Text>
                </View>
                <Text style={styles.rowStatusText}>{t.settings.darkGreen}</Text>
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
                accessibilityRole="button"
                accessibilityLabel={t.settings.dataAndBackup}
                onPress={() => router.push('/settings/data-backup')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#3B82F6' }]}>
                  <Ionicons name="folder-open" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.dataAndBackup}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}

            {showBackupRow && showAboutRow && <View style={styles.divider} />}

            {showAboutRow && (
              <TouchableOpacity
                style={styles.rowItem}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`${t.settings.aboutAndUpdates}: v1.0.0 PRO`}
                onPress={() => setActiveModal('about')}
              >
                <View style={[styles.iconBox, { backgroundColor: '#64748B' }]}>
                  <Ionicons name="information-circle" size={16} color="#FFFFFF" />
                </View>
                <View style={styles.rowTextGroup}>
                  <Text style={styles.rowTitle}>{t.settings.aboutAndUpdates}</Text>
                </View>
                <Text style={styles.rowStatusText}>v1.0.0 PRO</Text>
                <Ionicons name="chevron-forward" size={18} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
        )}

        <Text style={styles.footerVersion}>GymTracker PRO v1.0.0 • Local-First</Text>
      </ScrollView>

      <BefitBottomSheetModal
        visible={activeModal === 'unit'}
        title={t.settings.unitModalTitle}
        options={unitOptions}
        selectedId={settings.weightUnit}
        onSelect={(id) => handleUpdateSetting('weightUnit', id as WeightUnit)}
        onClose={() => setActiveModal(null)}
      />

      <BefitBottomSheetModal
        visible={activeModal === 'formula'}
        title={t.settings.formulaModalTitle}
        options={formulaOptions}
        selectedId={settings.oneRmFormula}
        onSelect={(id) => handleUpdateSetting('oneRmFormula', id as OneRmFormula)}
        onClose={() => setActiveModal(null)}
      />

      <BefitBottomSheetModal
        visible={activeModal === 'language'}
        title={t.settings.languageModalTitle}
        options={LANGUAGE_OPTIONS}
        selectedId={settings.language}
        onSelect={(id) => handleUpdateSetting('language', id as AppLanguage)}
        onClose={() => setActiveModal(null)}
      />

      <SettingsDetailModals
        activeModal={detailModalType}
        settings={settings}
        catalogStats={catalogStats}
        formatRestDuration={formatRestDuration}
        onClose={() => setActiveModal(null)}
        onUpdateSetting={handleUpdateSetting}
        onTestAlerts={handleTestAlerts}
      />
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
});
