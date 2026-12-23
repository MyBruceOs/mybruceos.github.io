// Quatre dalles de matière, une seule lumière : l'heure règle le soleil, le pointeur l'approche.
const V = 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const F = `precision highp float;varying vec2 p;uniform vec2 uR;uniform vec4 uD[4];uniform sampler2D uC[4],uN[4];uniform vec3 uS;uniform vec3 uT;uniform vec2 uP;uniform float uK,uE;
void main(){vec2 x=p*uR;vec3 c=vec3(.07,.13,.11);
  for(int i=0;i<4;i++){vec4 d=uD[i];if(x.x<d.x||x.x>d.x+d.z||x.y<d.y||x.y>d.y+d.w)continue;
    vec2 u=(x-vec2(d.x+d.z*.5,d.y+d.w))/uE;vec3 b,n;
    if(i==0){b=texture2D(uC[0],u).rgb;n=texture2D(uN[0],u).rgb;}else if(i==1){b=texture2D(uC[1],u).rgb;n=texture2D(uN[1],u).rgb;}else if(i==2){b=texture2D(uC[2],u).rgb;n=texture2D(uN[2],u).rgb;}else{b=texture2D(uC[3],u).rgb;n=texture2D(uN[3],u).rgb;}
    b=pow(b,vec3(2.2));if(i==3)b*=.72;n=n*2.-1.;n.xy*=i==3?.27:1.35;n=normalize(n);
    vec3 l=normalize(vec3(uS.xy,uS.z));vec2 e=(uP-x)/uR.y;vec3 l2=normalize(vec3(e*1.4,.42));
    float df=max(dot(n,l),0.),d2=max(dot(n,l2),0.)*uK/(1.+dot(e,e)*7.);
    vec3 v=vec3(0,0,1),h=normalize(l+v),h2=normalize(l2+v);float br=i==0?1.:(i==1?.10:.03);
    float sp=pow(max(dot(n,h),0.),i==0?60.:14.)*br,s2=pow(max(dot(n,h2),0.),i==0?90.:16.)*br*uK;
    vec3 ciel=mix(vec3(.20,.28,.40),vec3(.34,.38,.42),clamp(uS.z*1.4,0.,1.));
    c=b*(uT*df*1.5+ciel*.62+vec3(1.,.93,.82)*d2*.55)+uT*sp*.55+vec3(1.,.95,.88)*s2*.9;
    c=c/(1.+c*.16);c=pow(c,vec3(1./2.2));
  }
  gl_FragColor=vec4(c,1.);}`;
const charge = (s) => new Promise((o, n) => { const i = new Image(); i.onload = () => o(i); i.onerror = n; i.src = s; });

export async function matieres(sec) {
  const toile = sec.querySelector('canvas'), dalles = [...sec.querySelectorAll('.dalles li')], cadre = sec.querySelector('.dalles'), heure = sec.querySelector('input'), lit = sec.querySelector('output');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dire = () => { const h = +heure.value; lit.textContent = `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}`; heure.setAttribute('aria-valuetext', lit.textContent); };
  dire(); heure.addEventListener('input', dire);
  const gl = toile.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) return console.warn(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
  gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const noms = ['mosaique', 'travertin', 'beton', 'chaux'], im = await Promise.all(noms.flatMap((n) => [charge(`m/${n}.webp`), charge(`m/${n}-r.webp`)])), an = gl.getExtension('EXT_texture_filter_anisotropic');
  // tailles puissance de deux pour pouvoir répéter la matière
  im.forEach((i, k) => { const c = document.createElement('canvas'); c.width = c.height = 1024; c.getContext('2d').drawImage(i, 0, 0, 1024, 1024); gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); });
  const u = (n) => gl.getUniformLocation(pr, n); gl.uniform1iv(u('uC'), [0, 2, 4, 6]); gl.uniform1iv(u('uN'), [1, 3, 5, 7]);
  const U = { R: u('uR'), D: u('uD'), S: u('uS'), T: u('uT'), P: u('uP'), K: u('uK'), E: u('uE') };
  let H = +heure.value, px = 0, py = 0, tx = 0, ty = 0, k = 0, tk = 0, vu = false, id = 0;
  const peint = () => {
    const r = cadre.getBoundingClientRect(), q = Math.min(devicePixelRatio || 1, 1.75), w = Math.round(r.width * q), h = Math.round(r.height * q);
    if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; gl.viewport(0, 0, w, h); }
    const D = new Float32Array(16); dalles.forEach((d, i) => { const b = d.getBoundingClientRect(); D.set([(b.left - r.left) * q, (b.top - r.top) * q, b.width * q, b.height * q], i * 4); });
    // de 7 h (rasant, à l'est) à 21 h (rasant, à l'ouest)
    const a = (H - 7) / 14 * Math.PI, z = Math.max(.10, Math.sin(a)), bas = 1 - Math.min(1, z * 1.35), soir = H > 14 ? 1 : .55;
    gl.uniform2f(U.R, w, h); gl.uniform4fv(U.D, D); gl.uniform3f(U.S, -Math.cos(a) * 1.15, -.42 - .2 * z, z * 1.05);
    const f = .35 + .85 * Math.sqrt(z); gl.uniform3f(U.T, f, f * (1 - .36 * bas * soir), f * (1 - .66 * bas * soir)); gl.uniform2f(U.P, px * q, py * q); gl.uniform1f(U.K, k); gl.uniform1f(U.E, 560 * q);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const tour = () => { id = 0; if (!vu || gl.isContextLost()) return; H += (+heure.value - H) * .12; px += (tx - px) * .14; py += (ty - py) * .14; k += (tk - k) * .08; peint(); id = requestAnimationFrame(tour); };
  cadre.addEventListener('pointermove', (e) => { const r = cadre.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (!tk) { px = tx; py = ty; } tk = 1; });
  cadre.addEventListener('pointerleave', () => { tk = 0; });
  if (calme) { const f = () => { H = +heure.value; peint(); }; heure.addEventListener('input', f); addEventListener('resize', f); f(); }
  else new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu && !id) id = requestAnimationFrame(tour); }).observe(cadre);
  sec.classList.add('vive');
  // si l'appareil reprend la mémoire vidéo, les photos des matières reviennent
  toile.addEventListener('webglcontextlost', () => { sec.classList.remove('vive'); toile.remove(); });
}
