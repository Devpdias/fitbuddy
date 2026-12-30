import {
  basalMetabolicRate, bmi, calorieFloor, dailyEnergyExpenditure, deriveFatAndCarbs, goalsDisagree, macroCalories, suggestGoals, type BodyProfile,
} from './formulas';

// Pessoa usada como exemplo nos mockups.
const joao: BodyProfile = {
  sex: 'male', age: 27, heightCm: 176, weightKg: 70, activity: 'moderate', goal: 'maintain',
};

describe('valores mostrados nos mockups', () => {
  it('IMC, taxa basal e gasto diário', () => {
    expect(bmi(70, 176)).toBeCloseTo(22.6, 1);
    expect(basalMetabolicRate(joao)).toBe(1670);
    expect(Math.round(dailyEnergyExpenditure(1670, 'moderate'))).toBe(2589);
  });

  it('macros para uma meta de 2.500 kcal', () => {
    expect(deriveFatAndCarbs({ calories: 2500, proteinG: 112, weightKg: 70 })).toEqual({ fatG: 70, carbsG: 355 });
  });

  it('proteína, água e treinos sugeridos', () => {
    expect(suggestGoals(joao)).toMatchObject({ calories: 2600, proteinG: 112, waterMl: 2000, workoutsPerWeek: 4 });
  });
});

describe('limites de segurança', () => {
  it('ajusta conforme o objetivo', () => {
    expect(suggestGoals({ ...joao, goal: 'lose_weight' }).calories).toBe(2300);
    expect(suggestGoals({ ...joao, goal: 'gain_muscle' }).calories).toBe(2850);
  });

  it('não sugere menos que o gasto em repouso', () => {
    const p: BodyProfile = { ...joao, activity: 'sedentary', goal: 'lose_weight', weightKg: 60 };
    expect(suggestGoals(p).calories).toBeGreaterThanOrEqual(basalMetabolicRate(p));
    expect(calorieFloor(900)).toBe(1200);
  });

  it('não sugere déficit para quem está abaixo da faixa de referência', () => {
    const thin = { ...joao, weightKg: 50 };
    expect(suggestGoals({ ...thin, goal: 'lose_weight' }).calories).toBe(suggestGoals(thin).calories);
  });

  it.each([
    { weightKg: 35, heightCm: 130, sex: 'female', age: 80, activity: 'sedentary', goal: 'lose_weight' },
    { weightKg: 160, heightCm: 210, sex: 'male', age: 18, activity: 'very_active', goal: 'gain_muscle' },
    { weightKg: 160, heightCm: 150, sex: 'female', age: 60, activity: 'sedentary', goal: 'lose_weight' },
  ] as BodyProfile[])('mantém os extremos coerentes (%#)', (p) => {
    const g = suggestGoals(p);
    expect(g.calories).toBeGreaterThanOrEqual(1200);
    expect(g.calories).toBeLessThanOrEqual(4500);
    expect(g.carbsG).toBeGreaterThan(50);
    expect(g.proteinG * 4 + g.carbsG * 4 + g.fatG * 9).toBeLessThanOrEqual(g.calories + 5);
  });
});

it('compara as calorias dos macros com a meta', () => {
  const plan = { proteinG: 150, carbsG: 200, fatG: 65 };
  expect(macroCalories(plan)).toBe(1985);
  expect(goalsDisagree({ ...plan, calories: 2000 })).toBe(false);
  expect(goalsDisagree({ ...plan, calories: 2500 })).toBe(true);
});
