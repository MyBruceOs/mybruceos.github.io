import re,sys
s=open(sys.argv[1],encoding='utf-8').read()
s=re.sub(r"C'(\d+),(\d+),(\d+)'",lambda q:str(10**6+int(q.group(1))+256*int(q.group(2))+65536*int(q.group(3))),s); L=[]
for l in s.split('\n'):
    if re.match(r'\s*(#property|#include|input group)',l): l=''
    l=re.sub(r'^\s*input\s+','',l)
    code,com=l,''
    m=re.search(r'(?<!:)//',re.sub(r'"(?:\\.|[^"\\])*"',lambda q:'x'*len(q.group(0)),l))
    if m: code,com=l[:m.start()],l[m.start():]
    code=re.sub(r'"(?:\\.|[^"\\])*"',lambda q:'S('+q.group(0)+')',code)
    code=re.sub(r'(\w+)\s*&\s*(\w+)\[\]',r'Arr<\1> &\2',code)
    code=re.sub(r'(?<![\w.])(\w+)\s+((?:\w+\[\]\s*,\s*)*\w+\[\])\s*;',lambda q:f'Arr<{q.group(1)}> '+q.group(2).replace('[]','')+';',code)
    L.append(code+com)
open(sys.argv[2],'w').write('#include "shim.h"\n#line 1 "'+sys.argv[1].split('/')[-1]+'"\n'+'\n'.join(L))
