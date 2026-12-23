// Typographie française pour les textes écrits par les scripts :
// espaces insécables et apostrophes courbes.
export function typo(racine) {
  const m = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  for (let n = m.nextNode(); n; n = m.nextNode()) {
    const p = n.parentNode.nodeName;
    if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') continue;
    const t = n.nodeValue.replace(/ ([?!:;»€%])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/'/g, '’')
      .replace(/(\d) (m²|m³|m|km|h|cm)\b/g, '$1\u00a0$2').replace(/ × /g, '\u00a0×\u00a0');
    if (t !== n.nodeValue) n.nodeValue = t;
  }
}
