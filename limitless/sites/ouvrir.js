// Chargé avant l'affichage : la page s'ouvre depuis le panneau que le visiteur vient de choisir.
addEventListener('pagereveal', async (e) => {
  let d = null;
  try { d = sessionStorage.getItem('ouvre'); sessionStorage.removeItem('ouvre'); } catch {}
  if (!d || !e.viewTransition) return;
  const r = document.documentElement;
  r.style.setProperty('--ouvre', `inset(${d.split(' ').map((n) => `${parseFloat(n)}%`).join(' ')})`);
  r.classList.add('ouvre');
  await e.viewTransition.finished.catch(() => {});
  r.classList.remove('ouvre');
});
