import { newPasswordSchema, passwordStrength, signUpSchema } from './schemas';

const valid = { name: ' João ', email: ' Joao@Email.com ', password: 'miaufeliz26', birthDate: '14/03/1999', accepted: true };

it('normaliza nome, e-mail e data', () => {
  expect(signUpSchema.parse(valid)).toMatchObject({ name: 'João', email: 'joao@email.com', birthDate: '1999-03-14' });
});

it.each([
  [{ name: '   ' }], [{ email: 'joao@' }], [{ password: 'miau26' }], [{ password: 'semnumeros' }],
  [{ password: '1234567890' }], [{ accepted: false }], [{ birthDate: '' }],
  [{ birthDate: `01/01/${new Date().getFullYear() - 10}` }],
])('recusa %j', (change) => {
  expect(signUpSchema.safeParse({ ...valid, ...change }).success).toBe(false);
});

it('mede a força da senha', () => {
  expect(['', 'abc', 'semnumeros', 'miaufeliz26', 'MiauFeliz26!'].map(passwordStrength)).toEqual([0, 1, 2, 3, 4]);
});

it('exige confirmação igual', () => {
  expect(newPasswordSchema.safeParse({ password: 'miaufeliz26', confirmation: 'miaufeliz27' }).success).toBe(false);
});
