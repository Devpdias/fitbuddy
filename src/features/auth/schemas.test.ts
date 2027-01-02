import { newPasswordSchema, passwordStrength, signUpSchema } from './schemas';

const valid = { name: ' João ', email: ' Joao@Email.com ', password: 'miaufeliz26', confirmation: 'miaufeliz26', birthDate: '14/03/1999', accepted: true, teenAccepted: false };

it('normaliza nome, e-mail e data', () => {
  expect(signUpSchema.parse(valid)).toMatchObject({ name: 'João', email: 'joao@email.com', birthDate: '1999-03-14' });
});

it.each([
  [{ name: '   ' }], [{ email: 'joao@' }], [{ password: 'miau26', confirmation: 'miau26' }], [{ password: 'semnumeros', confirmation: 'semnumeros' }],
  [{ password: '1234567890', confirmation: '1234567890' }], [{ accepted: false }], [{ birthDate: '' }],
  [{ birthDate: `01/01/${new Date().getFullYear() - 10}` }],
])('recusa %j', (change) => {
  expect(signUpSchema.safeParse({ ...valid, ...change }).success).toBe(false);
});

it('o cadastro aponta a senha repetida diferente no próprio campo', () => {
  const result = signUpSchema.safeParse({ ...valid, confirmation: 'miaufeliz27' });
  expect(result.error?.issues).toMatchObject([{ path: ['confirmation'], message: 'As duas senhas precisam ser iguais.' }]);
});

it('exige o aviso só de menores de 18 anos', () => {
  const teen = { ...valid, birthDate: `01/01/${new Date().getFullYear() - 15}` };
  expect(signUpSchema.safeParse(valid).success).toBe(true);
  expect(signUpSchema.safeParse(teen).success).toBe(false);
  expect(signUpSchema.safeParse({ ...teen, teenAccepted: true }).success).toBe(true);
});

it('mede a força da senha', () => {
  expect(['', 'abc', 'semnumeros', 'miaufeliz26', 'MiauFeliz26!'].map(passwordStrength)).toEqual([0, 1, 2, 3, 4]);
});

it('exige confirmação igual', () => {
  expect(newPasswordSchema.safeParse({ password: 'miaufeliz26', confirmation: 'miaufeliz27' }).success).toBe(false);
});
