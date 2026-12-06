import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function SettingsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <View style={styles.container}>
      {/* Botão Voltar */}
      <TouchableOpacity style={styles.backHeader} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={22} color="#00ff00" />
        <Text style={styles.backHeaderText}>Início</Text>
      </TouchableOpacity>

      <ScrollView contentContainerStyle={styles.content}>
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
        </View>

        {/* Card do Usuário */}
        <View style={styles.groupCard}>
          <TouchableOpacity style={styles.rowItem} activeOpacity={0.7}>
            <View style={styles.iconBox}>
              <Ionicons name="person-circle-outline" size={28} color="#94A3B8" />
            </View>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Atleta GymTracker</Text>
              <Text style={styles.rowSub}>Dados armazenados localmente no dispositivo.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Grupo: Treino e Alertas */}
        <View style={styles.groupCard}>
          <TouchableOpacity style={styles.rowItem} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#10B981' }]}>
              <Ionicons name="play" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Treino</Text>
            </View>
            <Text style={styles.rowStatusText}>1:00 de descanso • Cartões</Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.rowItem} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#EF4444' }]}>
              <Ionicons name="volume-high" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Alertas do temporizador</Text>
            </View>
            <Text style={styles.rowStatusText}>Vibração</Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Grupo: Preferências */}
        <View style={styles.groupCard}>
          <TouchableOpacity style={styles.rowItem} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#F59E0B' }]}>
              <Ionicons name="calendar" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Unidades e idioma</Text>
            </View>
            <Text style={styles.rowStatusText}>kg • Português (Brasil)</Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.rowItem} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#8B5CF6' }]}>
              <Ionicons name="color-palette" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Aparência e Início</Text>
            </View>
            <Text style={styles.rowStatusText}>Escuro • Verde</Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Grupo: Dados, Backup e Sobre */}
        <View style={styles.groupCard}>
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

          <View style={styles.divider} />

          <TouchableOpacity style={styles.rowItem} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#64748B' }]}>
              <Ionicons name="information-circle" size={16} color="#FFFFFF" />
            </View>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Sobre e atualizações</Text>
            </View>
            <Text style={styles.rowStatusText}>v1.0.0 PRO</Text>
            <Ionicons name="chevron-forward" size={18} color="#64748B" />
          </TouchableOpacity>
        </View>

        <Text style={styles.footerVersion}>GymTracker PRO v1.0.0 • Local-First</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  backHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 56, paddingHorizontal: 16, paddingBottom: 10 },
  backHeaderText: { color: '#00ff00', fontSize: 16, fontWeight: 'bold' },

  content: { padding: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 16 },

  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#121824', paddingHorizontal: 12, borderRadius: 12, height: 44, marginBottom: 20, borderWidth: 1, borderColor: '#1E293B', gap: 8 },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: 14 },

  groupCard: { backgroundColor: '#121824', borderRadius: 14, borderWidth: 1, borderColor: '#1E293B', marginBottom: 16, overflow: 'hidden' },
  rowItem: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  iconBox: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  rowTextGroup: { flex: 1 },
  rowTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  rowSub: { color: '#64748B', fontSize: 11, marginTop: 2 },
  rowStatusText: { color: '#64748B', fontSize: 12, marginRight: 4 },

  divider: { height: 1, backgroundColor: '#1E293B', marginLeft: 56 },
  footerVersion: { color: '#475569', textAlign: 'center', marginTop: 20, fontSize: 12, fontWeight: 'bold' }
});