import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useSessionStore } from '@/features/auth/sessionStore';
import { mascotService, type MascotInfo } from '@/features/mascots/services/mascotService';
import { profileService, type Profile, type SavedGoals } from '@/features/profile/services/profileService';
import { AppError } from '@/lib/errors';

import PersonalData from '../app/perfil/dados';
import ProfileScreen from '../app/perfil/index';
import { renderScreen } from './helpers';

jest.mock('@/features/profile/services/profileService', () => ({
  profileService: { getProfile: jest.fn(), getGoals: jest.fn(), updateProfile: jest.fn() },
}));
jest.mock('@/features/mascots/services/mascotService', () => ({ mascotService: { list: jest.fn(), setPrimary: jest.fn() } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true } }));

const service = jest.mocked(profileService);
const mascots = jest.mocked(mascotService);

const adult: Profile = {
  id: 'u1', displayName: 'Ana', genderIdentity: null, birthDate: '1999-03-14', sex: 'female', heightCm: 165,
  activity: 'light', goal: 'maintain', onboarded: true, createdAt: '2026-07-01T12:00:00Z',
};
const teen: Profile = { ...adult, birthDate: `${new Date().getFullYear() - 15}-01-01`, sex: null, heightCm: null };
const goals: SavedGoals = {
  habits: { waterMl: 2000, workoutsPerWeek: 3 }, energy: { calories: 1900, proteinG: 100, carbsG: 230, fatG: 60 },
  source: 'suggested', professionalConfirmed: false, weightKg: 60,
};
const buddies: MascotInfo[] = [
  { id: 'miau', name: 'Miau', role: 'Treinador', description: '', unlockLevel: null, unlocked: true, primary: true },
  { id: 'nino', name: 'Nino', role: 'Nutricionista', description: '', unlockLevel: null, unlocked: true, primary: false },
  { id: 'balu', name: 'Balu', role: 'Descanso', description: '', unlockLevel: 5, unlocked: false, primary: false },
];

beforeEach(() => {
  jest.clearAllMocks();
  service.getProfile.mockReset().mockResolvedValue(adult);
  service.getGoals.mockReset().mockResolvedValue(goals);
  service.updateProfile.mockReset().mockResolvedValue();
  mascots.list.mockReset().mockResolvedValue(buddies);
  mascots.setPrimary.mockReset().mockResolvedValue();
  useSessionStore.setState({ ready: true, session: { user: { id: 'u1', email: 'ana@example.com' } } as never });
});

const open = async () => {
  await renderScreen(<PersonalData />);
  await screen.findByLabelText('Nome');
};
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);
const save = () => fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

describe('perfil', () => {
  it.each([
    ['Metas pessoais', '/perfil/metas'], ['Dados físicos', '/perfil/dados'], ['Preferências', '/perfil/preferencias'],
    ['Conta', '/perfil/conta'], ['Privacidade', '/perfil/privacidade'], ['Editar seus dados e avatar', '/perfil/dados'],
  ])('%s abre %s', async (name, route) => {
    await renderScreen(<ProfileScreen />);
    await fireEvent.press(await screen.findByRole('button', { name }));
    expect(router.push).toHaveBeenCalledWith(route);
  });
});

