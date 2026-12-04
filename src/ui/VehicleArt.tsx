import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { colors } from './theme';

/**
 * Side-view vehicle illustrations, drawn in the MABS palette. Used wherever a
 * rider picks a vehicle, so the choice reads at a glance (a bus looks like a
 * bus) instead of five near-identical line icons.
 *
 * `paint` is the body colour: gold by default, or a car's real colour.
 */
export type VehicleKind = 'saloon' | 'suv' | 'pickup' | 'minivan' | 'bus';

const KINDS: Record<VehicleKind, { body: string; windows: string[]; wheels: [number, number]; extra?: 'bed' | 'busWindows' }> = {
  saloon: {
    body: 'M10 38 Q10 30 18 29 L34 27 L46 16 Q50 13 56 13 L76 13 Q82 13 86 17 L96 27 L106 29 Q112 30 112 36 L112 40 Q112 42 110 42 L12 42 Q10 42 10 40 Z',
    windows: ['M50 17 L63 17 L63 27 L41 27 Z', 'M66 17 L77 17 Q81 17 84 20 L91 27 L66 27 Z'],
    wheels: [30, 92],
  },
  suv: {
    body: 'M8 40 L8 28 Q8 24 13 23 L26 22 L36 10 Q38 8 42 8 L92 8 Q97 8 99 12 L104 22 L108 23 Q112 24 112 29 L112 40 Q112 42 110 42 L10 42 Q8 42 8 40 Z',
    windows: ['M40 12 L61 12 L61 22 L32 22 Z', 'M64 12 L95 12 L99 22 L64 22 Z'],
    wheels: [28, 92],
  },
  pickup: {
    body: 'M8 40 L8 30 Q8 26 12 25 L30 24 L40 11 Q42 9 46 9 L64 9 Q67 9 67 12 L67 24 L112 24 L112 40 Q112 42 110 42 L10 42 Q8 42 8 40 Z',
    windows: ['M44 13 L63 13 L63 23 L35 23 Z'],
    wheels: [27, 93],
    extra: 'bed',
  },
  minivan: {
    body: 'M8 40 L8 26 Q8 22 12 20 L28 10 Q31 8 35 8 L104 8 Q110 8 111 14 L112 40 Q112 42 110 42 L10 42 Q8 42 8 40 Z',
    windows: ['M33 12 L50 12 L50 22 L19 22 Z', 'M53 12 L75 12 L75 22 L53 22 Z', 'M78 12 L104 12 Q107 12 107 15 L107 22 L78 22 Z'],
    wheels: [27, 93],
  },
  bus: {
    body: 'M6 40 L6 12 Q6 6 12 6 L108 6 Q114 6 114 12 L114 40 Q114 42 112 42 L8 42 Q6 42 6 40 Z',
    windows: [],
    wheels: [28, 94],
    extra: 'busWindows',
  },
};

const GLASS = '#2E3B45';

export function kindFor(vehicleType?: string): VehicleKind {
  return (['saloon', 'suv', 'pickup', 'minivan', 'bus'] as const).includes(vehicleType as VehicleKind)
    ? (vehicleType as VehicleKind)
    : vehicleType === 'offroad' ? 'suv' : vehicleType === 'group' ? 'minivan' : 'saloon';
}

export function VehicleArt({ type, width = 96, paint = colors.gold, muted }: {
  type?: string; width?: number; paint?: string; muted?: boolean;
}) {
  const k = KINDS[kindFor(type)];
  const height = (width * 52) / 120;
  return (
    <Svg width={width} height={height} viewBox="0 0 120 52">
      <G opacity={muted ? 0.45 : 1}>
        <Ellipse cx={60} cy={47} rx={52} ry={3.5} fill="rgba(36,20,10,0.12)" />
        <Path d={k.body} fill={paint} stroke="rgba(36,20,10,0.18)" strokeWidth={0.8} />
        {/* lower trim gives the body some depth */}
        <Rect x={8} y={36} width={104} height={4} rx={2} fill="rgba(36,20,10,0.14)" />
        {k.windows.map((d) => <Path key={d} d={d} fill={GLASS} />)}
        {k.windows.map((d) => <Path key={`${d}h`} d={d} fill="#FFFFFF" opacity={0.12} />)}
        {k.extra === 'busWindows'
          ? [12, 30, 48, 66, 84, 100].map((x) => <Rect key={x} x={x} y={11} width={x === 100 ? 10 : 15} height={12} rx={2} fill={GLASS} />)
          : null}
        {k.extra === 'bed' ? <Rect x={70} y={22} width={42} height={3} rx={1.5} fill="rgba(36,20,10,0.35)" /> : null}
        {/* lights */}
        <Rect x={k.extra === 'busWindows' ? 110 : 107} y={29} width={4} height={4} rx={1.5} fill="#FFF4C2" />
        <Rect x={k.extra === 'busWindows' ? 6 : 9} y={30} width={3} height={4} rx={1.5} fill="#E0533D" />
        {k.wheels.map((x) => (
          <G key={x}>
            <Circle cx={x} cy={42} r={9} fill={colors.espresso} />
            <Circle cx={x} cy={42} r={4} fill="#D9D2C7" />
          </G>
        ))}
      </G>
    </Svg>
  );
}
