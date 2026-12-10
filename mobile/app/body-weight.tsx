import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { localDbService, BodyWeightLog } from '../src/services/localDbService';
import { settingsService, WeightUnit } from '../src/services/settingsService';
import { ProgressChart, ChartDataPoint } from '../src/components/ProgressChart';

export default function BodyWeightScreen() {
  const router = useRouter();
  const [logs, setLogs] = useState<BodyWeightLog[]>([]);
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('kg');
  const [weightInput, setWeightInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(() => {
    try {
      const prefs = settingsService.getSettings();
      setWeightUnit(prefs.weightUnit);

      const allLogs = localDbService.getBodyWeightLogs();
      setLogs(allLogs);
    } catch (error) {
      console.error('Erro ao carregar peso corporal:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleAddEntry = () => {
    const parsed = parseFloat(weightInput.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      Alert.alert(
        'Valor Inválido',
        `Informe um peso válido em ${weightUnit}.`
      );
      return;
    }

    try {
      const normalizedKg = settingsService.fromDisplayWeight(parsed, weightUnit);
      localDbService.addBodyWeightLog(
        normalizedKg,
        new Date().toISOString(),
        notesInput
      );
      setWeightInput('');
      setNotesInput('');
      loadData();
    } catch (error) {
      console.error('Erro ao registrar peso corporal:', error);
      Alert.alert('Erro', 'Não foi possível salvar a pesagem.');
    }
  };

  const handleDeleteEntry = (entry: BodyWeightLog) => {
    Alert.alert('Excluir Registro', 'Deseja remover esta pesagem do histórico?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: () => {
          localDbService.deleteBodyWeightLog(entry.id);
          loadData();
        },
      },
    ]);
  };

  const kpis = useMemo(() => {
    if (logs.length === 0) {
      return { current: 0, delta: 0, min: 0, max: 0 };
    }
    const displayValues = logs.map((l) =>
      settingsService.toDisplayWeight(l.weight_kg, weightUnit)
    );
    const current = displayValues[0];
    const oldest = displayValues[displayValues.length - 1];
    const delta = Math.round((current - oldest) * 10) / 10;
    const min = Math.min(...displayValues);
    const max = Math.max(...displayValues);

    return { current, delta, min, max };
  }, [logs, weightUnit]);

  const chartData: ChartDataPoint[] = useMemo(() => {
    return [...logs].reverse().map((entry) => {
      const d = new Date(entry.date);
      const day = d.getDate().toString().padStart(2, '0');
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const year = d.getFullYear().toString().slice(-2);

      return {
        date: `${day}/${month}/${year}`,
        shortDate: `${day}/${month}`,
        value: settingsService.toDisplayWeight(entry.weight_kg, weightUnit),
        secondaryLabel: entry.notes ? entry.notes : undefined,
      };
    });
  }, [logs, weightUnit]);

  const formatDateFull = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#38BDF8" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Peso Corporal</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {/* Formulário de Novo Registro */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>REGISTRAR PESAGEM</Text>

          <View style={styles.formRow}>
            <View style={styles.weightInputBox}>
              <TextInput
                style={styles.weightInput}
                keyboardType="decimal-pad"
                placeholder={weightUnit === 'lb' ? '165.0' : '75.0'}
                placeholderTextColor="#475569"
                value={weightInput}
                onChangeText={setWeightInput}
              />
              <Text style={styles.unitSuffix}>{weightUnit}</Text>
            </View>

            <TouchableOpacity style={styles.addBtn} onPress={handleAddEntry}>
              <Ionicons name="add" size={20} color="#000000" />
              <Text style={styles.addBtnText}>Registrar</Text>
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.notesInput}
            placeholder="Observação opcional (ex.: Em jejum, Pós-treino)"
            placeholderTextColor="#475569"
            value={notesInput}
            onChangeText={setNotesInput}
          />
        </View>

        {logs.length > 0 && (
          <>
            {/* KPIs */}
            <View style={styles.kpiRow}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>ATUAL</Text>
                <Text style={[styles.kpiValue, { color: '#38BDF8' }]}>
                  {kpis.current} {weightUnit}
                </Text>
              </View>

              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>VARIAÇÃO</Text>
                <Text
                  style={[
                    styles.kpiValue,
                    {
                      color:
                        kpis.delta === 0
                          ? '#94A3B8'
                          : kpis.delta > 0
                            ? '#38BDF8'
                            : '#00ff00',
                    },
                  ]}
                >
                  {kpis.delta > 0 ? `+${kpis.delta}` : `${kpis.delta}`} {weightUnit}
                </Text>
              </View>

              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>MÍN / MÁX</Text>
                <Text style={[styles.kpiValue, { color: '#FFFFFF', fontSize: 13 }]}>
                  {kpis.min} / {kpis.max}
                </Text>
              </View>
            </View>

            {/* Gráfico Evolutivo */}
            <View style={styles.chartCard}>
              <ProgressChart
                data={chartData}
                unit={weightUnit}
                accentColor="#38BDF8"
                metricTitle={`Histórico Corporal (${weightUnit})`}
              />
            </View>
          </>
        )}

        {/* Lista de Registros */}
        <Text style={styles.sectionTitle}>HISTÓRICO DE PESAGENS</Text>

        {logs.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="scale-outline" size={34} color="#38BDF8" />
            <Text style={styles.emptyText}>
              Nenhuma pesagem registrada ainda. Adicione seu peso acima para acompanhar a
              evolução.
            </Text>
          </View>
        ) : (
          logs.map((entry) => {
            const displayWeight = settingsService.toDisplayWeight(
              entry.weight_kg,
              weightUnit
            );
            return (
              <View key={entry.id} style={styles.logRow}>
                <View style={styles.datePill}>
                  <Text style={styles.datePillText}>
                    {formatDateFull(entry.date)}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.entryWeightText}>
                    {displayWeight} {weightUnit}
                  </Text>
                  {!!entry.notes && (
                    <Text style={styles.entryNotesText} numberOfLines={1}>
                      {entry.notes}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteEntry(entry)}
                >
                  <Ionicons name="trash-outline" size={17} color="#64748B" />
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0B0E14',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 58,
    paddingBottom: 16,
    backgroundColor: '#121824',
    borderBottomWidth: 1,
    borderColor: '#1E293B',
  },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },

  content: { padding: 16, paddingBottom: 40 },

  formCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 16,
  },
  formTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  weightInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0B0E14',
    borderRadius: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  weightInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    paddingVertical: 10,
  },
  unitSuffix: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: 'bold',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#00ff00',
    paddingHorizontal: 16,
    borderRadius: 10,
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#000000',
    fontSize: 14,
    fontWeight: 'bold',
  },
  notesInput: {
    backgroundColor: '#0B0E14',
    color: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    borderWidth: 1,
    borderColor: '#1E293B',
  },

  kpiRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#121824',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
  },
  kpiLabel: { color: '#64748B', fontSize: 10, fontWeight: 'bold' },
  kpiValue: { fontSize: 15, fontWeight: 'bold', marginTop: 4 },

  chartCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 18,
  },

  sectionTitle: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginBottom: 10,
  },

  emptyCard: {
    backgroundColor: '#121824',
    borderRadius: 14,
    padding: 24,
    borderWidth: 1,
    borderColor: '#1E293B',
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },

  logRow: {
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
  datePill: {
    backgroundColor: '#0B0E14',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  datePillText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: 'bold',
  },
  entryWeightText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  entryNotesText: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  deleteBtn: {
    padding: 6,
  },
});