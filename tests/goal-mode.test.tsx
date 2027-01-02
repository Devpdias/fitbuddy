import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { goalSetOf, useOnboardingStore } from '@/features/onboarding/onboardingStore';

import GoalsStep from '../app/onboarding/metas';
import { renderScreen } from './helpers';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, Redirect: () => null }));

const store = () => useOnboardingStore.getState();
const button = (name: string) => screen.getByRole('button', { name });
const choose = (name: RegExp) => fireEvent.press(screen.getByRole('radio', { name }));
const type = async (label: string, text: string) => {
  await fireEvent.changeText(screen.getByLabelText(label), text);
  await fireEvent(screen.getByLabelText(label), 'blur');
};
const typePlan = async () => {
  await type('Energia em kcal', '2000');
  await type('Proteína em g', '150');
  await type('Carboidratos em g', '200');
  await type('Gorduras em g', '65');
};
const plan = { calories: 2000, proteinG: 150, carbsG: 200, fatG: 65 };

beforeEach(() => {
  jest.clearAllMocks();
  store().reset();
});

describe('18 anos ou mais', () => {
  beforeEach(() => store().set({ birthDate: '1999-03-14', sex: 'male', goal: 'maintain', heightCm: 176, weightKg: 70, activity: 'moderate' }));

  it('só avança depois de escolher', async () => {
    await renderScreen(<GoalsStep />);
    expect(button('Combinado!')).toBeDisabled();
    expect(screen.queryByText('Energia')).toBeNull();
    await choose(/Quero uma estimativa/);
    expect(screen.getByText('Este valor é uma estimativa')).toBeTruthy();
    await fireEvent.press(button('Combinado!'));
    expect(router.push).toHaveBeenCalledWith('/onboarding/buddy');
    expect(goalSetOf(store())).toMatchObject({ source: 'suggested', energy: { proteinG: 112 } });
  });

  it('usa o próprio plano quando as quatro metas estão preenchidas', async () => {
    await renderScreen(<GoalsStep />);
    await choose(/Já tenho um plano/);
    await type('Energia em kcal', '2000');
    expect(button('Combinado!')).toBeDisabled();
    await typePlan();
    expect(button('Combinado!')).toBeEnabled();
    expect(goalSetOf(store())).toMatchObject({ source: 'plan', energy: plan });
  });

  it('ajustar a estimativa muda a origem', async () => {
    await renderScreen(<GoalsStep />);
    await choose(/Quero uma estimativa/);
    await fireEvent.press(button('Aumentar Proteína'));
    expect(goalSetOf(store())).toMatchObject({ source: 'manual', energy: { proteinG: 114 } });
  });
});

describe('18 anos ou mais sem os dados da estimativa', () => {
  const answers = { birthDate: '1999-03-14', goal: 'maintain', activity: 'moderate', weightKg: 70 } as const;

  it.each([
    ['sexo', { sexUndisclosed: true }],
    ['altura e peso', { sex: 'male', shareBody: false }],
  ] as const)('sem %s, só aceita o próprio plano e explica por quê', async (_, missing) => {
    store().set({ ...answers, ...missing });
    await renderScreen(<GoalsStep />);
    expect(screen.queryByRole('radio', { name: /Quero uma estimativa/ })).toBeNull();
    expect(screen.getByText(/Para fazer uma estimativa, precisamos/)).toBeTruthy();
    await choose(/Já tenho um plano/);
    await typePlan();
    await fireEvent.press(button('Combinado!'));
    expect(router.push).toHaveBeenCalledWith('/onboarding/buddy');
    expect(goalSetOf(store())).toMatchObject({ source: 'plan', energy: plan, professionalConfirmed: false });
  });
});

describe('dos 13 aos 17', () => {
  beforeEach(() => {
    store().set({ birthDate: `${new Date().getFullYear() - 15}-01-01`, teenNotice: true });
    store().set({ goal: 'build_habits', activity: 'moderate' });
  });

  it('sem as medidas, não oferece a estimativa e explica', async () => {
    await renderScreen(<GoalsStep />);
    expect(screen.queryByText('Quero uma estimativa')).toBeNull();
    expect(screen.getByText(/Para fazer uma estimativa, precisamos/)).toBeTruthy();
    await choose(/Começar sem metas de calorias/);
    expect(screen.getByText('Água')).toBeTruthy();
    expect(screen.queryByText('Energia')).toBeNull();
    expect(goalSetOf(store())).toEqual({ habits: { waterMl: 1750, workoutsPerWeek: 4 }, energy: null, source: 'suggested', professionalConfirmed: false });
  });

  it('recomenda o nutricionista e deixa informar as calorias', async () => {
    await renderScreen(<GoalsStep />);
    await choose(/Já tenho um plano/);
    expect(screen.getByText(/Recomendamos verificar com um nutricionista quantas calorias/)).toBeTruthy();
    await typePlan();
    await type('Energia em kcal', '1150');
    await confirm();
    expect(button('Combinado!')).toBeDisabled();
    await type('Energia em kcal', '1200');
    await confirm();
    expect(button('Combinado!')).toBeEnabled();
    expect(goalSetOf(store())).toMatchObject({ energy: { calories: 1200 }, source: 'plan', professionalConfirmed: true });
  });

  const confirm = () => fireEvent.press(screen.getByRole('checkbox', { name: 'Um nutricionista ou médico definiu este plano comigo' }));

  describe('com sexo, altura e peso', () => {
    beforeEach(() => store().set({ sex: 'male', shareBody: true, heightCm: 170, weightKg: 55 }));

    it('usa a estimativa com o aviso e sem pedir confirmação', async () => {
      await renderScreen(<GoalsStep />);
      await choose(/Quero uma estimativa/);
      expect(screen.getByText('Este valor é uma estimativa')).toBeTruthy();
      expect(screen.getByText(/O correto é verificar com um nutricionista/)).toBeTruthy();
      expect(screen.queryByRole('checkbox', { name: /nutricionista ou médico/ })).toBeNull();
      expect(button('Combinado!')).toBeEnabled();
      expect(goalSetOf(store())).toMatchObject({ source: 'suggested', professionalConfirmed: false });
    });

    it('mudar as calorias da estimativa pede a confirmação do profissional', async () => {
      await renderScreen(<GoalsStep />);
      await choose(/Quero uma estimativa/);
      await fireEvent.press(button('Aumentar Energia'));
      expect(button('Combinado!')).toBeDisabled();
      await confirm();
      expect(button('Combinado!')).toBeEnabled();
    });

    it('recusa um plano abaixo do mínimo da pessoa', async () => {
      await renderScreen(<GoalsStep />);
      await choose(/Já tenho um plano/);
      await typePlan();
      await confirm();
      expect(button('Combinado!')).toBeDisabled();
      await type('Energia em kcal', '2700');
      await confirm();
      expect(button('Combinado!')).toBeEnabled();
    });
  });

  it('aceita o próprio plano e não o perde ao trocar de opção', async () => {
    await renderScreen(<GoalsStep />);
    await choose(/Já tenho um plano/);
    await typePlan();
    await confirm();
    await choose(/Começar sem metas de calorias/);
    await fireEvent.press(button('Aumentar Água'));
    await choose(/Já tenho um plano/);
    expect(goalSetOf(store())).toEqual({
      habits: { waterMl: 2000, workoutsPerWeek: 4 }, energy: plan, source: 'plan', professionalConfirmed: true,
    });
  });
});
