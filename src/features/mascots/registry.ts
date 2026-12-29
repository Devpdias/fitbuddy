import type { ImageSource } from 'expo-image';

import { colors } from '@/theme/tokens';

export const MASCOT_STATES = [
  'happy', 'celebrating', 'training', 'eating', 'sleeping', 'thinking', 'motivating', 'surprised', 'sad',
] as const;
export type MascotState = (typeof MASCOT_STATES)[number];

type Source = ImageSource | number;
type MascotArt = {
  background: string;
  /** `sad` é opcional até a arte existir; veja `poseOf`. */
  poses: Record<Exclude<MascotState, 'sad'>, Source> & { sad?: Source };
};

/**
 * Para incluir um personagem: uma linha na tabela `mascots` e uma entrada aqui.
 * Nome, papel e descrição vêm do banco; aqui ficam só as artes.
 */
export const mascotArt = {
  miau: {
    background: colors.greenSoft,
    poses: {
      happy: require('@assets/mascots/miau-hero.png'),
      celebrating: require('@assets/mascots/miau-festa.png'),
      training: require('@assets/mascots/miau-treina.png'),
      eating: require('@assets/mascots/miau-come.png'),
      sleeping: require('@assets/mascots/miau-calmo.png'),
      thinking: require('@assets/mascots/miau-pensa.png'),
      motivating: require('@assets/mascots/miau-pulo.png'),
      surprised: require('@assets/mascots/miau-surpreso.png'),
    },
  },
  nino: {
    background: colors.yellowSoft,
    poses: {
      happy: require('@assets/mascots/nino-feliz.svg'),
      celebrating: require('@assets/mascots/nino-festa.svg'),
      training: require('@assets/mascots/nino-treina.svg'),
      eating: require('@assets/mascots/nino-come.svg'),
      sleeping: require('@assets/mascots/nino-dorme.svg'),
      thinking: require('@assets/mascots/nino-pensa.svg'),
      motivating: require('@assets/mascots/nino-motiva.svg'),
      surprised: require('@assets/mascots/nino-surpreso.svg'),
    },
  },
  pipo: {
    background: colors.waterSoft,
    poses: {
      happy: require('@assets/mascots/pipo-feliz.svg'),
      celebrating: require('@assets/mascots/pipo-festa.svg'),
      training: require('@assets/mascots/pipo-treina.svg'),
      eating: require('@assets/mascots/pipo-come.svg'),
      sleeping: require('@assets/mascots/pipo-dorme.svg'),
      thinking: require('@assets/mascots/pipo-pensa.svg'),
      motivating: require('@assets/mascots/pipo-motiva.svg'),
      surprised: require('@assets/mascots/pipo-surpreso.svg'),
    },
  },
  balu: {
    background: colors.bearSoft,
    poses: {
      happy: require('@assets/mascots/balu-feliz.svg'),
      celebrating: require('@assets/mascots/balu-festa.svg'),
      training: require('@assets/mascots/balu-treina.svg'),
      eating: require('@assets/mascots/balu-come.svg'),
      sleeping: require('@assets/mascots/balu-dorme.svg'),
      thinking: require('@assets/mascots/balu-pensa.svg'),
      motivating: require('@assets/mascots/balu-motiva.svg'),
      surprised: require('@assets/mascots/balu-surpreso.svg'),
    },
  },
} satisfies Record<string, MascotArt>;

export type MascotId = keyof typeof mascotArt;

export const isMascotId = (id: string): id is MascotId => id in mascotArt;

export function poseOf(id: MascotId, state: MascotState): Source {
  const { poses }: MascotArt = mascotArt[id];
  return poses[state] ?? poses.thinking;
}
