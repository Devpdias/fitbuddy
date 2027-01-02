import type { ImageSource } from 'expo-image';

import type { DietaryPreference, Goal } from './domain/types';

export const dietaryLabels: Record<DietaryPreference, string> = {
  vegetarian: 'Vegetariana', vegan: 'Vegana', lactose_free: 'Sem lactose', gluten_free: 'Sem glúten',
};

type GoalLabel = { title: string; hint: string; image: ImageSource | number };

export const goalLabels: Record<Goal, GoalLabel> = {
  lose_weight: { title: 'Perder peso com calma', hint: 'Um déficit leve e sustentável', image: require('@assets/icons/balanca.svg') },
  maintain: { title: 'Manter o peso', hint: 'Equilíbrio entre gasto e consumo', image: require('@assets/icons/maca.svg') },
  gain_muscle: { title: 'Ganhar massa', hint: 'Mais força, mais proteína', image: require('@assets/icons/halter.svg') },
  build_habits: { title: 'Criar hábitos melhores', hint: 'Comer, beber água e se mexer mais', image: require('@assets/icons/estrela.svg') },
  care_health: { title: 'Cuidar da saúde', hint: 'Acompanhar números e sentir a diferença', image: require('@assets/icons/coracao.svg') },
};
