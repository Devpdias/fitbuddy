import { Text, type TextProps, type TextStyle } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

const variants = {
  hero: { fontFamily: fonts.title, fontSize: 30, lineHeight: 35 },
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 33 },
  heading: { fontFamily: fonts.title, fontSize: 25, lineHeight: 29 },
  bar: { fontFamily: fonts.title, fontSize: 20, lineHeight: 24 },
  section: { fontFamily: fonts.title, fontSize: 19, lineHeight: 23 },
  strong: { fontFamily: fonts.extra, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.textSoft },
  label: { fontFamily: fonts.extra, fontSize: 15, lineHeight: 20 },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: colors.textSoft },
} satisfies Record<string, TextStyle>;

export type TxtProps = TextProps & {
  variant?: keyof typeof variants;
  color?: string;
  center?: boolean;
};

export function Txt({ variant = 'body', color, center, style, ...rest }: TxtProps) {
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[{ color: colors.text }, variants[variant], center && { textAlign: 'center' }, color ? { color } : null, style]}
    />
  );
}
