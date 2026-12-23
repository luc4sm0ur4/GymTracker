import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WeightUnit } from '../../services/settingsService';
import { NormalizedHistoryEntry } from '../../utils/progressAnalytics';
import { useTranslations } from '../../i18n/useTranslations';

interface ProgressSessionHistoryListProps {
  history: NormalizedHistoryEntry[];
  prWeight: number;
  growthPct: number;
  weightUnit: WeightUnit;
}

export function ProgressSessionHistoryList({
  history,
  prWeight,
  growthPct,
  weightUnit,
}: ProgressSessionHistoryListProps) {
  const { t } = useTranslations();
  const reversedHistory = useMemo(() => [...history].reverse(), [history]);

  return (
    <>
      <View style={styles.historyHeaderRow}>
        <Text style={styles.sectionTitle}>{t.progress.historySectionTitle}</Text>
        {history.length >= 2 && growthPct !== 0 && (
          <Text
            style={[styles.growthBadgeText, { color: growthPct > 0 ? '#00ff00' : '#F87171' }]}
          >
            {t.progress.growthSinceStart(growthPct)}
          </Text>
        )}
      </View>

      {reversedHistory.map((item, idx) => {
        const isPR = item.maxWeight === prWeight && prWeight > 0;
        return (
          <View key={`${item.sessionId}-${idx}`} style={styles.historyRow}>
            <View style={styles.historyDateBox}>
              <Text style={styles.historyDateText}>{item.formattedDate}</Text>
            </View>

            <View style={styles.historyMain}>
              <View style={styles.historyTopLine}>
                <Text style={styles.historySetText}>{item.bestSetLabel}</Text>
                {isPR && (
                  <View style={styles.inlinePrBadge}>
                    <Ionicons name="trophy" size={10} color="#FFD700" />
                    <Text style={styles.inlinePrText}>PR</Text>
                  </View>
                )}
              </View>
              <Text style={styles.historySubText}>
                {t.progress.historyEntryMeta(item.estimated1RM, item.totalVolume, weightUnit)}
              </Text>
            </View>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  historyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  growthBadgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121824',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 8,
    gap: 12,
  },
  historyDateBox: {
    backgroundColor: '#0B0E14',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  historyDateText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  historyMain: {
    flex: 1,
  },
  historyTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  historySetText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  inlinePrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 215, 0, 0.14)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  inlinePrText: {
    color: '#FFD700',
    fontSize: 10,
    fontWeight: 'bold',
  },
  historySubText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
});
