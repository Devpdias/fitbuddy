import { StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

function Paw({ transform }: { transform: string }) {
  return (
    <G transform={transform} fill={colors.line}>
      <Ellipse cx={0} cy={8} rx={12} ry={10} />
      <Circle cx={-14} cy={-6} r={5} />
      <Circle cx={-5} cy={-13} r={5.5} />
      <Circle cx={7} cy={-13} r={5.5} />
      <Circle cx={15} cy={-5} r={5} />
    </G>
  );
}

/** Paisagem da abertura, com as curvas do mockup. Preenche a tela ancorada embaixo. */
export function Landscape() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice">
      <Paw transform="translate(44 92) rotate(-16)" />
      <Paw transform="translate(346 300) rotate(20)" />
      <Paw transform="translate(38 372) rotate(-8) scale(0.8)" />
      <Path d="M0 548 C24 516 62 522 78 552 C104 538 126 556 128 584 L128 700 L0 700Z" fill={colors.greenSoft} />
      <Path d="M390 536 C362 506 326 516 314 546 C288 536 268 556 268 586 L268 700 L390 700Z" fill={colors.greenSoft} />
      <Path d="M0 622 C90 566 300 566 390 622 L390 844 L0 844Z" fill={colors.greenLight} />
      <Path d="M0 668 C110 628 280 628 390 668 L390 844 L0 844Z" fill={colors.hillFront} />
      <Ellipse cx={205} cy={599} rx={89} ry={11} fill={colors.hillShadow} />
    </Svg>
  );
}

export function Leaf() {
  return (
    <Svg width={58} height={58} viewBox="0 0 58 58">
      <Path d="M50 5C29 6 10 13 8 32c-1 8 3 15 8 18 18 5 33-4 35-24 .6-8 0-15-1-21Z" fill={colors.green} />
      <Path d="M12 53C17 38 27 25 41 16" stroke={colors.cream} strokeWidth={3.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
