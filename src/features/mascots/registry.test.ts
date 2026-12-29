import { MASCOT_STATES, mascotArt, poseOf, type MascotId } from './registry';

it('todo mascote tem imagem para todos os estados', () => {
  for (const id of Object.keys(mascotArt) as MascotId[]) {
    for (const state of MASCOT_STATES) expect(poseOf(id, state)).toBeTruthy();
  }
});

it('usa "pensando" enquanto não há arte triste', () => {
  expect(poseOf('nino', 'sad')).toBe(mascotArt.nino.poses.thinking);
});
