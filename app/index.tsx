import { Redirect, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import { useSessionStore } from '@/features/auth/sessionStore';
import { useProfile } from '@/features/profile/hooks/useProfile';

const routes = {
  '(auth)': '/boas-vindas',
  '(tabs)': '/inicio',
  onboarding: '/onboarding',
} as const;

/** Entrada única do app. Também recebe quem perde o acesso à tela em que estava. */
export default function Entry() {
  const signedIn = useSessionStore((s) => s.session !== null);
  const profile = useProfile().data;
  const open = useOpenRoutes();

  let group: keyof typeof routes = '(auth)';
  if (signedIn) {
    if (!profile) return null;
    group = profile.onboarded ? '(tabs)' : 'onboarding';
  }
  // Os guardas abrem a rota um instante depois de a sessão ou o perfil mudar.
  // Redirecionar antes disso seria ignorado e deixaria a tela em branco.
  return open.includes(group) ? <Redirect href={routes[group]} /> : null;
}

function useOpenRoutes(): readonly string[] {
  const navigation = useNavigation();
  const [names, setNames] = useState<readonly string[]>(() => navigation.getState()?.routeNames ?? []);
  useEffect(() => {
    const read = () => setNames(navigation.getState()?.routeNames ?? []);
    read();
    return navigation.addListener('state', read);
  }, [navigation]);
  return names;
}
