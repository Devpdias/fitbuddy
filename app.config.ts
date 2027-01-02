import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * A base fica em app.json. O app de teste tem identidade própria para ser instalado
 * ao lado do oficial e para os links de e-mail abrirem o app certo.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  const variant = process.env.APP_VARIANT || 'production';
  if (variant === 'production') return base;
  if (variant !== 'preview') throw new Error(`APP_VARIANT desconhecida: ${variant}. Use preview ou production.`);
  return {
    ...base,
    name: 'FitBuddy Teste',
    scheme: 'fitbuddy-teste',
    ios: { ...base.ios, bundleIdentifier: 'com.fitbuddy.app.teste' },
    android: { ...base.android, package: 'com.fitbuddy.app.teste' },
  };
};
