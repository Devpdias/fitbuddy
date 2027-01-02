const MESSAGES = {
  network: 'A internet deu uma fugidinha. Confira a conexão e tente de novo.',
  invalid_credentials: 'E-mail e senha não bateram. Tente de novo ou crie outra senha.',
  email_not_confirmed: 'Falta confirmar seu e-mail. O link está na sua caixa de entrada.',
  wrong_password: 'A senha atual não confere. Tente de novo.',
  reauthentication_required: 'Por segurança, confirme sua senha de novo para continuar.',
  rate_limit: 'Foram muitas tentativas seguidas. Espere um pouquinho e tente de novo.',
  weak_password: 'Use 8 caracteres ou mais, com letras e pelo menos um número.',
  same_password: 'Essa já é a sua senha atual. Escolha uma diferente.',
  invalid_email: 'Esse e-mail não parece certo. Pode conferir?',
  link_expired: 'Esse link já foi usado ou expirou. Peça um novo.',
  session_expired: 'Sua sessão terminou. Entre de novo para continuar.',
  birth_date: 'O FitBuddy é para quem tem 13 anos ou mais. Confira sua data de nascimento.',
  birth_date_locked: 'A data de nascimento já foi registrada e não pode ser trocada aqui.',
  teen_notice: 'Falta aceitar o aviso para menores de 18 anos. Volte ao primeiro passo.',
  professional_plan_required: 'Antes dos 18 anos, metas de calorias precisam vir de um nutricionista ou médico.',
  teen_calories_unavailable: 'Metas de calorias para menores de 18 anos ainda não estão disponíveis. Água e treinos continuam valendo.',
  teen_calories_below_floor: 'Essa meta de calorias está baixa para a sua idade. Confira o plano com o profissional que cuida de você.',
  mascot_locked: 'Esse buddy ainda está dormindo. Escolha outro por enquanto.',
  invalid_food: 'Confira a porção e os valores. Algum número está fora do esperado.',
  food_not_found: 'Não encontrei esse alimento. Busque de novo.',
  invalid_data: 'Algum dado não foi aceito. Confira e tente de novo.',
  unknown: 'Algo não saiu como esperado. Tente de novo daqui a pouco.',
} as const;

export type AppErrorCode = keyof typeof MESSAGES;

/** Único formato de erro que chega às telas. */
export class AppError extends Error {
  constructor(readonly code: AppErrorCode, readonly cause?: unknown) {
    super(MESSAGES[code]);
    this.name = 'AppError';
  }
}

const BY_CODE: Record<string, AppErrorCode> = {
  invalid_credentials: 'invalid_credentials',
  email_not_confirmed: 'email_not_confirmed',
  over_email_send_rate_limit: 'rate_limit',
  over_request_rate_limit: 'rate_limit',
  weak_password: 'weak_password',
  same_password: 'same_password',
  email_address_invalid: 'invalid_email',
  validation_failed: 'invalid_data',
  otp_expired: 'link_expired',
  flow_state_expired: 'link_expired',
  flow_state_not_found: 'link_expired',
  bad_code_verifier: 'link_expired',
  session_not_found: 'session_expired',
  session_expired: 'session_expired',
  refresh_token_not_found: 'session_expired',
  PGRST301: 'session_expired',
  '42501': 'session_expired',
  '23514': 'invalid_data',
  '22023': 'invalid_data',
};

const BY_MESSAGE: Record<string, AppErrorCode> = {
  birth_date_out_of_range: 'birth_date',
  teen_notice_required: 'teen_notice',
  birth_date_locked: 'birth_date_locked',
  professional_plan_required: 'professional_plan_required',
  teen_calories_unavailable: 'teen_calories_unavailable',
  teen_calories_below_floor: 'teen_calories_below_floor',
  reauthentication_required: 'reauthentication_required',
  mascot_locked: 'mascot_locked',
  invalid_food: 'invalid_food',
  food_not_found: 'food_not_found',
};

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const { code, message = '', name, status } = (error ?? {}) as {
    code?: string; message?: string; name?: string; status?: number;
  };
  const known = BY_MESSAGE[message] ?? (code ? BY_CODE[code] : undefined);
  if (known) return new AppError(known, error);
  if (status === 429) return new AppError('rate_limit', error);
  if (name === 'AuthPKCECodeVerifierMissingError') return new AppError('link_expired', error);
  if (name === 'AuthRetryableFetchError' || /network request failed|failed to fetch|fetch failed/i.test(message)) {
    return new AppError('network', error);
  }
  return new AppError('unknown', error);
}
