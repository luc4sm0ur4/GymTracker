import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import Svg, { Circle, Path, Rect, Line, Ellipse } from 'react-native-svg';
import { MuscleGroupIcon } from './MuscleGroupIcon';
import { localDbService } from '../services/localDbService';
import { EXERCISE_MEDIA_MAP } from '../data/exerciseMediaMap';

interface ExerciseMediaPreviewProps {
  exerciseId?: number;
  exerciseName?: string;
  category: string;
  gifUrl?: string | null;
  variant?: 'thumbnail' | 'stage';
  contentFit?: 'contain' | 'cover';
}

const MUSCLE_ACTIVE = '#FF5722';
const FIGURE_BODY = '#CBD5E1';
const FIGURE_DARK = '#475569';
const MACHINE_GRAY = '#94A3B8';

function BiomechanicalLoop({ category, size }: { category: string; size: number }) {
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const translateY = pulse.interpolate({ inputRange: [0, 1], outputRange: [3, -4] });
  const translateX = pulse.interpolate({ inputRange: [0, 1], outputRange: [-3, 4] });
  const scaleActive = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.04] });

  if (['Peito', 'Ombros', 'Tríceps'].includes(category)) {
    return (
      <View
        style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}
      >
        <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 80 80">
          <Rect
            x="14"
            y="18"
            width="12"
            height="44"
            rx="2"
            fill="#E2E8F0"
            stroke={MACHINE_GRAY}
            strokeWidth="1.5"
          />
          <Rect x="28" y="28" width="6" height="24" rx="2" fill={FIGURE_DARK} />
          <Rect x="32" y="48" width="20" height="5" rx="2" fill={FIGURE_DARK} />
          <Path d="M48 50 L54 68 H49 L44 53 Z" fill={FIGURE_BODY} />
          <Circle cx="38" cy="21" r="5" fill={FIGURE_BODY} />
          <Path d="M33 27 H43 L44 48 H34 Z" fill={FIGURE_BODY} />
          {category === 'Peito' && (
            <Path d="M37 29 C41 29 44 31 44 35 C41 36 37 35 37 32 Z" fill={MUSCLE_ACTIVE} />
          )}
          {category === 'Ombros' && <Circle cx="38" cy="29" r="4.2" fill={MUSCLE_ACTIVE} />}
          {category === 'Tríceps' && (
            <Rect x="36" y="31" width="4" height="9" rx="2" fill={MUSCLE_ACTIVE} />
          )}
        </Svg>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { justifyContent: 'center', alignItems: 'center', transform: [{ translateX }] },
          ]}
        >
          <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 80 80">
            <Line
              x1="38"
              y1="30"
              x2="56"
              y2="33"
              stroke={FIGURE_DARK}
              strokeWidth="4"
              strokeLinecap="round"
            />
            <Line
              x1="54"
              y1="25"
              x2="58"
              y2="41"
              stroke={MACHINE_GRAY}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      </View>
    );
  }

  if (['Costas', 'Bíceps', 'Antebraços', 'Trapézio'].includes(category)) {
    return (
      <View
        style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}
      >
        <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 80 80">
          <Rect
            x="16"
            y="12"
            width="6"
            height="56"
            rx="2"
            fill="#E2E8F0"
            stroke={MACHINE_GRAY}
            strokeWidth="1.2"
          />
          <Line x1="19" y1="14" x2="44" y2="14" stroke={MACHINE_GRAY} strokeWidth="2.5" />
          <Rect x="36" y="52" width="18" height="5" rx="2" fill={FIGURE_DARK} />
          <Path d="M50 54 L54 68 H49 L46 56 Z" fill={FIGURE_BODY} />
          <Circle cx="44" cy="26" r="5" fill={FIGURE_BODY} />
          <Path d="M39 32 H49 L48 52 H40 Z" fill={FIGURE_BODY} />
          {(category === 'Costas' || category === 'Trapézio') && (
            <Path d="M39 33 L46 35 L44 46 L39 43 Z" fill={MUSCLE_ACTIVE} />
          )}
          {(category === 'Bíceps' || category === 'Antebraços') && (
            <Ellipse cx="44" cy="36" rx="3" ry="5" fill={MUSCLE_ACTIVE} />
          )}
        </Svg>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { justifyContent: 'center', alignItems: 'center', transform: [{ translateY }] },
          ]}
        >
          <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 80 80">
            <Line x1="44" y1="14" x2="44" y2="23" stroke={MACHINE_GRAY} strokeWidth="1.5" />
            <Line
              x1="36"
              y1="23"
              x2="52"
              y2="23"
              stroke={FIGURE_DARK}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <Line
              x1="42"
              y1="33"
              x2="37"
              y2="23"
              stroke={FIGURE_DARK}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <Line
              x1="46"
              y1="33"
              x2="51"
              y2="23"
              stroke={FIGURE_DARK}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      </View>
    );
  }

  if (
    ['Quadríceps', 'Glúteos', 'Posteriores', 'Adutores', 'Abdutores', 'Panturrilhas'].includes(
      category
    )
  ) {
    return (
      <View
        style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}
      >
        <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 80 80">
          <Line
            x1="20"
            y1="68"
            x2="60"
            y2="68"
            stroke={MACHINE_GRAY}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Path d="M38 48 L41 67 H35 L33 48 Z" fill={FIGURE_BODY} />
          {category === 'Panturrilhas' && (
            <Ellipse cx="36" cy="57" rx="2.8" ry="6" fill={MUSCLE_ACTIVE} />
          )}
        </Svg>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { justifyContent: 'center', alignItems: 'center', transform: [{ translateY }] },
          ]}
        >
          <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 80 80">
            <Circle cx="42" cy="17" r="4.8" fill={FIGURE_BODY} />
            <Path d="M36 23 L45 24 L42 42 L33 40 Z" fill={FIGURE_BODY} />
            <Line
              x1="25"
              y1="24"
              x2="53"
              y2="24"
              stroke={FIGURE_DARK}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <Circle cx="25" cy="24" r="4" fill={MACHINE_GRAY} />
            <Circle cx="53" cy="24" r="4" fill={MACHINE_GRAY} />
            <Path d="M33 39 L44 41 L42 51 L31 48 Z" fill={FIGURE_BODY} />
            {(category === 'Quadríceps' ||
              category === 'Adutores' ||
              category === 'Abdutores') && (
              <Path d="M38 40 L44 41 L42 50 L37 49 Z" fill={MUSCLE_ACTIVE} />
            )}
            {(category === 'Glúteos' || category === 'Posteriores') && (
              <Path d="M31 39 L37 40 L36 49 L30 47 Z" fill={MUSCLE_ACTIVE} />
            )}
          </Svg>
        </Animated.View>
      </View>
    );
  }

  return (
    <View
      style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}
    >
      <Animated.View style={{ transform: [{ scale: scaleActive }] }}>
        <Svg width={size * 0.88} height={size * 0.88} viewBox="0 0 80 80">
          <Line
            x1="16"
            y1="62"
            x2="64"
            y2="62"
            stroke={MACHINE_GRAY}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <Circle cx="24" cy="44" r="5" fill={FIGURE_BODY} />
          <Path d="M29 45 L50 47 L58 58 H52 L46 51 L29 50 Z" fill={FIGURE_BODY} />
          <Rect x="33" y="45" width="14" height="5.5" rx="2.5" fill={MUSCLE_ACTIVE} />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function ExerciseMediaPreview({
  exerciseId,
  exerciseName,
  category,
  variant = 'thumbnail',
  contentFit = 'contain',
}: ExerciseMediaPreviewProps) {
  const [resolvedSource, setResolvedSource] = useState<
    React.ComponentProps<typeof ExpoImage>['source'] | null
  >(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);

    let nameToLookup = exerciseName;

    if (!nameToLookup && exerciseId) {
      const found = localDbService.getExerciseById(exerciseId);
      if (found?.name) {
        nameToLookup = found.name;
      }
    }

    // Busca exclusivamente o asset 100% embutido no pacote do aplicativo (assets/exercises/*.webp)
    if (nameToLookup && EXERCISE_MEDIA_MAP[nameToLookup]) {
      const bundledSource = EXERCISE_MEDIA_MAP[nameToLookup];
      setResolvedSource(bundledSource as React.ComponentProps<typeof ExpoImage>['source']);
      return;
    }

    setResolvedSource(null);
  }, [exerciseId, exerciseName]);

  const isThumbnail = variant === 'thumbnail';
  const showBundledMedia = Boolean(resolvedSource && !imgError);

  return (
    <View style={isThumbnail ? styles.thumbWrapper : styles.stageWrapper}>
      <View style={isThumbnail ? styles.thumbWhiteCard : styles.stageWhiteCard}>
        {showBundledMedia ? (
          <ExpoImage
            source={resolvedSource!}
            style={styles.mediaFill}
            contentFit={contentFit}
            autoplay={true}
            cachePolicy="memory-disk"
            onError={() => setImgError(true)}
          />
        ) : (
          <BiomechanicalLoop category={category} size={isThumbnail ? 58 : 210} />
        )}
      </View>

      {isThumbnail && (
        <View style={styles.anatomyCornerBadge}>
          <MuscleGroupIcon category={category} size={24} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  thumbWrapper: {
    width: 62,
    height: 68,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbWhiteCard: {
    width: 58,
    height: 64,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  anatomyCornerBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#0B0E14',
    backgroundColor: '#131D2B',
    overflow: 'hidden',
  },
  stageWrapper: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stageWhiteCard: {
    width: '100%',
    height: '100%',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mediaFill: {
    width: '100%',
    height: '100%',
  },
});
