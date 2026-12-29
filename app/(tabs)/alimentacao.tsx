import { Message } from '@/ui/Message';
import { Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Nutrition() {
  return (
    <Screen header={<Txt variant="title" accessibilityRole="header" style={{ paddingHorizontal: 20, paddingVertical: 6 }}>Alimentação</Txt>}>
      <Message mascot="nino" state="thinking" title="O diário está quase pronto">Em breve você registra suas refeições aqui, e o Nino soma os nutrientes.</Message>
    </Screen>
  );
}