describe('seus dados', () => {
  it('salva, aceita vírgula e volta', async () => {
    await open();
    await type('Nome', ' Ana Clara ');
    await type('Peso, em kg', '61,5');
    await type('Como você se identifica? (opcional)', 'Mulher');
    await save();
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(service.updateProfile).toHaveBeenCalledWith('u1', { displayName: 'Ana Clara', genderIdentity: 'Mulher', sex: 'female', heightCm: 165, weightKg: 61.5 });
  });

  it('não grava o peso que não mudou', async () => {
    await open();
    await save();
    await waitFor(() => expect(service.updateProfile).toHaveBeenCalledWith('u1', expect.objectContaining({ weightKg: null })));
  });

  it.each([
    ['Altura, em cm', '99', 'Use uma altura de 100 a 250 cm.'],
    ['Altura, em cm', '250,1', 'Use uma altura de 100 a 250 cm.'],
    ['Altura, em cm', '1,65', 'Use uma altura de 100 a 250 cm.'],
    ['Peso, em kg', '29,9', 'Use um peso de 30 a 350 kg.'],
    ['Peso, em kg', '351', 'Use um peso de 30 a 350 kg.'],
    ['Peso, em kg', 'abc', 'Use um peso de 30 a 350 kg.'],
    ['Peso, em kg', '', 'Suas metas usam esse dado.'],
    ['Altura, em cm', '', 'Suas metas usam esse dado.'],
    ['Nome', '  ', 'Conta pra gente como te chamar.'],
  ])('%s com "%s" não é enviado', async (label, text, message) => {
    await open();
    await type(label, text);
    await save();
    expect(await screen.findByText(message)).toBeTruthy();
    expect(service.updateProfile).not.toHaveBeenCalled();
  });

  it.each([['100', '30'], ['250', '350']])('aceita os limites %s cm e %s kg', async (height, weight) => {
    await open();
    await type('Altura, em cm', height);
    await type('Peso, em kg', weight);
    await save();
    await waitFor(() => expect(service.updateProfile).toHaveBeenCalledWith('u1', expect.objectContaining({ heightCm: Number(height), weightKg: Number(weight) })));
  });

  it('com plano próprio, o corpo é opcional', async () => {
    service.getProfile.mockResolvedValue({ ...adult, sex: null, heightCm: null });
    service.getGoals.mockResolvedValue({ ...goals, source: 'plan', weightKg: null });
    await open();
    expect(screen.getByRole('radio', { name: 'Prefiro não informar' })).toBeChecked();
    await save();
    await waitFor(() => expect(service.updateProfile).toHaveBeenCalledWith('u1', expect.objectContaining({ sex: null, heightCm: null, weightKg: null })));
  });

  it('menor de 18 pode informar o sexo ou deixar o corpo vazio', async () => {
    service.getProfile.mockResolvedValue(teen);
    service.getGoals.mockResolvedValue({ ...goals, energy: null, weightKg: null });
    await open();
    expect(screen.getByRole('radio', { name: 'Prefiro não informar' })).toBeTruthy();
    await save();
    await waitFor(() => expect(service.updateProfile).toHaveBeenCalledWith('u1', expect.objectContaining({ sex: null, heightCm: null, weightKg: null })));
  });

  it('dois toques seguidos enviam uma vez só', async () => {
    service.updateProfile.mockReturnValue(new Promise(() => {}));
    await open();
    const button = screen.getByRole('button', { name: 'Salvar' });
    await act(async () => {
      void fireEvent.press(button);
      void fireEvent.press(button);
    });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled());
    expect(service.updateProfile).toHaveBeenCalledTimes(1);
  });

  it('mostra o erro ao salvar e continua na tela', async () => {
    service.updateProfile.mockRejectedValue(new AppError('network'));
    await open();
    await save();
    expect(await screen.findByText(/A internet deu uma fugidinha/)).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });

  it('mostra o erro ao carregar e tenta de novo', async () => {
    service.getGoals.mockRejectedValueOnce(new AppError('unknown'));
    await renderScreen(<PersonalData />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByLabelText('Nome')).toBeTruthy();
  });
});

describe('troca de buddy', () => {
  it('troca o principal e atualiza a lista', async () => {
    await open();
    mascots.list.mockResolvedValue(buddies.map((b) => ({ ...b, primary: b.id === 'nino' })));
    await fireEvent.press(await screen.findByRole('radio', { name: 'Nino' }));
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Nino' })).toBeChecked());
    expect(mascots.setPrimary).toHaveBeenCalledWith('nino');
    expect(screen.getByRole('radio', { name: 'Miau' })).not.toBeChecked();
  });

  it('bloqueado mostra o nível e não troca', async () => {
    await open();
    const balu = await screen.findByRole('radio', { name: 'Balu, bloqueado até o nível 5' });
    expect(balu).toBeDisabled();
    expect(screen.getByText('Nível 5', { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(balu);
    expect(mascots.setPrimary).not.toHaveBeenCalled();
  });

  it('se falhar, volta ao buddy anterior e mostra o erro', async () => {
    mascots.setPrimary.mockRejectedValue(new AppError('mascot_locked'));
    await open();
    await fireEvent.press(await screen.findByRole('radio', { name: 'Nino' }));
    expect(await screen.findByText(/ainda está dormindo/)).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Miau' })).toBeChecked();
  });
});
