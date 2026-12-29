import AsyncStorage from '@react-native-async-storage/async-storage';
import aesjs from 'aes-js';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/**
 * A sessão passa do tamanho indicado para o SecureStore. Por isso o conteúdo vai
 * cifrado (AES-256-CTR) para o AsyncStorage e só a chave fica no SecureStore.
 * Cada gravação usa uma chave nova, então o contador nunca se repete com a mesma chave.
 */
const secureKey = (name: string) => name.replace(/[^A-Za-z0-9._-]/g, '_');

const cipher = (key: Uint8Array) => new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(1));

export const sessionStorage = {
  async getItem(name: string): Promise<string | null> {
    const [encrypted, keyHex] = await Promise.all([
      AsyncStorage.getItem(name),
      SecureStore.getItemAsync(secureKey(name)),
    ]);
    if (!encrypted || !keyHex) return null;
    try {
      const bytes = cipher(aesjs.utils.hex.toBytes(keyHex)).decrypt(aesjs.utils.hex.toBytes(encrypted));
      const text = aesjs.utils.utf8.fromBytes(bytes);
      JSON.parse(text);
      return text;
    } catch {
      // Conteúdo corrompido ou de outra chave: trata como sem sessão.
      await sessionStorage.removeItem(name);
      return null;
    }
  },

  async setItem(name: string, value: string): Promise<void> {
    const key = Crypto.getRandomBytes(32);
    const encrypted = cipher(key).encrypt(aesjs.utils.utf8.toBytes(value));
    await SecureStore.setItemAsync(secureKey(name), aesjs.utils.hex.fromBytes(key));
    await AsyncStorage.setItem(name, aesjs.utils.hex.fromBytes(encrypted));
  },

  async removeItem(name: string): Promise<void> {
    await Promise.all([AsyncStorage.removeItem(name), SecureStore.deleteItemAsync(secureKey(name))]);
  },
};
