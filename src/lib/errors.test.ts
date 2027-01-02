import { AppError, toAppError } from './errors';

it.each([
  [{ code: 'invalid_credentials', message: 'x' }, 'invalid_credentials'],
  [{ code: '22023', message: 'birth_date_out_of_range' }, 'birth_date'],
  [{ code: '22023', message: 'teen_notice_required' }, 'teen_notice'],
  [{ code: 'P0001', message: 'mascot_locked' }, 'mascot_locked'],
  [{ code: '22023', message: 'professional_plan_required' }, 'professional_plan_required'],
  [{ code: '22023', message: 'teen_calories_unavailable' }, 'teen_calories_unavailable'],
  [{ code: '22023', message: 'teen_calories_below_floor' }, 'teen_calories_below_floor'],
  [{ code: '22023', message: 'birth_date_locked' }, 'birth_date_locked'],
  [{ code: '42501', message: 'reauthentication_required' }, 'reauthentication_required'],
  [{ message: 'TypeError: Network request failed' }, 'network'],
  [{ name: 'AuthRetryableFetchError', message: '' }, 'network'],
  [{ status: 429 }, 'rate_limit'],
  [null, 'unknown'],
])('traduz %j', (input, code) => {
  expect(toAppError(input).code).toBe(code);
});

it('não embrulha um AppError de novo', () => {
  const error = new AppError('network');
  expect(toAppError(error)).toBe(error);
});
