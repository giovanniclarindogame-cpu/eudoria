'use strict';

// Acelera os confrontos. Portais, selos, transições e câmera continuam sendo
// processados pelo fluxo normal da fase.
async function atravessar({ enviar, aguardar, ordem }) {
  const portal = (x, cz = {}) => enviar({ cz: { ...cz, x }, tp: [0, x, 226] });
  const sala = id => aguardar({ sala: id, fade: null });
  await portal(2230, { cam: 1900, nt: 3, phase: 'walk', matar: true });
  await sala('encruzilhada');
  await portal(660);
  await aguardar({ sala: 'encruzilhada', selos: 0, fade: null });

  const alas = {
    arquivo: { porta: 400, altar: 1180, saida: 1500, encontros: 1, selo: 1 },
    arsenal: { porta: 920, altar: 1510, saida: 1810, encontros: 2, selo: 2 }
  };
  let selos = 0;
  for (const id of ordem) {
    const ala = alas[id];
    await portal(ala.porta);
    await sala(id);
    await enviar({
      cz: { x: ala.altar, cam: ala.altar - 170, nt: ala.encontros, phase: 'walk', matar: true, prismas: id === 'arquivo' },
      tp: [0, ala.altar, 318]
    });
    selos |= ala.selo;
    await aguardar({ sala: id, selos });
    await portal(ala.saida);
    await sala('encruzilhada');
  }
  await portal(660);
  await sala('trono');
  await enviar({ cz: { x: 770, cam: 760 }, tp: [0, 770, 294] });
  await aguardar({ sala: 'trono', ph: 'capitao' });
}

module.exports = { atravessar };
