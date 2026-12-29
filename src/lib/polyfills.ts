import 'react-native-url-polyfill/auto';

import * as ExpoCrypto from 'expo-crypto';
import { Platform } from 'react-native';

/**
 * O Supabase usa a Web Crypto para gerar o verificador PKCE. Sem ela, cairia em
 * Math.random e no método "plain". Aqui ligamos a criptografia do sistema.
 */
if (Platform.OS !== 'web') {
  const current = (globalThis.crypto ?? {}) as Partial<Crypto>;
  if (!current.subtle || !current.getRandomValues) {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      value: {
        getRandomValues: ExpoCrypto.getRandomValues,
        randomUUID: ExpoCrypto.randomUUID,
        subtle: {
          digest: (_algorithm: string, data: BufferSource) =>
            ExpoCrypto.digest(ExpoCrypto.CryptoDigestAlgorithm.SHA256, data),
        },
      },
    });
  }
}
