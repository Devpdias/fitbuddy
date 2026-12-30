import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import { Checkbox } from '@/ui/Checkbox';
import { Txt } from '@/ui/Txt';

type Props = { accepted: boolean; onChange: (accepted: boolean) => void; error?: string };

/** Mudou o texto? Troque TEEN_NOTICE_VERSION, que fica gravada junto com o aceite. */
export function TeenNotice({ accepted, onChange, error }: Props) {
  return (
    <View style={styles.card}>
      <Txt variant="strong">Você tem menos de 18 anos</Txt>
      <Txt color={colors.text}>
        Converse com seu responsável antes de usar o FitBuddy. O app ajuda a acompanhar sua rotina e não substitui médico nem
        nutricionista. Seus dados de saúde são privados e não são usados para publicidade.
      </Txt>
      <Checkbox label="Li o aviso e meu responsável está de acordo com o uso do app." checked={accepted} onChange={onChange} error={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cream, borderRadius: radius.item, padding: 16, gap: 10 },
});
