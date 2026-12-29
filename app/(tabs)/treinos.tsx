import { Message } from '@/ui/Message';
import { Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Workouts() {
  return (
    <Screen header={<Txt variant="title" accessibilityRole="header" style={{ paddingHorizontal: 20, paddingVertical: 6 }}>Treinos</Txt>}>
      <Message mascot="miau" state="training" title="O Miau está aquecendo">Em breve você monta suas rotinas e registra cada série aqui.</Message>
    </Screen>
  );
}
