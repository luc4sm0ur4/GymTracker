import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, LayoutChangeEvent } from 'react-native';
import Svg, {
  Path,
  Circle,
  Line,
  Text as SvgText,
  Defs,
  LinearGradient,
  Stop,
  G,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

export interface ChartDataPoint {
  date: string;
  shortDate: string;
  value: number;
  secondaryLabel?: string;
}

interface ProgressChartProps {
  data: ChartDataPoint[];
  unit?: string;
  accentColor?: string;
  metricTitle: string;
}

export function ProgressChart({
  data,
  unit = 'kg',
  accentColor = '#00ff00',
  metricTitle,
}: ProgressChartProps) {
  const [chartWidth, setChartWidth] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number>(
    Math.max(0, data.length - 1)
  );

  useEffect(() => {
    const nextIdx = Math.max(0, data.length - 1);
    setSelectedIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  }, [data.length]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const width = Math.floor(event.nativeEvent.layout.width);
    if (width > 0 && width !== chartWidth) {
      setChartWidth(width);
    }
  };

  const chartHeight = 205;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 30;

  const geometry = useMemo(() => {
    if (chartWidth <= 0 || data.length === 0) return null;

    const plotWidth = Math.max(10, chartWidth - padLeft - padRight);
    const plotHeight = Math.max(10, chartHeight - padTop - padBottom);

    const values = data.map((d) => d.value);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);

    let domainMin: number;
    let domainMax: number;

    if (rawMax === rawMin) {
      const margin = rawMax > 0 ? Math.max(2.5, Math.round(rawMax * 0.1)) : 10;
      domainMin = Math.max(0, rawMin - margin);
      domainMax = rawMax + margin;
    } else {
      const span = rawMax - rawMin;
      domainMin = Math.max(0, rawMin - span * 0.15);
      domainMax = rawMax + span * 0.15;
    }

    const domainSpan = Math.max(1, domainMax - domainMin);

    const coords = data.map((point, index) => {
      const x =
        data.length === 1
          ? padLeft + plotWidth / 2
          : padLeft + (index / (data.length - 1)) * plotWidth;
      const ratio = (point.value - domainMin) / domainSpan;
      const y = padTop + plotHeight - ratio * plotHeight;
      return { x, y, point, index };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const baselineY = padTop + plotHeight;
    const areaPath =
      coords.length >= 2
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(
            1
          )} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : '';

    const yTicks = [0, 0.5, 1].map((t) => {
      const val = domainMin + t * domainSpan;
      const y = padTop + plotHeight - t * plotHeight;
      return {
        y,
        label: val >= 1000 ? `${(val / 1000).toFixed(1)}t` : `${Math.round(val)}`,
      };
    });

    const xLabelIndices = new Set<number>([0, data.length - 1]);
    if (data.length >= 4) {
      xLabelIndices.add(Math.floor((data.length - 1) / 2));
    }

    return {
      coords,
      linePath,
      areaPath,
      yTicks,
      xLabelIndices,
      baselineY,
      plotWidth,
    };
  }, [chartWidth, data]);

  if (data.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="analytics-outline" size={34} color="#334155" />
        <Text style={styles.emptyTitle}>Sem registros para este exercício</Text>
        <Text style={styles.emptySubtitle}>
          Conclua pelo menos uma sessão com este exercício para acompanhar sua evolução.
        </Text>
      </View>
    );
  }

  const safeIndex = Math.min(selectedIndex, data.length - 1);
  const activeItem = data[safeIndex];
  const prevItem = safeIndex > 0 ? data[safeIndex - 1] : null;
  const delta = prevItem
    ? Math.round((activeItem.value - prevItem.value) * 100) / 100
    : null;

  return (
    <View style={styles.wrapper} onLayout={handleLayout}>
      {/* Banner do ponto selecionado */}
      <View style={styles.inspectorBar}>
        <View>
          <Text style={styles.inspectorLabel}>
            {metricTitle.toUpperCase()} • {activeItem.date}
          </Text>
          <View style={styles.inspectorValueRow}>
            <Text style={[styles.inspectorValue, { color: accentColor }]}>
              {activeItem.value.toLocaleString('pt-BR')} {unit}
            </Text>

            {delta !== null && delta !== 0 && (
              <View
                style={[
                  styles.deltaBadge,
                  delta > 0 ? styles.deltaPositive : styles.deltaNegative,
                ]}
              >
                <Ionicons
                  name={delta > 0 ? 'trending-up' : 'trending-down'}
                  size={12}
                  color={delta > 0 ? '#00ff00' : '#F87171'}
                />
                <Text
                  style={[
                    styles.deltaText,
                    { color: delta > 0 ? '#00ff00' : '#F87171' },
                  ]}
                >
                  {delta > 0 ? `+${delta}` : delta} {unit}
                </Text>
              </View>
            )}
          </View>
        </View>

        {activeItem.secondaryLabel && (
          <View style={styles.detailPill}>
            <Text style={styles.detailPillText}>{activeItem.secondaryLabel}</Text>
          </View>
        )}
      </View>

      {/* Área SVG */}
      {geometry && (
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <LinearGradient id="progressAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
              <Stop offset="100%" stopColor={accentColor} stopOpacity="0.0" />
            </LinearGradient>
          </Defs>

          {/* Linhas de grade horizontais + Eixo Y */}
          {geometry.yTicks.map((tick, idx) => (
            <G key={`ytick-${idx}`}>
              <Line
                x1={padLeft}
                y1={tick.y}
                x2={chartWidth - padRight}
                y2={tick.y}
                stroke="#1E293B"
                strokeWidth="1"
                strokeDasharray={idx === 0 ? undefined : '4 4'}
              />
              <SvgText
                x={padLeft - 8}
                y={tick.y + 4}
                fill="#64748B"
                fontSize="10"
                fontWeight="bold"
                textAnchor="end"
              >
                {tick.label}
              </SvgText>
            </G>
          ))}

          {/* Preenchimento sob a curva */}
          {geometry.areaPath !== '' && (
            <Path d={geometry.areaPath} fill="url(#progressAreaGrad)" />
          )}

          {/* Linha de tendência */}
          {geometry.coords.length >= 2 && (
            <Path
              d={geometry.linePath}
              fill="none"
              stroke={accentColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Guia vertical do ponto ativo */}
          {geometry.coords[safeIndex] && (
            <Line
              x1={geometry.coords[safeIndex].x}
              y1={padTop}
              x2={geometry.coords[safeIndex].x}
              y2={geometry.baselineY}
              stroke={accentColor}
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Pontos da série + Eixo X */}
          {geometry.coords.map(({ x, y, point, index }) => {
            const isSelected = index === safeIndex;
            const showXLabel = geometry.xLabelIndices.has(index);

            return (
              <G key={`pt-${index}`}>
                {showXLabel && (
                  <SvgText
                    x={x}
                    y={chartHeight - 8}
                    fill={isSelected ? '#FFFFFF' : '#64748B'}
                    fontSize="10"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {point.shortDate}
                  </SvgText>
                )}

                {isSelected && (
                  <Circle
                    cx={x}
                    cy={y}
                    r={9}
                    fill={accentColor}
                    fillOpacity="0.22"
                  />
                )}

                <Circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 5 : 3.5}
                  fill={isSelected ? accentColor : '#0B0E14'}
                  stroke={accentColor}
                  strokeWidth={isSelected ? 2.5 : 2}
                />

                {/* Área de toque ampliada */}
                <Circle
                  cx={x}
                  cy={y}
                  r={18}
                  fill="transparent"
                  onPress={() => setSelectedIndex(index)}
                />
              </G>
            );
          })}
        </Svg>
      )}

      {data.length === 1 && (
        <Text style={styles.singlePointHint}>
          Registre mais uma sessão deste exercício para traçar a linha de evolução.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  inspectorBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0B0E14',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 8,
  },
  inspectorLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.4,
  },
  inspectorValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  inspectorValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  deltaPositive: {
    backgroundColor: 'rgba(0, 255, 0, 0.12)',
  },
  deltaNegative: {
    backgroundColor: 'rgba(248, 113, 113, 0.14)',
  },
  deltaText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  detailPill: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  detailPillText: {
    color: '#CBD5E1',
    fontSize: 11,
    fontWeight: 'bold',
  },
  singlePointHint: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 10,
  },
  emptySubtitle: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});