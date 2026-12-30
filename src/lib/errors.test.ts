import { AppError, toAppError } from './errors';

it.each([
  [{ code: 'invalid_credentials', message: 'x' }, 'invalid_credentials'],
  [{ code: '22023', message: 'birth_date_out_of_range' }, 'birth_date'],
  [{ code: '22023', message: 'teen_notice_required' }, 'teen_notice'],
  [{ code: 'P0001', message: 'mascot_locked' }, 'mascot_locked'],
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
