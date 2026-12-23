import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { settingsService, WeightUnit, OneRmFormula } from '../../services/settingsService';
import { ProgressKpis, formatCompactVolume } from '../../utils/progressAnalytics';
import { useTranslations } from '../../i18n/useTranslations';

interface ProgressKpiStripProps {
  kpis: ProgressKpis;
  weightUnit: WeightUnit;
  oneRmFormula: OneRmFormula;
}

export function ProgressKpiStrip({ kpis, weightUnit, oneRmFormula }: ProgressKpiStripProps) {
  const { t } = useTranslations();
  const formulaLabel = settingsService.getOneRmFormulaLabel(oneRmFormula).toUpperCase();
  const formattedMaxVolume = formatCompactVolume(kpis.bestVolume, weightUnit);

  return (
    <View style={styles.kpiRow}>
      <View style={styles.kpiCard}>
        <View style={styles.kpiTop}>
          <Ionicons name="trophy" size={13} color="#FFD700" />
          <Text style={styles.kpiLabel}>{t.progress.kpiMaxPr}</Text>
        </View>
        <Text style={[styles.kpiValue, { color: '#FFD700' }]}>
          {kpis.prWeight} {weightUnit}
        </Text>
      </View>

      <View style={styles.kpiCard}>
        <View style={styles.kpiTop}>
          <Ionicons name="flash" size={13} color="#38BDF8" />
          <Text style={styles.kpiLabel}>1RM ({formulaLabel})</Text>
        </View>
        <Text style={[styles.kpiValue, { color: '#38BDF8' }]}>
          {kpis.best1RM} {weightUnit}
        </Text>
      </View>

      <View style={styles.kpiCard}>
        <View style={styles.kpiTop}>
          <Ionicons name="layers" size={13} color="#A855F7" />
          <Text style={styles.kpiLabel}>{t.progress.kpiMaxVol}</Text>
        </View>
        <Text style={[styles.kpiValue, { color: '#A855F7' }]}>{formattedMaxVolume}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  kpiTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  kpiLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});
