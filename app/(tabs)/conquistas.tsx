import { Message } from '@/ui/Message';
import { Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Achievements() {
  return (
    <Screen header={<Txt variant="title" accessibilityRole="header" style={{ paddingHorizontal: 20, paddingVertical: 6 }}>Conquistas</Txt>}>
      <Message mascot="balu" state="sleeping" title="O Balu ainda está cochilando">Em breve suas medalhas, desafios e moedas aparecem aqui.</Message>
    </Screen>
  );
}
