import { useState } from 'react';

import { SignOutDialog } from '@/features/auth/components/SignOutDialog';
import { useUserEmail } from '@/features/auth/sessionStore';
import { Button } from '@/ui/Button';
import { ListRow } from '@/ui/ListRow';
import { Header, Screen, goBack } from '@/ui/Screen';

export default function Account() {
  const email = useUserEmail();
  const [asking, setAsking] = useState(false);

  return (
    <Screen header={<Header title="Conta" onBack={() => goBack()} />}>
      <ListRow first icon="mail" title="E-mail" value={email} />
      <Button kind="secondary" title="Sair da conta" onPress={() => setAsking(true)} />
      <SignOutDialog visible={asking} onClose={() => setAsking(false)} message="Seus registros ficam guardados. A gente te espera aqui." />
    </Screen>
  );
}
