// The 3D world: raw WebGL2, no library. One particle cloud with five shapes, a lit floor,
// real figures that block the light, and threads. film.js feeds it one state object per frame.
window.createWorld = function (canvas) {
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:true, powerPreference:'high-performance'});
  if (!gl) return null;
  const TAU = Math.PI * 2, small = Math.min(innerWidth, innerHeight) < 700;
  const N = small ? 11000 : 20000;
  let seedN = 7; const R = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;

  // --- shapes ---------------------------------------------------------------
  const thread = u => { // a ball of thread wound by the travelling light
    const a = TAU * 24 * u, b = TAU * 2.3 * u + .5, c = TAU * 1.45 * u, r = .28 + .92 * Math.sqrt(u);
    let x = Math.cos(a) * r, y = Math.sin(a) * r, z = 0, t;
    t = y * Math.cos(b) - z * Math.sin(b); z = y * Math.sin(b) + z * Math.cos(b); y = t;
    t = x * Math.cos(c) + z * Math.sin(c); z = -x * Math.sin(c) + z * Math.cos(c); x = t;
    return [x, y + 1.9, z];
  };
  const IN = Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  const starV = (k, r) => { const q = k % 2 ? IN : 1; return [Math.cos(k * TAU / 16) * r * q, Math.sin(k * TAU / 16) * r * q]; };
  const star = (t, r) => { const f = (t % 1) * 16, k = Math.floor(f), m = f - k, A = starV(k, r), B = starV(k + 1, r); return [A[0] + (B[0] - A[0]) * m, A[1] + (B[1] - A[1]) * m]; };
  const LAY = 30, H = 8.4;
  const tower = (l, t) => { const h = l / (LAY - 1), r = 1.75 - .75 * h, w = h * 1.18, s = star(t, r), c = Math.cos(w), n = Math.sin(w); return [s[0] * c - s[1] * n, .02 + h * H, s[0] * n + s[1] * c]; };

  // people: capsules, shared by the dark solid bodies and the particles on them
  const PEOPLE = [], NP = 9, RAD = 2.9;
  for (let i = 0; i < NP; i++) {
    const a = (i + .5) / NP * TAU + (R() - .5) * .2, rr = RAD + (R() - .5) * .5, s = .93 + R() * .16, dress = [1, 4, 6, 8].includes(i);
    PEOPLE.push({a, x: Math.sin(a) * rr, z: Math.cos(a) * rr, s, dress, arm: [.1, .7, .45, .9, .2, .6, .4, .75, .9][i], turn: (R() - .5) * .5});
  }
  const caps = p => {
    const f = p.arm, c = [], add = (x0, y0, z0, r0, x1, y1, z1, r1, fx = 1) => c.push({a:[x0, y0, z0], b:[x1, y1, z1], r0, r1, fx});
    // head, hair, neck
    add(0, 1.585, .03, .07, 0, 1.665, .005, .088); add(0, 1.45, -.005, .05, 0, 1.56, .005, .046);
    if (p.dress) { add(0, 1.66, -.03, .088, 0, 1.6, -.05, .08); if (f > .5) add(0, 1.56, -.075, .055, 0, 1.2, -.13, .03); else add(0, 1.69, -.115, .045, 0, 1.7, -.12, .045); }
    // sloping shoulders, chest and waist as one soft volume
    const w = p.dress ? .85 : 1;
    add(-.055, 1.43, -.005, .05, -.165 * w, 1.375, 0, .062); add(.055, 1.43, -.005, .05, .165 * w, 1.375, 0, .062);
    add(0, 1.1, 0, .115 * w, 0, 1.31, 0, .15 * w); add(-.07 * w, 1.12, 0, .085 * w, -.09 * w, 1.33, 0, .1 * w); add(.07 * w, 1.12, 0, .085 * w, .09 * w, 1.33, 0, .1 * w);
    if (p.dress) { add(0, .98, 0, .145, 0, 1.12, 0, .11); add(0, .05, 0, .235, 0, .98, 0, .14); add(-.07, .05, .03, .15, 0, .9, 0, .1); add(.08, .05, -.02, .15, 0, .9, 0, .1); }
    else {
      add(0, .92, 0, .14, 0, 1.1, 0, .12);
      add(-.1, .08, 0, .052, -.095, .5, .01, .066); add(-.095, .5, .01, .066, -.075, .92, 0, .09); add(.11, .08, .06, .052, .1, .5, .04, .066); add(.1, .5, .04, .066, .075, .92, 0, .09);
      add(-.1, .035, .01, .04, -.115, .03, .15, .036); add(.11, .035, .07, .04, .125, .03, .21, .036);
    }
    // arms rest against the body; one or both hands lift toward the light
    const arm = (s, up) => { const x = s * .2 * w, e = up ? [s * .235, 1.1, .05] : [s * .245, 1.09, -.02], h = up ? [s * .13, 1.2, .27] : [s * .215, .84, .06];
      add(x, 1.36, 0, .057, ...e, .044); add(...e, .043, ...h, .03); add(...h, .03, h[0] - s * .01, h[1] + (up ? .05 : -.07), h[2] + (up ? .05 : .015), .022); };
    arm(-1, f > .55); arm(1, f < .3 || f > .8);
    return c;
  };
  const onCap = (c, u, v) => { // v in -.25..1.25 (ends are round)
    const d = [c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]], L = Math.hypot(...d), w = d.map(q => q / L);
    const up = Math.abs(w[1]) > .8 ? [1, 0, 0] : [0, 1, 0];
    let e = [w[1] * up[2] - w[2] * up[1], w[2] * up[0] - w[0] * up[2], w[0] * up[1] - w[1] * up[0]]; const el = Math.hypot(...e); e = e.map(q => q / el);
    const g = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]];
    const t = Math.min(1, Math.max(0, v)), cap = v < 0 ? v / .25 : v > 1 ? (v - 1) / .25 : 0, si = Math.sin(cap * Math.PI / 2), co = Math.cos(cap * Math.PI / 2);
    const r = c.r0 + (c.r1 - c.r0) * t, n = [0, 1, 2].map(i => (e[i] * Math.cos(u) + g[i] * Math.sin(u)) * co + w[i] * si);
    return [[0, 1, 2].map(i => c.a[i] + d[i] * t + n[i] * r), n];
  };
  const place = (p, q, n) => { // face the centre
    const f = p.a + Math.PI + p.turn, c = Math.cos(f), s = Math.sin(f), rot = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c], a = rot(q), b = rot(n);
    return [[a[0] * p.s + p.x, Math.max(.004, a[1] * p.s), a[2] * p.s + p.z], b];
  };
  const body = [], idx = [];
  const areas = [];
  PEOPLE.forEach(p => caps(p).forEach(c => {
    const L = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]);
    areas.push({p, c, A: (L + c.r0 + c.r1) * (c.r0 + c.r1)});
    const U = 14, V = [-.25, -.15, -.07, 0, .5, 1, 1.07, 1.15, 1.25], o = body.length / 6;
    V.forEach(v => { for (let i = 0; i <= U; i++) { const [q, n] = onCap(c, i / U * TAU, v), [a, b] = place(p, q, n); body.push(...a, ...b); } });
    for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < U; i++) { const k = o + j * (U + 1) + i; idx.push(k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1); }
  }));
  const tot = areas.reduce((s, q) => s + q.A, 0);

  const P = new Float32Array(N * 20);
  for (let i = 0, ai = 0, acc = areas[0].A; i < N; i++) {
    const seed = R(), u = R(), o = i * 20, j = () => (R() - .5);
    // 0 dust
    const rr = 7 * Math.cbrt(R()), th = R() * TAU, cy = R() * 2 - 1, sy = Math.sqrt(1 - cy * cy);
    P.set([rr * sy * Math.cos(th) * 1.3, Math.abs(rr * cy * .75) + .05, rr * sy * Math.sin(th), seed], o);
    // 1 thread
    const t = thread(u); P.set([t[0] + j() * .03, t[1] + j() * .03, t[2] + j() * .03, u], o + 4);
    // 2 people
    while ((i + .5) / N * tot > acc && ai < areas.length - 1) acc += areas[++ai].A;
    const {p, c} = areas[ai], [q, n] = onCap(c, R() * TAU, -.25 + R() * 1.5), [a, b] = place(p, q, n), d = Math.hypot(a[0], a[1] - 1.35, a[2]);
    const lit = Math.max(0, -(a[0] * b[0] + (a[1] - 1.35) * b[1] + a[2] * b[2]) / d);
    P.set([a[0] + b[0] * .012, a[1] + b[1] * .012, a[2] + b[2] * .012, .06 + lit], o + 8);
    // 3 tower: mostly on the star layers, some in the eight ribs
    let w, h;
    if (R() < .82) { const l = Math.floor(R() * LAY); w = tower(l, R()); h = l / (LAY - 1); }
    else { h = R(); w = tower(h * (LAY - 1), Math.floor(R() * 8) / 8); }
    P.set([w[0] + j() * .025, w[1] + j() * .025, w[2] + j() * .025, h], o + 12);
    // 4 ecosystem: lights lifting off the carpet
    const gx = Math.round(j() * 16) * 4, gz = Math.round(-R() * 13 + 2) * 4, s = star(R(), 1.45), up = R();
    const col = up < .5; P.set([gx + (col ? j() * .12 : s[0]), col ? Math.pow(R(), 2.2) * 2.6 : .03, gz + (col ? j() * .12 : s[1]), (Math.abs(gx * 7 + gz * 3) % 5) < 2 ? 1 : 0], o + 16);
  }
  const lines = [], M = small ? 3500 : 6000;
  for (let i = 0; i < M; i++) for (const k of [i, i + 1]) lines.push(...thread(k / M), k / M);
  const nThread = lines.length / 4;
  for (let l = 0; l < LAY; l++) for (let k = 0; k < 16; k++) for (const e of [k, k + 1]) lines.push(...tower(l, (e % 16) / 16), l / (LAY - 1));
  for (let l = 0; l < LAY - 1; l++) for (let k = 0; k < 16; k++) for (const e of [0, 1]) lines.push(...tower(l + e, k / 16), (l + e) / (LAY - 1));
  const nTower = lines.length / 4 - nThread;
  // arcs of light between projects, drawn outwards from the three hubs
  const HUBS = [[-4, -4], [4, -8], [0, 4]];
  for (let i = 0; i < 84; i++) {
    const a = i < 3 ? HUBS[i] : i < 60 ? HUBS[i % 3] : [Math.round((R() - .5) * 12) * 4, Math.round(-R() * 10) * 4], b = i < 3 ? HUBS[(i + 1) % 3] : [Math.round((R() - .5) * 18) * 4, Math.round(-R() * 13 + 2) * 4], L = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (!L) continue;
    const k0 = Math.hypot(...a) / 62, S = 36, pt = t => [a[0] + (b[0] - a[0]) * t, Math.sin(t * Math.PI) * L * .17, a[1] + (b[1] - a[1]) * t, k0 + t * L / 62 + .05];
    for (let s = 0; s < S; s++) lines.push(...pt(s / S), ...pt((s + 1) / S));
  }
  const nArc = lines.length / 4 - nThread - nTower;

  // --- shaders --------------------------------------------------------------
  const HEAD = `#version 300 es
precision highp float;
uniform mat4 V;uniform vec3 C,L;uniform vec2 K,O,RES;uniform float I,T,FAR;
`;
  const PROJ = `vec4 proj(vec3 p){vec3 v=(V*vec4(p,1.)).xyz;float w=-v.z;return vec4(v.x*K.x+O.x*w,v.y*K.y+O.y*w,w*1.0004-.1,w);}
`;
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, HEAD + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
    for (let i = 0; i < 5; i++) gl.bindAttribLocation(p, i, 'a' + i);
    gl.linkProgram(p); const loc = {}; return {p, u: n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(p, n)};
  };
  const FULL = `out vec2 s;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);s=p;gl_Position=vec4(p,1.,1.);}`;

  // Sky, floor, light pool, reflection, shadows of the people, carpet
  const bg = prog(FULL, `in vec2 s;out vec4 o;uniform vec3 F[${NP}];uniform float PEO,ECO,GROW,DAWN;
float h1(float n){return fract(sin(n)*43758.5);}
float h2(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float star(vec2 p){p=abs(p);return min(max(p.x,p.y),(p.x+p.y)*.7071);}
float ln(float d,float w,float a){return (1.-smoothstep(w,w+a*1.4,abs(d)))*(1.-smoothstep(.12,.5,a));}
void main(){
 vec3 d=normalize((vec4((s-O)/K,-1.,0.)*V).xyz);
 vec3 warm=vec3(1.,.74,.40),col=vec3(.0016,.0018,.0018);
 float el=max(d.y,0.),az=atan(d.x,-d.z);
 vec3 sky=mix(vec3(.40,.19,.055),vec3(.012,.022,.020),smoothstep(0.,.19,el));sky=mix(sky,vec3(.0016,.0022,.0028),smoothstep(.08,.5,el));
 sky*=.35+.95*exp(-az*az*3.);
 vec2 sg=vec2(az,el)*70.;float st=step(.985,h2(floor(sg)))*smoothstep(.35,.0,length(fract(sg)-.5))*smoothstep(.08,.35,el);
 sky+=st*vec3(.5,.46,.38);
 float r1=.045+.075*ns(az*4.+3.)+.03*ns(az*13.)+.008*ns(az*47.),r2=.012+.05*ns(az*6.5+20.)+.018*ns(az*21.);
 float e=.0025;
 sky=mix(vec3(.016,.0115,.008),sky,smoothstep(r1-e,r1+e,d.y));
 sky=mix(vec3(.0035,.0035,.003),sky,smoothstep(r2-e,r2+e,d.y));
 vec3 mist=vec3(.30,.14,.045)*.3*exp(-abs(d.y)*24.)*exp(-az*az*5.)*DAWN;
 if(d.y>=-.0005)sky+=mist*smoothstep(.02,.0,d.y-r2)+mist*.3;
 col=mix(col,sky,DAWN);
 float w=fwidth(d.y);
 if(d.y<-.0005){
  float t=-C.y/d.y;vec3 p=C+d*t,l=L-p;float r=dot(l,l),q=length(p.xz);
  float fog=exp(-t*mix(.055,.021,ECO));
  float sh=1.;
  if(PEO>.001){for(int i=0;i<${NP};i++){vec2 f=F[i].xy,n=normalize(f);float R=length(f),a=dot(p.xz,n),b=abs(p.x*n.y-p.z*n.x),ww=F[i].z*a/R,bl=.02+.09*max(0.,a-R);
    sh*=1.-.93*smoothstep(R-.12,R+.1,a)*(1.-smoothstep(ww-bl,ww+bl,b));}sh=mix(1.,sh,PEO);}
  vec2 c=p.xz/4.,ce=floor(c+.5),g=c-ce;float aa=max(fwidth(c.x),fwidth(c.y));
  float s1=star(g),pat=ln(s1-.36,.003,aa)+.7*ln(s1-.255,.002,aa)+.9*ln(s1-.075,.002,aa);
  float dm=abs(g.x)+abs(g.y);pat+=.55*ln(dm-.5,.0015,aa)*step(.36,s1);
  vec2 gg=abs(g)-.5;pat+=.8*ln(star(gg)-.1,.002,aa);
  float dif=I*l.y/(pow(r,1.5)+.35);
  col+=warm*dif*sh*(.045+.55*pat*.5)*fog;
  vec3 rf=normalize(vec3(d.x,-d.y,d.z));float k=max(0.,dot(rf,normalize(l)));
  col+=vec3(1.,.8,.5)*I*sh*fog*1.25*exp(d.y*5.)*(.3*pow(k,900.)+.055*pow(k,90.))*(1.+pat); // weaker when looked down on, as on wet stone
  if(ECO>.001){
   float rn=h2(ce),rd=length(ce*4.),wv=GROW*62.;
   float on=smoothstep(wv,wv-7.,q+rn*3.),edge=smoothstep(wv-9.,wv-1.,q)*on;
   float hub=(all(equal(ce,vec2(-1.,-1.)))||all(equal(ce,vec2(1.,-2.)))||all(equal(ce,vec2(0.,1.))))?1.:0.;float lit=max(hub,smoothstep(.70,1.,rn));if(abs(ce.x)<.5&&ce.y<.5&&ce.y>-3.5)lit=0.;float tw=(.8+.2*sin(T*.7+rn*40.))*(.035+lit*1.1*(1.-smoothstep(.37,.46,s1)));
   vec3 hue=(hub>.5&&ce.y<0.)?(ce.x>0.?vec3(.16,.62,.40):warm):mod(abs(ce.x*28.+ce.y*12.),5.)<2.?vec3(.16,.62,.40):warm;
   float fill=exp(-s1*11.)*.8+.045*(1.-smoothstep(.34,.36,s1));
   col+=hue*(pat*.62*tw+fill*tw+edge*pat*1.6)*on*ECO*exp(-t*.026);
   col=mix(col,vec3(.006,.005,.0038),(1.-exp(-t*.011))*DAWN);col+=mist*1.3;
  }
 }
 col*=1.-.32*dot(s*.72,s*.72);
 col=1.-exp(-col*1.7);col=pow(col,vec3(.4545));
 col+=(h2(gl_FragCoord.xy+fract(T))-.5)*.014;
 o=vec4(col,1.);}`);

  const pts = prog(`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 a3;layout(location=4)in vec4 a4;
uniform vec4 M;uniform float FOC,PX,GROW,DIM;out vec4 c;
${PROJ}
void main(){float sd=a0.w,u=a1.w;
 float e1=smoothstep(u,u+.07,M.x*1.08),k2=sd*.55,e2=smoothstep(k2,k2+.45,M.y),k3=a3.w*.72,e3=smoothstep(k3,k3+.28,M.z),e4=M.w;
 vec3 dr=vec3(sin(T*.13+sd*90.),sin(T*.17+sd*70.),cos(T*.11+sd*50.));
 vec3 p=mix(a0.xyz+dr*.35,a1.xyz,e1);p=mix(p,a2.xyz,e2);p=mix(p,a3.xyz,e3);p=mix(p,a4.xyz,e4);
 float sw=(e1*(1.-e1)*.5+e2*(1.-e2)*3.6+e3*(1.-e3)*4.)*(1.-e4);
 p+=vec3(sin(p.y*1.7+sd*19.+T*.3),.7*cos(p.x*1.3+sd*23.),cos(p.y*1.5+sd*31.+T*.2))*sw*.5+dr*.006;
 p.y+=e4*sin(T*.5+sd*30.)*.05;
 vec3 l=L-p;float dd=dot(l,l);
 float b=(.012+I*.5/(.25+dd*1.5))*step(.35,sd);
 b=mix(b,.36+.9*exp(-dd*5.),e1);
 b=mix(b,a2.w*I*(.7+1.6*sd)*2.3/(.6+dd),e2);
 b=mix(b,.42+1.1*exp(-abs(L.y-p.y)*2.2),e3);
 float q=length(p.xz);b=mix(b,(.5+.5*sin(T+sd*60.))*1.1*smoothstep(GROW*62.,GROW*62.-6.,q)*exp(-length(p-C)*.03),e4);
 b+=sw*.5;
 vec3 hu=mix(vec3(1.,.80,.50),vec3(1.,.93,.80),sd*sd);hu=mix(hu,vec3(.42,.95,.68),e4*a4.w);
 vec4 g=proj(p);gl_Position=g;float w=max(g.w,.05);
 float sz=PX*(.0042+.006*sd*sd)*mix(1.,.5,e2*(1.-e3))*mix(1.,2.2,e4)/w,coc=PX*.011*abs(w-FOC)/(w*max(FOC,1.));
 float S=clamp(sz+coc,1.4,60.);gl_PointSize=S;
 b*=min(1.,(sz*sz*1.6+1.2)/(S*S))*smoothstep(.15,mix(.9,8.,e4),w); // no large discs right in front of the lens at dawn
 c=vec4(hu,b*DIM);}`,
 `in vec4 c;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.25,r);o=vec4(c.rgb*c.a*a,1.);}`);

  // The horse of light. Points are in the pixels of the source photo; joints are placed on the same picture.
  const steed = prog(`layout(location=0)in vec4 a0;layout(location=1)in vec2 a1;uniform vec4 H;uniform float YAW,GAIT,PH,PX,MIR,SOLID,A;out vec4 c;
${PROJ}
void turn(inout vec2 p,vec2 o,float a){float s=sin(a),k=cos(a);p-=o;p=vec2(p.x*k-p.y*s,p.x*s+p.y*k)+o;}
void main(){vec2 p=a0.xy;float id=a1.x,sd=a1.y,z=a0.z,y=p.y,W=6.2832;
 // angles are in photo space (y down, the horse faces -x): positive swings a hanging leg forward
 if(id>.5&&id<4.5){bool fr=id<2.5;float o=id<1.5?.52:id<2.5?.40:id<3.5?.0:.10,a=W*(PH+o);
  vec2 top=fr?vec2(975.,520.):vec2(1312.,480.),kn=id<1.5?vec2(963.,692.):id<2.5?vec2(1001.,692.):id<3.5?vec2(1322.,690.):vec2(1384.,682.),
   fe=id<1.5?vec2(957.,812.):id<2.5?vec2(1000.,812.):id<3.5?vec2(1298.,808.):vec2(1384.,808.);
  float up=GAIT*(fr?.12+.78*sin(a):.02+.72*sin(a)),fl=GAIT*max(0.,sin(a+1.35));
  turn(p,fe,-(fr?.9:.7)*fl*smoothstep(800.,822.,y));
  turn(p,kn,(fr?-1.55:.62)*fl*smoothstep(676.,706.,y));
  turn(p,top,up*(fr?smoothstep(545.,625.,y):smoothstep(545.,665.,y)));
  z+=(id<1.5||(id>2.5&&id<3.5))?-55.:15.;}
 if(id>4.5){float l=clamp((y-420.)/400.,0.,1.);turn(p,vec2(1368.,425.),-GAIT*(1.02+.12*sin(W*PH))*smoothstep(0.,.12,l)-l*l*(.05*sin(T*1.1)+GAIT*.22*sin(W*PH-l*3.)));}
 if(id>4.5){float l=clamp((y-430.)/390.,0.,1.);p.y+=(sd-.5)*l*l*GAIT*95.;p.x+=l*l*GAIT*70.*fract(sd*31.);}
 float nk=smoothstep(1010.,850.,a0.x)*smoothstep(520.,330.,y);
 turn(p,vec2(965.,470.),nk*(GAIT*(-.26+.10*sin(W*PH+.6))+.018*sin(T*.6)));
 turn(p,vec2(1150.,480.),GAIT*.075*sin(W*PH+2.2));
 vec3 q=vec3((1165.-p.x)/300.,(858.-p.y)/300.+GAIT*.13*(.5+.5*sin(W*PH-.6)),z/300.);
 float fly=step(.9,sd)*GAIT*fract(sd*137.+PH*1.3);q.x-=fly*2.4;q.y+=fly*.35*sin(sd*300.);
 q*=H.w;float s=sin(YAW),k=cos(YAW);q=vec3(q.x*k+q.z*s,q.y*MIR,-q.x*s+q.z*k)+H.xyz;
 vec4 g=proj(q);gl_Position=g;float w=max(g.w,.1),S=PX*H.w*.0145*(.75+.6*fract(sd*57.))/w;
 gl_PointSize=max(SOLID>.5?S*2.6:S,1.3);
 vec3 l=L-q;float b=a0.w*(.75+.35*sin(T*1.3+sd*80.)*sd)+.5*I*a0.w/(1.+dot(l,l)*.25);
 b*=1.15*(1.-fly)*min(1.,.45+S*.4);if(MIR<0.)b*=.2*exp(-abs(q.y)*.5);
 c=vec4(mix(vec3(1.,.70,.34),vec3(1.,.94,.80),a0.w*a0.w),b*A);if(SOLID>.5)c=vec4(vec3(1.,.60,.24)*(.05+.52*a0.w*a0.w)*A,min(A,1.)*.8*(1.-step(.9,sd)));}`,
 `in vec4 c;out vec4 o;uniform float SOLID;void main(){float r=length(gl_PointCoord-.5)*2.,a=smoothstep(1.,.3,r);o=SOLID>.5?vec4(c.rgb*c.a*a,c.a*a):vec4(c.rgb*c.a*a,1.);}`);

  const mesh = prog(`layout(location=0)in vec3 a0;layout(location=1)in vec3 a1;out vec3 p,n;${PROJ}void main(){p=a0;n=a1;gl_Position=proj(a0);}`,
 `in vec3 p,n;out vec4 o;uniform float A;void main(){vec3 l=L-p,N=normalize(n);float d=dot(l,l);float k=max(0.,dot(N,l)/sqrt(d));
 vec3 v=normalize(C-p);float rim=pow(1.-max(0.,dot(N,v)),3.)*max(0.,dot(N,l)/sqrt(d)+.35);
 vec3 c=vec3(1.,.70,.38)*I*(k*k*.075+rim*.6)/(.5+d)+vec3(.0008);c=pow(1.-exp(-c*1.7),vec3(.4545));o=vec4(c*A,A);}`);

  const lin = prog(`layout(location=0)in vec4 a0;uniform float KEY,A;out float b;${PROJ}
void main(){float k=a0.w,h=KEY-k;b=A*step(0.,h)*(.34+1.5*exp(-h*26.))*smoothstep(.1,1.2,(V*vec4(a0.xyz,1.)).z*-1.);gl_Position=proj(a0.xyz);}`,
 `in float b;out vec4 o;void main(){o=vec4(vec3(1.,.79,.48)*b,1.);}`);

  const glow = prog(`uniform float SZ;out vec2 q;${PROJ}void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*SZ;vec4 g=proj(L);g.xy+=q*K;gl_Position=g;}`,
 `in vec2 q;out vec4 o;uniform float SZ;void main(){float r=length(q),f=max(0.,1.-r/SZ);f*=f;
 float core=smoothstep(.055,.02,r),h=.016/(r*r+.012)*.55+.05/(r+.12);float st=exp(-abs(q.y)*70.)*exp(-abs(q.x)*2.2)*.3;
 vec3 c=vec3(1.,.95,.85)*core*1.6+(vec3(1.,.72,.38)*h+vec3(1.,.8,.55)*st)*f;o=vec4(c*min(I,1.7),1.);}`);

  // --- buffers --------------------------------------------------------------
  const vao = (data, stride, attrs, ix) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); attrs.forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, o * 4); }); if (ix) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); } return v; };
  const vP = vao(P, 20, [[4, 0], [4, 4], [4, 8], [4, 12], [4, 16]]);
  const vB = vao(new Float32Array(body), 6, [[3, 0], [3, 3]], new Uint32Array(idx));
  const vL = vao(new Float32Array(lines), 4, [[4, 0]]);
  const raw = Uint8Array.from(atob(window.HORSE || ''), c => c.charCodeAt(0)), NH = raw.length / 8, hd = new Float32Array(NH * 6);
  for (let i = 0; i < NH; i++) { const b = raw.subarray(i * 8, i * 8 + 8); hd.set([b[0] * 256 + b[1], b[2] * 256 + b[3], b[4], b[5] / 255, b[6], b[7] / 255], i * 6); }
  const vH = vao(hd, 6, [[4, 0], [2, 4]]);
  const v0 = gl.createVertexArray();
  const F = new Float32Array(PEOPLE.flatMap(p => [p.x, p.z, p.dress ? .3 : .25]));

  let W = 1, Hh = 1, dpr = 1, quality = 1;
  const view = new Float32Array(16);
  const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lens = {};

  return {
    thread, H,
    lower() { if (quality > .55) { quality -= .15; this.resize(); return true; } return false; },
    raise() { quality = Math.min(1, quality + .15); this.resize(); },
    resize() {
      dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.6) * quality;
      W = canvas.width = Math.round(canvas.clientWidth * dpr); Hh = canvas.height = Math.round(canvas.clientHeight * dpr);
    },
    // screen position (CSS px) of a world point, using the last drawn camera
    at(p) {
      const v = [0, 1, 2].map(i => view[i] * p[0] + view[4 + i] * p[1] + view[8 + i] * p[2] + view[12 + i]), w = -v[2];
      return {x: (v[0] * lens.kx / w + lens.ox + 1) / 2 * W / dpr, y: (1 - (v[1] * lens.ky / w + lens.oy)) / 2 * Hh / dpr, w};
    },
    draw(s) {
      const asp = W / Hh, tan = .344 * (asp < 1 ? Math.min(1.7, .82 / asp + .1) : 1);
      const f = nrm([0, 1, 2].map(i => s.tgt[i] - s.pos[i])), r = nrm(X(f, s.up)), u = X(r, f);
      view.set([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -D(r, s.pos), -D(u, s.pos), D(f, s.pos), 1]);
      Object.assign(lens, {kx: 1 / (tan * asp), ky: 1 / tan, ox: s.off[0], oy: s.off[1]});
      const use = q => { gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('V'), false, view); gl.uniform3fv(q.u('C'), s.pos); gl.uniform3fv(q.u('L'), s.light); gl.uniform2f(q.u('K'), lens.kx, lens.ky); gl.uniform2f(q.u('O'), lens.ox, lens.oy); gl.uniform1f(q.u('I'), s.I); gl.uniform1f(q.u('T'), s.t); return q; };
      const f1 = (q, n, v) => gl.uniform1f(q.u(n), v);
      gl.viewport(0, 0, W, Hh); gl.depthMask(true); gl.clearColor(.03, .03, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      let q = use(bg); gl.uniform3fv(q.u('F'), F); f1(q, 'PEO', s.people); f1(q, 'ECO', s.eco); f1(q, 'GROW', s.grow); f1(q, 'DAWN', s.dawn);
      gl.bindVertexArray(v0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      if (s.people > .01) { gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); q = use(mesh); f1(q, 'A', s.people); gl.bindVertexArray(vB); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0); }
      gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);
      if (s.thread > .01 && s.m[0] > 0) { q = use(lin); f1(q, 'KEY', s.m[0]); f1(q, 'A', s.thread); gl.bindVertexArray(vL); gl.drawArrays(gl.LINES, 0, nThread); }
      if (s.frame > .01) { q = use(lin); f1(q, 'KEY', s.build); f1(q, 'A', s.frame); gl.bindVertexArray(vL); gl.drawArrays(gl.LINES, nThread, nTower); }
      if (s.eco > .01) { q = use(lin); f1(q, 'KEY', s.arc * 1.6); f1(q, 'A', .7 * s.dim); gl.bindVertexArray(vL); gl.drawArrays(gl.LINES, nThread + nTower, nArc); }
      q = use(pts); gl.uniform4fv(q.u('M'), s.m); f1(q, 'FOC', s.focus); f1(q, 'PX', Hh / tan * .5); f1(q, 'GROW', s.grow); f1(q, 'DIM', s.dim);
      gl.bindVertexArray(vP); gl.drawArrays(gl.POINTS, 0, N);
      if (s.horse && s.horse.a > .01) {
        const h = s.horse; q = use(steed); gl.uniform4f(q.u('H'), ...h.pos, h.size); f1(q, 'YAW', h.yaw); f1(q, 'GAIT', h.gait); f1(q, 'PH', h.phase); f1(q, 'PX', Hh / tan * .5); f1(q, 'A', h.a);
        gl.bindVertexArray(vH); f1(q, 'MIR', -1); f1(q, 'SOLID', 0); gl.drawArrays(gl.POINTS, 0, NH);
        f1(q, 'MIR', 1); f1(q, 'SOLID', 1); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS, 0, NH);
        gl.blendFunc(gl.ONE, gl.ONE); f1(q, 'SOLID', 0); gl.drawArrays(gl.POINTS, 0, NH);
      }
      gl.disable(gl.DEPTH_TEST);
      if (s.I > .01) { q = use(glow); f1(q, 'SZ', s.halo); gl.bindVertexArray(v0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
  };
};
