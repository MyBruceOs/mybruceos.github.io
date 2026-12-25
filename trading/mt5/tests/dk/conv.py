import re,sys
s=open(sys.argv[1],encoding='utf-8').read()
s=re.sub(r"C'(\d+),(\d+),(\d+)'",lambda q:str(10**6+int(q.group(1))+256*int(q.group(2))+65536*int(q.group(3))),s); L=[]
for l in s.split('\n'):
    if re.match(r'\s*(#property|#include|input group)',l): l=''
    l=re.sub(r'^\s*input\s+','',l)
    code,com=l,''
    m=re.search(r'(?<!:)//',re.sub(r'"(?:\\.|[^"\\])*"',lambda q:'x'*len(q.group(0)),l))
    if m: code,com=l[:m.start()],l[m.start():]
    code=re.sub(r'"(?:\\.|[^"\\])*"',lambda q:'S_('+q.group(0)+')',code)
    code=re.sub(r'(\w+)\s*&\s*(\w+)\[\]',r'Arr<\1> &\2',code)
    code=re.sub(r'(?<![\w.])(\w+)\s+((?:\w+\[\]\s*,\s*)*\w+\[\])\s*;',lambda q:f'Arr<{q.group(1)}> '+q.group(2).replace('[]','')+';',code)
    L.append(code+com)
# MQL5 permet d'appeler une fonction écrite plus bas, pas le C++ : déclarations ajoutées après le dernier enum
P=[];fin=0
for k,l in enumerate(L):
    if re.match(r'enum \w+',l): fin=k
    q=re.match(r'(?:const )?(\w+)\s+(\w+)\s*\((.*?)\)\s*(\{.*|//.*|)$',l)
    if not q or q.group(1) in('return','else','if','while','for','struct','enum','define') : continue
    suite=q.group(4) if q.group(4).startswith('{') else (L[k+1].strip() if k+1<len(L) else '')
    if not suite.startswith('{'): continue
    P.append(f'{q.group(1)} {q.group(2)}({q.group(3)});')
    a=re.sub(r'\s*=\s*[^,()]+(\([^)]*\))?(?=,|$)','',q.group(3))
    L[k]=l.replace('('+q.group(3)+')','('+a+')',1)
while '}' not in L[fin]: fin+=1
st=[f'struct {q.group(1)};' for q in (re.match(r'struct (\w+)',l) for l in L) if q]
L[fin]+=' '+' '.join(st+P)
open(sys.argv[2],'w').write('#include "shim.h"\n#line 1 "'+sys.argv[1].split('/')[-1]+'"\n'+'\n'.join(L))
