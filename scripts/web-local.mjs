// Abre a versão web apontando para o Supabase local, sem tocar no .env.local.
import { execSync, spawn } from 'node:child_process';

const status = JSON.parse(execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
spawn('npx expo start --web --port 8081 --clear', {
  shell: true,
  stdio: 'inherit',
  env: {
    ...process.env,
    BROWSER: 'none',
    EXPO_PUBLIC_SUPABASE_URL: status.API_URL,
    EXPO_PUBLIC_SUPABASE_KEY: status.PUBLISHABLE_KEY ?? status.ANON_KEY,
  },
});
