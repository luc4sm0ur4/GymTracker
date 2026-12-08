import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Ellipse, G } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

interface MuscleGroupIconProps {
  category: string;
  size?: number;
}

const BODY_BASE = '#263849';
const BODY_STROKE = '#1A2734';
const HIGHLIGHT = '#00ff00';

export function MuscleGroupIcon({ category, size = 46 }: MuscleGroupIconProps) {
  if (category === 'Cardio') {
    return (
      <View style={[styles.container, { width: size, height: size }]}>
        <Ionicons name="flame" size={size * 0.52} color="#FF6B2C" />
      </View>
    );
  }

  const renderAnatomy = () => {
    switch (category) {
      // ==================== TRONCO FRONTAL ====================
      case 'Peito':
      case 'Ombros':
      case 'Abdômen':
      case 'Oblíquos':
        return (
          <Svg width={size * 0.82} height={size * 0.82} viewBox="0 0 64 64">
            {/* Cabeça e Pescoço */}
            <Circle cx="32" cy="10" r="5" fill={BODY_BASE} />
            <Path d="M28 15 H36 L38 20 H26 Z" fill={BODY_BASE} />
            {/* Tronco Base */}
            <Path
              d="M17 21 C22 19 42 19 47 21 L44 46 L39 58 H25 L20 46 Z"
              fill={BODY_BASE}
              stroke={BODY_STROKE}
              strokeWidth="1"
            />
            {/* Braços */}
            <Path d="M16 22 L10 40 L14 42 L19 27 Z" fill={BODY_BASE} />
            <Path d="M48 22 L54 40 L50 42 L45 27 Z" fill={BODY_BASE} />

            {/* Peitoral */}
            <Path
              d="M21 23 C25 22 30 23 31 25 L31 32 C26 33 21 31 20 27 Z"
              fill={category === 'Peito' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M43 23 C39 22 34 23 33 25 L33 32 C38 33 43 31 44 27 Z"
              fill={category === 'Peito' ? HIGHLIGHT : '#33485C'}
            />

            {/* Deltóides (Ombros) */}
            <Ellipse
              cx="16.5"
              cy="23.5"
              rx="4.2"
              ry="5"
              transform="rotate(-18 16.5 23.5)"
              fill={category === 'Ombros' ? HIGHLIGHT : '#33485C'}
            />
            <Ellipse
              cx="47.5"
              cy="23.5"
              rx="4.2"
              ry="5"
              transform="rotate(18 47.5 23.5)"
              fill={category === 'Ombros' ? HIGHLIGHT : '#33485C'}
            />

            {/* Reto Abdominal (6-pack) */}
            <G fill={category === 'Abdômen' ? HIGHLIGHT : '#33485C'}>
              <Path d="M27.5 34 H31 V38 H27.5 Z" />
              <Path d="M33 34 H36.5 V38 H33 Z" />
              <Path d="M27.5 39.5 H31 V43.5 H27.5 Z" />
              <Path d="M33 39.5 H36.5 V43.5 H33 Z" />
              <Path d="M28 45 H31 V49.5 H28 Z" />
              <Path d="M33 45 H36 V49.5 H33 Z" />
            </G>

            {/* Oblíquos */}
            <Path
              d="M21 34 L25.5 35 L26 48 L22.5 46 Z"
              fill={category === 'Oblíquos' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M43 34 L38.5 35 L38 48 L41.5 46 Z"
              fill={category === 'Oblíquos' ? HIGHLIGHT : '#33485C'}
            />
          </Svg>
        );

      // ==================== TRONCO POSTERIOR ====================
      case 'Costas':
      case 'Trapézio':
      case 'Lombar':
        return (
          <Svg width={size * 0.82} height={size * 0.82} viewBox="0 0 64 64">
            {/* Cabeça */}
            <Circle cx="32" cy="10" r="5" fill={BODY_BASE} />
            {/* Tronco Base */}
            <Path
              d="M17 21 L27 16 H37 L47 21 L43 47 L39 58 H25 L21 47 Z"
              fill={BODY_BASE}
              stroke={BODY_STROKE}
              strokeWidth="1"
            />
            {/* Braços */}
            <Path d="M16 22 L10 40 L14 42 L19 27 Z" fill={BODY_BASE} />
            <Path d="M48 22 L54 40 L50 42 L45 27 Z" fill={BODY_BASE} />

            {/* Trapézio */}
            <Path
              d="M27 16 H37 L43 22 L32 33 L21 22 Z"
              fill={category === 'Trapézio' ? HIGHLIGHT : '#33485C'}
            />

            {/* Latíssimo do Dorso (Costas) */}
            <Path
              d="M20 24 L30 33 L28 44 L22 39 Z"
              fill={category === 'Costas' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M44 24 L34 33 L36 44 L42 39 Z"
              fill={category === 'Costas' ? HIGHLIGHT : '#33485C'}
            />

            {/* Lombar (Eretores) */}
            <Path
              d="M32 38 L37 44 L32 51 L27 44 Z"
              fill={category === 'Lombar' ? HIGHLIGHT : '#33485C'}
            />
          </Svg>
        );

      // ==================== BRAÇO / ANTEBRAÇO ====================
      case 'Bíceps':
      case 'Tríceps':
      case 'Antebraços':
        return (
          <Svg width={size * 0.82} height={size * 0.82} viewBox="0 0 64 64">
            {/* Ombro e Braço */}
            <Circle cx="24" cy="16" r="7" fill={BODY_BASE} />
            <Path
              d="M19 20 L29 19 L34 36 L23 38 Z"
              fill={BODY_BASE}
            />
            {/* Antebraço e Punho */}
            <Path
              d="M24 37 L34 36 L47 26 L51 30 L35 45 L25 43 Z"
              fill={BODY_BASE}
            />
            <Circle cx="50" cy="27" r="3.5" fill={BODY_BASE} />

            {/* Bíceps */}
            <Ellipse
              cx="29"
              cy="28"
              rx="4.2"
              ry="6.5"
              transform="rotate(-14 29 28)"
              fill={category === 'Bíceps' ? HIGHLIGHT : '#33485C'}
            />

            {/* Tríceps */}
            <Path
              d="M19 22 C17 28 18 34 22 37 L24 27 Z"
              fill={category === 'Tríceps' ? HIGHLIGHT : '#33485C'}
            />

            {/* Antebraços */}
            <Path
              d="M29 37 L44 27 L47 30 L34 42 Z"
              fill={category === 'Antebraços' ? HIGHLIGHT : '#33485C'}
            />
          </Svg>
        );

      // ==================== MEMBROS INFERIORES FRONTAIS ====================
      case 'Quadríceps':
      case 'Adutores':
        return (
          <Svg width={size * 0.82} height={size * 0.82} viewBox="0 0 64 64">
            {/* Quadril e Pernas Base */}
            <Path
              d="M19 10 H45 L47 22 L43 38 L41 56 H35 L33 38 L32 26 L31 38 L29 56 H23 L21 38 L17 22 Z"
              fill={BODY_BASE}
              stroke={BODY_STROKE}
              strokeWidth="1"
            />

            {/* Quadríceps */}
            <Path
              d="M20 18 C24 17 28 19 29 24 L28 36 L22 36 L19 25 Z"
              fill={category === 'Quadríceps' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M44 18 C40 17 36 19 35 24 L36 36 L42 36 L45 25 Z"
              fill={category === 'Quadríceps' ? HIGHLIGHT : '#33485C'}
            />

            {/* Adutores (Parte Interna) */}
            <Path
              d="M27 19 L31.5 23 L30 35 L27.5 33 Z"
              fill={category === 'Adutores' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M37 19 L32.5 23 L34 35 L36.5 33 Z"
              fill={category === 'Adutores' ? HIGHLIGHT : '#33485C'}
            />
          </Svg>
        );

      // ==================== MEMBROS INFERIORES POSTERIORES ====================
      case 'Glúteos':
      case 'Posteriores':
      case 'Abdutores':
      case 'Panturrilhas':
        return (
          <Svg width={size * 0.82} height={size * 0.82} viewBox="0 0 64 64">
            {/* Quadril e Pernas Base */}
            <Path
              d="M19 10 H45 L47 22 L43 38 L41 56 H35 L33 38 L32 26 L31 38 L29 56 H23 L21 38 L17 22 Z"
              fill={BODY_BASE}
              stroke={BODY_STROKE}
              strokeWidth="1"
            />

            {/* Glúteos */}
            <Path
              d="M20 13 H31.5 V23 C27 25 21 23 19.5 19 Z"
              fill={category === 'Glúteos' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M44 13 H32.5 V23 C37 25 43 23 44.5 19 Z"
              fill={category === 'Glúteos' ? HIGHLIGHT : '#33485C'}
            />

            {/* Abdutores (Lateral do Quadril) */}
            <Path
              d="M18 14 L21 16 L20.5 26 L17.5 23 Z"
              fill={category === 'Abdutores' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M46 14 L43 16 L43.5 26 L46.5 23 Z"
              fill={category === 'Abdutores' ? HIGHLIGHT : '#33485C'}
            />

            {/* Posteriores de Coxa */}
            <Path
              d="M22 25 H30 L29 36 H22.5 Z"
              fill={category === 'Posteriores' ? HIGHLIGHT : '#33485C'}
            />
            <Path
              d="M42 25 H34 L35 36 H41.5 Z"
              fill={category === 'Posteriores' ? HIGHLIGHT : '#33485C'}
            />

            {/* Panturrilhas */}
            <Ellipse
              cx="26"
              cy="45"
              rx="3.2"
              ry="6.5"
              fill={category === 'Panturrilhas' ? HIGHLIGHT : '#33485C'}
            />
            <Ellipse
              cx="38"
              cy="45"
              rx="3.2"
              ry="6.5"
              fill={category === 'Panturrilhas' ? HIGHLIGHT : '#33485C'}
            />
          </Svg>
        );

      default:
        return <Ionicons name="barbell-outline" size={size * 0.5} color={HIGHLIGHT} />;
    }
  };

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {renderAnatomy()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#131D2B',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
});