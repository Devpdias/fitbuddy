/**
 * Formata no padrão brasileiro. Feito à mão porque o suporte a Intl varia
 * entre os motores JavaScript de cada aparelho.
 */
export function formatNumber(value: number, decimals = 0): string {
  const [int = '0', frac] = Math.abs(value).toFixed(decimals).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const negative = value < 0 && Number(value.toFixed(decimals)) !== 0;
  return `${negative ? '−' : ''}${grouped}${frac ? `,${frac}` : ''}`;
}

const MONTHS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

export function formatMonthYear(timestamp: string): string {
  const date = new Date(timestamp);
  return `${MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
}

export function greeting(hour: number): string {
  if (hour < 5) return 'Boa noite';
  if (hour < 12) return 'Bom dia';
  return hour < 18 ? 'Boa tarde' : 'Boa noite';
}
