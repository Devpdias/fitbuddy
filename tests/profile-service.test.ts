import { mascotService } from '@/features/mascots/services/mascotService';
import { consentService } from '@/features/profile/services/consentService';
import { preferencesService } from '@/features/profile/services/preferencesService';
import { profileService } from '@/features/profile/services/profileService';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(), from: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc);
const offline = { code: '', message: 'TypeError: Network request failed' };

type Answer = { data?: unknown; error?: unknown };
/** Responde por tabela e guarda as chamadas de cada consulta. */
function database(answers: Record<string, Answer>) {
  const calls: [table: string, method: string, ...args: unknown[]][] = [];
  jest.mocked(supabase.from).mockImplementation(((table: string) => {
    const query: object = new Proxy({}, {
      get: (_target, method: string) =>
        method === 'then'
          ? (done: (value: unknown) => void) => done({ data: null, error: null, ...answers[table] })
          : (...args: unknown[]) => { calls.push([table, method, ...args]); return query; },
    });
    return query;
  }) as never);
  return calls;
}

beforeEach(() => {
  jest.resetAllMocks();
  rpc.mockResolvedValue({ data: null, error: null } as never);
});

describe('profileService', () => {
  const row = {
    id: 'u1', display_name: 'Ana', gender_identity: 'mulher', birth_date: '1999-03-14', sex: null, height_cm: null,
    activity_level: 'moderate', goal: 'maintain', onboarded_at: '2026-01-01T12:00:00+00:00', created_at: '2026-01-01T12:00:00+00:00',
  };
  const change = { displayName: ' Ana ', genderIdentity: '  ', sex: null, heightCm: 165, weightKg: null };

  it('lê a identidade de gênero, e adulto sem sexo nem altura está pronto', async () => {
    database({ profiles: { data: row } });
    expect(await profileService.getProfile('u1')).toMatchObject({ genderIdentity: 'mulher', sex: null, onboarded: true });
  });

  it('recusa um perfil fora do formato', async () => {
    database({ profiles: { data: { ...row, sex: 'x' } } });
    await expect(profileService.getProfile('u1')).rejects.toThrow();
  });

  it('sem peso novo, atualiza só o perfil', async () => {
    const calls = database({});
    await profileService.updateProfile('u1', change);
    expect(calls).toEqual([
      ['profiles', 'update', { display_name: 'Ana', gender_identity: null, sex: null, height_cm: 165 }],
      ['profiles', 'eq', 'id', 'u1'],
    ]);
  });

  it('grava o peso na data local de hoje', async () => {
    jest.useFakeTimers({ now: new Date(2027, 0, 2, 23, 30) });
    try {
      const calls = database({});
      await profileService.updateProfile('u1', { ...change, weightKg: 61.5 });
      expect(calls).toContainEqual([
        'body_measurements', 'upsert',
        { user_id: 'u1', measured_on: '2027-01-02', weight_kg: 61.5 }, { onConflict: 'user_id,measured_on' },
      ]);
    } finally {
      jest.useRealTimers();
    }
  });

  it('não grava o peso quando o perfil falha', async () => {
    const calls = database({ profiles: { error: offline } });
    await expect(profileService.updateProfile('u1', { ...change, weightKg: 61 })).rejects.toMatchObject({ code: 'network' });
    expect(calls.some(([table]) => table === 'body_measurements')).toBe(false);
  });

  it('avisa quando só o peso falha', async () => {
    database({ body_measurements: { error: { code: '23514', message: 'x' } } });
    await expect(profileService.updateProfile('u1', { ...change, weightKg: 10 })).rejects.toMatchObject({ code: 'invalid_data' });
  });

  it('lê e grava a confirmação do profissional', async () => {
    database({
      user_goals: { data: {
        calories_kcal: 2000, protein_g: 150, carbs_g: 200, fat_g: 65, workouts_per_week: 3,
        source: 'plan', professional_confirmed: true,
      } },
      water_goals: { data: { goal_ml: 2000 } },
    });
    const goals = await profileService.getGoals('u1');
    expect(goals).toMatchObject({ professionalConfirmed: true, source: 'plan', weightKg: null });
    await profileService.saveGoals(goals);
    expect(rpc).toHaveBeenCalledWith('save_goals', expect.objectContaining({ p_source: 'plan', p_professional_confirmed: true }));
  });

  it('traduz a recusa de calorias para menores', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'teen_calories_below_floor' } } as never);
    await expect(profileService.saveGoals({
      habits: { waterMl: 2000, workoutsPerWeek: 3 }, energy: null, source: 'plan', professionalConfirmed: true,
    })).rejects.toMatchObject({ code: 'teen_calories_below_floor' });
  });
});

describe('preferencesService', () => {
  const row = { show_calories: false, reduce_motion: true, buddy_tips: true, dietary_preferences: ['vegan'] };

  it('lê as preferências', async () => {
    database({ user_preferences: { data: row } });
    expect(await preferencesService.get('u1')).toEqual({
      showCalories: false, reduceMotion: true, buddyTips: true, dietary: ['vegan'],
    });
  });

  it('recusa uma preferência desconhecida', async () => {
    database({ user_preferences: { data: { ...row, dietary_preferences: ['x'] } } });
    await expect(preferencesService.get('u1')).rejects.toThrow();
  });

  it('grava só o que mudou, inclusive falso e lista vazia', async () => {
    const calls = database({});
    await preferencesService.update('u1', { showCalories: false, dietary: [] });
    expect(calls).toEqual([
      ['user_preferences', 'update', { show_calories: false, dietary_preferences: [] }],
      ['user_preferences', 'eq', 'user_id', 'u1'],
    ]);
  });

  it('traduz a falta de rede', async () => {
    database({ user_preferences: { error: offline } });
    await expect(preferencesService.get('u1')).rejects.toMatchObject({ code: 'network' });
    await expect(preferencesService.update('u1', { buddyTips: false })).rejects.toMatchObject({ code: 'network' });
  });
});

describe('consentService', () => {
  it('lista os aceites, pedindo o mais novo primeiro', async () => {
    const calls = database({ user_consents: { data: [{ document: 'terms', version: 'v1', accepted_at: '2026-12-01T12:00:00+00:00' }] } });
    expect(await consentService.list('u1')).toEqual([
      { document: 'terms', version: 'v1', acceptedAt: '2026-12-01T12:00:00+00:00' },
    ]);
    expect(calls).toContainEqual(['user_consents', 'eq', 'user_id', 'u1']);
    expect(calls).toContainEqual(['user_consents', 'order', 'accepted_at', { ascending: false }]);
  });

  it('falha em vez de mostrar uma lista vazia', async () => {
    database({ user_consents: { error: offline } });
    await expect(consentService.list('u1')).rejects.toMatchObject({ code: 'network' });
    database({ user_consents: { data: [{ document: 'outro', version: 'v1', accepted_at: 'x' }] } });
    await expect(consentService.list('u1')).rejects.toThrow();
  });
});

describe('mascotService.setPrimary', () => {
  it('troca o principal e traduz a recusa', async () => {
    await mascotService.setPrimary('miau');
    expect(rpc).toHaveBeenCalledWith('set_primary_mascot', { p_mascot_id: 'miau' });
    rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'mascot_locked' } } as never);
    await expect(mascotService.setPrimary('nino')).rejects.toMatchObject({ code: 'mascot_locked' });
  });
});
