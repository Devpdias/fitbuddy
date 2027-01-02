// Confere, pela API do Supabase local, que um usuário não lê nem altera dados de outro.
import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const s = JSON.parse(execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(s.API_URL)) throw new Error('Este teste só roda no Supabase local.');
const { password } = JSON.parse(readFileSync(new URL('../tests/fixtures/local-user.json', import.meta.url)));
const make = () => createClient(s.API_URL, s.PUBLISHABLE_KEY ?? s.ANON_KEY, { auth: { persistSession: false } });

async function signedUser(tag) {
  const client = make();
  const email = `${tag.toLowerCase()}.${Date.now()}@example.com`;
  const up = await client.auth.signUp({ email, password, options: { data: { display_name: tag, legal_version: 'teste' } } });
  if (up.error) throw up.error;
  if ((await client.auth.signInWithPassword({ email, password })).error?.code !== 'email_not_confirmed') throw new Error('Entrou sem confirmar o e-mail');
  let mail;
  for (let i = 0; i < 20 && !mail; i++) {
    const list = await (await fetch(`${s.MAILPIT_URL}/api/v1/messages`)).json();
    mail = list.messages.find((m) => m.To[0].Address === email);
    if (!mail) await new Promise((r) => setTimeout(r, 250));
  }
  const body = await (await fetch(`${s.MAILPIT_URL}/api/v1/message/${mail.ID}`)).json();
  await fetch(body.HTML.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&'), { redirect: 'manual' });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  // Preenche metas e medidas, para nenhuma checagem passar por a tabela estar vazia.
  const done = await client.rpc('complete_onboarding', {
    p_birth_date: '1995-05-10', p_sex: 'female', p_gender_identity: null, p_height_cm: 165, p_weight_kg: 60,
    p_activity_level: 'moderate', p_goal: 'maintain', p_timezone: 'America/Sao_Paulo', p_dietary_preferences: [], p_mascot_id: 'miau',
    p_calories_kcal: 2000, p_protein_g: 96, p_carbs_g: 269, p_fat_g: 60, p_workouts_per_week: 4, p_water_ml: 1750, p_goals_source: 'suggested',
  });
  if (done.error) throw done.error;
  return { client, id: data.user.id, email };
}

const a = await signedUser('Ana');
const b = await signedUser('Bia');
const anon = make();
const checks = [];
const check = (name, ok) => checks.push([ok ? 'ok   ' : 'FALHA', name]);

for (const [table, key] of [['profiles', 'id'], ['user_preferences', 'user_id'], ['user_consents', 'user_id'], ['user_goals', 'user_id'], ['water_goals', 'user_id'], ['body_measurements', 'user_id'], ['user_mascots', 'user_id']]) {
  const own = await a.client.from(table).select('*');
  check(`${table}: A tem dados e os lê`, !own.error && own.data.length > 0);
  const all = await b.client.from(table).select('*');
  check(`${table}: B só enxerga linhas próprias`, !all.error && all.data.length > 0 && all.data.every((r) => r[key] === b.id));
  const direct = await b.client.from(table).select('*').eq(key, a.id);
  check(`${table}: B não lê A`, !direct.error && direct.data.length === 0);
  const open = await anon.from(table).select('*');
  check(`${table}: anônimo não lê`, open.error !== null || open.data.length === 0);
}
await b.client.from('profiles').update({ display_name: 'invadido' }).eq('id', a.id);
check('B não altera o perfil de A', (await a.client.from('profiles').select('display_name').single()).data.display_name === 'Ana');
check('A lê o próprio perfil', (await a.client.from('profiles').select('id').single()).data.id === a.id);
check('App não marca o próprio onboarding', (await a.client.from('profiles').update({ onboarded_at: new Date().toISOString() }).eq('id', a.id)).error !== null);
check('App não grava aceite de aviso', (await a.client.from('user_consents').insert({ user_id: a.id, document: 'teen_notice', version: 'teste' })).error !== null);
check('App não libera mascote', (await a.client.from('user_mascots').insert({ user_id: a.id, mascot_id: 'balu' })).error !== null);

const foodId = randomUUID();
const food = { p_id: foodId, p_name: 'Granola da Ana', p_serving_amount: 30, p_base_unit: 'g', p_kcal: 150 };
const readFood = (client) => client.from('foods').select('id, name, archived_at').eq('id', foodId);
const findsFood = (result) => result.data?.some((f) => f.id === foodId);
check('foods: A cria um alimento', (await a.client.rpc('save_food', food)).error === null);
const search = { p_query: 'granola ana' };
check('foods: A acha o próprio alimento', findsFood(await a.client.rpc('search_foods', search)) === true);
const bRead = await readFood(b.client);
check('foods: B não lê o alimento de A', !bRead.error && bRead.data.length === 0);
const bSearch = await b.client.rpc('search_foods', search);
check('foods: B não acha o alimento de A na busca', !bSearch.error && !findsFood(bSearch));
check('foods: B não edita o alimento de A', (await b.client.rpc('save_food', { ...food, p_name: 'invadido' })).error?.message === 'food_not_found');
check('foods: B não arquiva o alimento de A', (await b.client.rpc('archive_food', { p_id: foodId })).error?.message === 'food_not_found');
check('foods: anônimo não lê', (await readFood(anon)).error?.code === '42501');
check('foods: anônimo não busca', (await anon.rpc('search_foods', search)).error?.code === '42501');
const aRead = await readFood(a.client);
check('foods: A lê o próprio alimento, sem alteração', aRead.data?.[0]?.name === 'Granola da Ana' && aRead.data[0].archived_at === null);

console.log(checks.map((c) => c.join(' ')).join('\n'));
const failed = checks.filter(([r]) => r === 'FALHA').length;
console.log(`${checks.length - failed} de ${checks.length} passaram`);
console.log(`Usuário B: ${b.email}`);
process.exit(failed ? 1 : 0);
