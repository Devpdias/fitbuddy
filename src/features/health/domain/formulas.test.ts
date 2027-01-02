import {
  basalMetabolicRate, bmi, calorieFloor, dailyEnergyExpenditure, deriveFatAndCarbs, energyInUse, goalsDisagree, macroCalories, personalCalorieFloor,
  suggestGoals, teenEnergyRequirement, type BodyProfile,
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

// Contas feitas à mão com as equações publicadas. O banco é testado com os mesmos números.
describe('dos 13 aos 17', () => {
  const boy: BodyProfile = { sex: 'male', age: 15, heightCm: 170, weightKg: 55, activity: 'moderate', goal: 'maintain' };
  const girl: BodyProfile = { sex: 'female', age: 13, heightCm: 155, weightKg: 45, activity: 'sedentary', goal: 'maintain' };

  it('usa a equação própria da idade, com o custo do crescimento', () => {
    expect(teenEnergyRequirement({ ...boy, activity: 'sedentary' })).toBeCloseTo(2562.64, 2);
    expect(teenEnergyRequirement(boy)).toBeCloseTo(2675.12, 2);
    expect(teenEnergyRequirement({ ...boy, activity: 'active' })).toBeCloseTo(2964.51, 2);
    expect(teenEnergyRequirement(girl)).toBeCloseTo(1871.14, 2);
  });

  it('o mínimo é o gasto de um dia parado', () => {
    expect(personalCalorieFloor(boy)).toBe(2550);
    expect(personalCalorieFloor(girl)).toBe(1850);
    // A conta dá 1.749,995: arredondar antes levaria a 1.750, diferente do banco.
    expect(personalCalorieFloor({ ...boy, age: 13, heightCm: 106, weightKg: 56.7 })).toBe(1700);
    expect(personalCalorieFloor({ ...girl, age: 27 })).toBe(calorieFloor(basalMetabolicRate({ ...girl, age: 27 })));
  });

  it('sugere o gasto do dia e macros dentro das faixas da idade', () => {
    const g = suggestGoals(boy);
    expect(g).toEqual({ calories: 2700, proteinG: 135, fatG: 90, carbsG: 337, waterMl: 1750, workoutsPerWeek: 4 });
  });

  it('nenhum objetivo muda as calorias', () => {
    for (const goal of ['lose_weight', 'gain_muscle', 'build_habits', 'care_health'] as const) {
      expect(suggestGoals({ ...boy, goal }).calories).toBe(2700);
    }
  });

  it.each([
    { ...girl, heightCm: 120, weightKg: 160 }, { ...boy, heightCm: 210, weightKg: 30 }, { ...boy, age: 17, heightCm: 210, weightKg: 160, activity: 'very_active' },
  ] as BodyProfile[])('nos extremos, nunca sugere menos que o mínimo nem passa do teto (%#)', (p) => {
    expect(suggestGoals(p).calories).toBeGreaterThanOrEqual(personalCalorieFloor(p));
    expect(suggestGoals(p).calories).toBeLessThanOrEqual(4500);
    expect(personalCalorieFloor(p)).toBeGreaterThanOrEqual(1200);
  });

  it('calorias contam se vierem da estimativa ou de um profissional', () => {
    const energy = { calories: 2700, proteinG: 135, fatG: 90, carbsG: 337 };
    expect(energyInUse({ energy, source: 'suggested', professionalConfirmed: false }, true)).toBe(energy);
    expect(energyInUse({ energy, source: 'plan', professionalConfirmed: true }, true)).toBe(energy);
    expect(energyInUse({ energy, source: 'plan', professionalConfirmed: false }, true)).toBeNull();
    expect(energyInUse({ energy, source: 'manual', professionalConfirmed: false }, false)).toBe(energy);
  });
});
