import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from '@/theme/tokens';

/** Traços copiados dos mockups: grade de 24, linha de 2 px, pontas redondas. */
const icons = {
  back: <Path d="M20 12H4M11 5l-7 7 7 7" />,
  next: <Path d="m9 5 7 7-7 7" />,
  arrow: <Path d="M4 12h16M13 5l7 7-7 7" />,
  check: <Path d="m5 12.5 4.5 4.5L19 7.500" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  minus: <Path d="M5 12h14" />,
  user: <><Circle cx={12} cy={8} r={4} /><Path d="M4.500 20.500c.5-4 3.500-6 7.500-6s7 2 7.500 6" /></>,
  mail: <><Rect x={3} y={5.5} width={18} height={13.5} rx={3} /><Path d="m4 8 8 6 8-6" /></>,
  lock: <><Rect x={5} y={11} width={14} height={9.5} rx={2.5} /><Path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  eye: <><Path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><Circle cx={12} cy={12} r={3} /></>,
  info: <><Circle cx={12} cy={12} r={8.5} /><Path d="M12 11v5M12 8v.1" /></>,
  calendar: <><Rect x={3.5} y={5} width={17} height={15.5} rx={3} /><Path d="M3.500 10h17M8 3v4M16 3v4" /></>,
  target: <><Circle cx={12} cy={12} r={8.5} /><Circle cx={12} cy={12} r={4.5} /><Path d="M12 12v.1" /></>,
  home: <Path d="M3 11.500 12 4l9 7.500V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" />,
  food: <Path d="M7 3v7a2.500 2.500 0 0 1-5 0V3M4.500 3v18M17 21v-7h-3V8c0-3 1.500-5 3-5Z" transform="translate(2 0)" />,
  dumbbell: <Path d="M7 12h10M6 7v10M18 7v10M3 9.500v5M21 9.500v5" />,
  trophy: <Path d="M7 4h10v5a5 5 0 0 1-10 0ZM7 5H4c0 3 1 5 3.500 5M17 5h3c0 3-1 5-3.500 5M12 14v4M8 21h8M9.500 18h5V21h-5Z" />,
  pencil: <Path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19ZM14 6.500l3.500 3.500" />,
  ruler: <Path d="m3 16.500 13.500-13.500 4.500 4.500L7.500 21ZM7 12.500l2 2M10 9.500l2 2M13 6.500l2 2" />,
  sliders: <><Path d="M3 8h9M18 8h3M3 16h3M12 16h9" /><Circle cx={15} cy={8} r={2.5} /><Circle cx={9} cy={16} r={2.5} /></>,
  shield: <><Path d="M12 3.500 19.500 6v5.500c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9V6Z" /><Path d="m9 12 2.200 2.200L15.200 10" /></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof icons;

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number };

export function Icon({ name, size = 24, color = colors.text, strokeWidth = 2 }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </Svg>
  );
}
