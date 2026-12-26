from base import *; import pickle,io,contextlib
from grille import V
with contextlib.redirect_stdout(io.StringIO()): from pivots import sst
fr=lambda v,n=1:('+' if v>0.049 else '−' if v<-.049 else '')+f'{abs(v):.{n}f}'.replace('.',',')
def bg(v,m): a=min(1,abs(v)/m); return f"background:rgba({'63,182,139' if v>0 else '229,83,75'},{.10+.5*a:.2f})" if abs(v)>.04 else ''
L=[('Objectif seul',None),('3R (réglage actuel)',('fixe','3R')),('4R',('fixe','4R')),('5R',('fixe','5R')),('6R',('fixe','6R')),('Aucun objectif, sortie 22 h',('fixe','sans objectif')),
('Stop à zéro dès +1,5R',None),('objectif 3R',('zéro','stop à 0 à +1.5R, 3R')),('objectif 4R',('zéro','stop à 0 à +1.5R, 4R')),('objectif 5R',('zéro','stop à 0 à +1.5R, 5R')),
('Stop suiveur',None),('à 1R du plus haut dès +1,5R',('suiveur','suit à 1R dès +1.5R, sans objectif')),('à 1R du plus haut dès +2,5R',('suiveur','suit à 1R dès +2.5R, sans objectif')),('derrière les pivots M15 dès +1,5R, objectif 5R','P'),
('Sortie en deux fois',None),('moitié à 1,5R, reste 5R',('partiel','50% à 1.5R, reste 5R')),('moitié à 3R, reste 5R',('partiel','50% à 3R, reste 5R'))]
b=stats(O,bilan(O,tp=3)); h=''
for n,k in L:
    if k is None: h+=f'<tr class="g"><td colspan="7">{n}</td></tr>'; continue
    r=np.array([sst(p,5,1.5,15,1)-p['c_'] for p in O]) if k=='P' else bilan(O,**V[k]); s=stats(O,r); act=k==('fixe','3R')
    print(n,s)
    c=''.join(f'<td style="{"" if act else bg(v-w,12)}">{fr(v)}</td>' for v,w in zip(s['y'],b['y'])); h+=f'<tr class="{"act" if act else "best" if k==("fixe","5R") else ""}"><td>{n}</td>{c}<td style="{"" if act else bg(s["tot"]-b["tot"],16)}"><b>{fr(s["tot"])}</b></td><td>{s["win"]:.0f} %</td><td>{fr(s["dd"])}</td></tr>'
z=pd.read_pickle('mois.pkl'); MO='Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc'.split(); g=''
for v,t in(('3R','Objectif 3R (actuel)'),('5R','Objectif 5R')):
    g+=f'<h2>{t}, mois par mois (en R)</h2><table class="m"><tr><th></th>'+''.join(f'<th>{m}</th>' for m in MO)+'<th>Année</th></tr>'
    for y in('2024','2025','2026'):
        q=z[v][z.index.str[:4]==y].values; g+=f'<tr><td>{y}</td>'+''.join('<td class="x">–</td>' if x!=x else f'<td style="{bg(x,8)}">{fr(x)}</td>' for x in q)+f'<td style="{bg(np.nansum(q),30)}"><b>{fr(np.nansum(q))}</b></td></tr>'
    g+='</table>'
open('image.html','w').write(f'''<meta charset=utf-8><style>*{{box-sizing:border-box}}body{{margin:0;background:#0f1115;color:#e8eaed;font:15px Inter,system-ui,sans-serif;width:1060px;padding:28px 32px}}h1{{font-size:23px;margin:0 0 4px}}h2{{font-size:16px;margin:26px 0 10px}}p{{color:#a3a9b3;margin:0 0 6px}}table{{border-collapse:separate;border-spacing:2px;width:100%}}td,th{{padding:7px 9px;text-align:right;border-radius:4px;font-variant-numeric:tabular-nums}}th{{color:#a3a9b3;font-weight:500;font-size:13px}}td:first-child,th:first-child{{text-align:left}}.g td{{color:#a3a9b3;font-size:13px;padding-top:12px}}.act td{{background:#23262e}}.best td:first-child{{font-weight:700}}.m td,.m th{{text-align:center;padding:8px 4px}}.x{{color:#5d6470}}.bar{{display:flex;gap:2px;height:54px}}.bar div{{display:flex;align-items:center;justify-content:center;border-radius:4px;font-weight:600}}.lg{{display:flex;gap:2px;color:#a3a9b3;font-size:13px;margin-top:6px}}</style>
<h1>Or 3R : que faire une fois le trade lancé ?</h1><p>150 trades, 2024 à nov. 2026, frais déduits, sortie à 22 h au plus tard. 1R = le risque du trade.</p>
<h2>Les 64 trades qui ont atteint +1,5R</h2><div class="bar"><div style="flex:28;background:#2f8f6c">28 vont à 3R (44 %)</div><div style="flex:25;background:#3a4252">25 finissent à 22 h (39 %)</div><div style="flex:11;background:#b0453f">11 au stop (17 %)</div></div><div class="lg"><div style="flex:28;text-align:center">dont 16 à 4R et 10 à 5R</div><div style="flex:25;text-align:center">à +1,3R en moyenne</div><div style="flex:11;text-align:center">−1R</div></div>
<h2>Résultat en R selon la sortie</h2><table><tr><th>Sortie</th><th>2024</th><th>2025</th><th>2026</th><th>3 ans</th><th>Gagnants</th><th>Pire baisse</th></tr>{h}</table><p style="margin-top:8px;font-size:13px">Vert : mieux que le réglage actuel. Rouge : moins bien.</p>{g}''')
