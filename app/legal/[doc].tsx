import { useLocalSearchParams } from 'expo-router';

import { Message } from '@/ui/Message';
import { Header, Screen, goBack } from '@/ui/Screen';

export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>();
  return (
    <Screen header={<Header title={doc === 'privacidade' ? 'Política de privacidade' : 'Termos de uso'} onBack={() => goBack('/boas-vindas')} />}>
      <Message state="thinking" title="Texto em preparação">
        Esta é uma versão de desenvolvimento. O documento será publicado antes do lançamento e você poderá ler e aceitar a versão final.
      </Message>
    </Screen>
  );
}
