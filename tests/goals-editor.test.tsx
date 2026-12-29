import { fireEvent, screen } from '@testing-library/react-native';

import { GoalsEditor } from '@/features/health/components/GoalsEditor';

import { renderScreen } from './helpers';

const goals = { calories: 1700, proteinG: 112, carbsG: 155, fatG: 57, waterMl: 2000, workoutsPerWeek: 7 };

it('recalcula carboidrato e gordura ao mudar a energia', async () => {
  const onChange = jest.fn();
  await renderScreen(<GoalsEditor value={goals} onChange={onChange} weightKg={70} minCalories={1700} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Aumentar Energia' }));
  expect(onChange).toHaveBeenCalledWith({ ...goals, calories: 1750, fatG: 58, carbsG: 195 });
});

it('respeita o piso calórico e o máximo de treinos', async () => {
  await renderScreen(<GoalsEditor value={goals} onChange={jest.fn()} weightKg={70} minCalories={1700} />);
  expect(screen.getByRole('button', { name: 'Diminuir Energia' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Aumentar Treinos' })).toBeDisabled();
});
