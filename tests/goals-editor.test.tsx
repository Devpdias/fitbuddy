import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { GoalsEditor } from '@/features/health/components/GoalsEditor';
import type { GoalsDraft } from '@/features/health/domain/formulas';

import { renderScreen } from './helpers';

const goals: GoalsDraft = { calories: 1700, proteinG: 112, carbsG: 155, fatG: 57, waterMl: 2000, workoutsPerWeek: 7 };
const onChange = jest.fn();
beforeEach(() => jest.clearAllMocks());

/** Guarda o valor, como as telas fazem. */
function Editor({ start = goals, weightKg }: { start?: GoalsDraft; weightKg?: number }) {
  const [value, setValue] = useState(start);
  return <GoalsEditor value={value} minCalories={1200} weightKg={weightKg} onChange={(next) => { setValue(next); onChange(next); }} />;
}
const last = () => onChange.mock.calls.at(-1)?.[0];
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

it('mudar a energia não mexe nos macros', async () => {
  await renderScreen(<Editor />);
  await press('Aumentar Energia');
  expect(last()).toEqual({ ...goals, calories: 1750 });
});

it('cada macro é ajustado sozinho', async () => {
  await renderScreen(<Editor />);
  await press('Aumentar Carboidratos');
  await press('Diminuir Gorduras');
  expect(last()).toEqual({ ...goals, carbsG: 160, fatG: 55 });
});

it('respeita o piso calórico e o máximo de treinos', async () => {
  await renderScreen(<GoalsEditor value={goals} onChange={onChange} minCalories={1700} />);
  expect(screen.getByRole('button', { name: 'Diminuir Energia' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Aumentar Treinos' })).toBeDisabled();
});

describe('digitar o valor', () => {
  const field = () => screen.getByLabelText('Energia em kcal');
  const type = async (text: string) => {
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), text);
  };
  const leave = () => fireEvent(field(), 'blur');

  it.each([['2000', 2000], ['2.000', 2000], ['1850,6', 1851]])('aceita %s', async (text, expected) => {
    await renderScreen(<Editor />);
    await type(text);
    expect(last().calories).toBe(expected);
  });

  it.each(['', 'abc', '20x', '-5', '9000', '200'])('"%s" não vira meta: continua à vista e bloqueia, mesmo ao sair do campo', async (text) => {
    await renderScreen(<Editor />);
    await type(text);
    await leave();
    expect(last().calories).toBeNull();
    expect(field().props.value).toBe(text);
    expect(screen.getByText('1.200 a 4.500')).toBeTruthy();
  });

  it('depois de digitar, os botões partem do número à vista e atualizam o campo', async () => {
    await renderScreen(<Editor />);
    await type('1900');
    await press('Aumentar Energia');
    await press('Aumentar Energia');
    expect(field().props.value).toBe('2.000');
    await leave();
    expect(last().calories).toBe(2000);
  });

  it('sem valor, espera a pessoa digitar', async () => {
    await renderScreen(<Editor start={{ ...goals, calories: null }} />);
    expect(screen.getByRole('button', { name: 'Aumentar Energia' })).toBeDisabled();
    await type('2100');
    expect(last().calories).toBe(2100);
  });
});

describe('macros que não batem com a energia', () => {
  const plan = { ...goals, calories: 2500, proteinG: 150, carbsG: 200, fatG: 65 };

  it('avisa e não bloqueia', async () => {
    await renderScreen(<Editor start={plan} />);
    expect(screen.getByText(/Os macros somam 1.985 kcal/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ajustar carboidratos e gorduras' })).toBeNull();
  });

  it('não avisa quando a diferença é pequena ou falta um valor', async () => {
    const view = await renderScreen(<Editor start={{ ...plan, calories: 2000 }} />);
    expect(screen.queryByText(/Os macros somam/)).toBeNull();
    await view.unmount();
    await renderScreen(<Editor start={{ ...plan, fatG: null }} />);
    expect(screen.queryByText(/Os macros somam/)).toBeNull();
  });

  it('com o peso, oferece ajustar', async () => {
    await renderScreen(<Editor start={plan} weightKg={70} />);
    await press('Ajustar carboidratos e gorduras');
    expect(last()).toEqual({ ...plan, fatG: 70, carbsG: 317 });
    expect(screen.queryByText(/Os macros somam/)).toBeNull();
  });
});
