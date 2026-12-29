/** Valores de design/telas/DS-Fundamentos e das telas. Não criar cores fora daqui. */
export const colors = {
  green: '#91B85B',
  greenDark: '#64883C',
  greenLight: '#B7D18A',
  greenAction: '#587A33',
  greenActionShadow: '#456128',
  greenText: '#446326',
  greenTextStrong: '#3E5926',
  greenLeaf: '#CFE0AC',
  greenTab: '#DFEBC6',
  greenSoft: '#DCE8C0',
  greenMist: '#EEF4DF',
  greenMistShadow: '#D5E3B8',
  hillFront: '#C6DBA0',
  hillShadow: '#9DBE6B',

  cream: '#FFF8E9',
  background: '#FFFCF4',
  white: '#FFFFFF',
  yellow: '#F5C65B',
  yellowSoft: '#FBE7B5',
  honey: '#E3A92F',
  water: '#8CC8E6',
  waterSoft: '#D3EAF4',
  bearSoft: '#F3DFC2',
  coral: '#C9654A',

  text: '#55452F',
  textSoft: '#6B5C44',
  line: '#E9E3D5',
  bubbleLine: '#E9DFC6',
  control: '#CFC5B0',
  disabled: '#E9E3D5',
  error: '#A8412C',
  errorLine: '#D9694F',
  overlay: 'rgba(62,48,30,0.42)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, huge: 44 } as const;
export const radius = { field: 18, item: 24, card: 28, sheet: 32, button: 36, full: 999 } as const;
export const hitSize = 44;

export const fonts = {
  title: 'Fredoka_600SemiBold',
  regular: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extra: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
} as const;

/** Durações de DS-Movimento, em ms. */
export const motion = { press: 100, screen: 260, sheet: 300, buddy: 600, progress: 800 } as const;
