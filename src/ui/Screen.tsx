import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/tokens';

import { IconButton } from './IconButton';
import { Txt } from './Txt';

type Props = {
  children: ReactNode;
  /** Barra do topo. Use `Header` ou um cabeçalho próprio. */
  header?: ReactNode;
  footer?: ReactNode;
  gap?: number;
};

/** Estrutura comum: topo fixo, conteúdo rolável e ações presas embaixo. */
export function Screen({ children, header, footer, gap = 20 }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + 8 }}>{header}</View>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { gap }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) + 8 }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

export function goBack(fallback: '/' | '/boas-vindas' = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function Header({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      {onBack ? <IconButton icon="back" label="Voltar" onPress={onBack} /> : <View style={styles.side} />}
      <Txt variant="bar" accessibilityRole="header" style={styles.flex} center>{title}</Txt>
      {right ?? <View style={styles.side} />}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 28 },
  footer: { gap: 10, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 8 },
  side: { width: 44, height: 44 },
});
