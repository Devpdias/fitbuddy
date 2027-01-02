import { useEffect, useState, type ComponentRef, type Ref } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fonts, radius } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { IconButton } from './IconButton';
import { Txt } from './Txt';

type Props = Omit<TextInputProps, 'style' | 'secureTextEntry'> & {
  label: string;
  icon?: IconName;
  /** Unidade mostrada no fim do campo. */
  suffix?: string;
  error?: string;
  password?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function Field({ label, icon, suffix, error, password = false, ref, ...input }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.wrap}>
      <Txt variant="label">{label}</Txt>
      <View style={[styles.box, error ? styles.boxError : null]}>
        {icon ? <Icon name={icon} size={20} color={colors.textSoft} /> : null}
        <TextInput
          ref={ref}
          accessibilityLabel={suffix ? `${label}, em ${suffix}` : label}
          accessibilityHint={error}
          placeholderTextColor={colors.textSoft}
          maxFontSizeMultiplier={1.4}
          secureTextEntry={password && !visible}
          {...input}
          style={styles.input}
        />
        {suffix ? <Txt variant="label" color={colors.textSoft} style={styles.suffix} importantForAccessibility="no" accessibilityElementsHidden>{suffix}</Txt> : null}
        {password ? (
          <IconButton icon="eye" label={visible ? 'Ocultar senha' : 'Mostrar senha'} onPress={() => setVisible(!visible)} />
        ) : null}
      </View>
      {error ? <InlineError message={error} /> : null}
    </View>
  );
}

export function InlineError({ message }: { message: string }) {
  // accessibilityLiveRegion só existe no Android.
  useEffect(() => {
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return (
    <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="info" size={16} color={colors.error} />
      <Txt variant="small" color={colors.error} style={styles.errorText}>{message}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  box: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 6,
    borderRadius: radius.field, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.white,
  },
  boxError: { borderColor: colors.errorLine },
  input: {
    flex: 1, minWidth: 0, paddingVertical: 10, fontFamily: fonts.bold, fontSize: 17, color: colors.text,
    outlineWidth: 0,
  },
  suffix: { paddingRight: 8 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  errorText: { flex: 1, fontFamily: fonts.bold },
});
