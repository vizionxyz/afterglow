/** Fireworks: the kinds of burst, what sets them off, rockets, and your own picture or GIF as the firework. */
const R = (k, label, min, max, step, def) => ({ k, label, min, max, step, def });
const O = (k, label, opts, def) => ({ k, label, opts, def });
export const KINDS = ['Classic', 'Golden rain', 'Crackle', 'Hearts', 'Stars', 'Rings', 'Palms', 'Round'];
const MOST = 14, SEG = 4, COPIES = 26, MIX = KINDS.length;
/** The first eight are read by the shader, in this order. */
export const FIRE = {
  name: 'Fireworks', hint: 'Bursts on the beat. Click to set off your own, or use a picture or GIF as the firework', params: [
    R('size', 'Burst size', 0.3, 2.5, 0.05, 1), R('g', 'Gravity', 0, 2, 0.05, 0.7), R('w', 'Spark width', 0.5, 5, 0.1, 1.8), R('n', 'Sparks in a burst', 20, 220, 5, 110), R('life', 'Glow time', 0.4, 3, 0.05, 1), R('tw', 'Twinkle', 0, 1, 0.05, 0.5), R('tail', 'Tail length', 0.3, 4, 0.1, 1), O('col', 'Spark colors', ['Match the visuals', 'Gold', 'Silver', 'Rainbow', 'Soft pastels'], 0),
    O('kind', 'Kind', [...KINDS, 'A mix of all'], 0), { ...O('when', 'Goes off on', ['The bass', 'The snare', 'The high sounds', 'Every 2nd beat', 'Every 4th beat', 'Only my clicks'], 0), keep: true }, R('many', 'Bursts at once', 1, 4, 1, 1), O('rocket', 'Rockets that fly up first', ['Off', 'On'], 0),
    { ...O('pic', 'My picture', ['Not used', 'Opens up big', 'Flies out in every direction', 'Both'], 0), keep: true }, { ...R('ps', 'Picture size', 0.3, 2.5, 0.05, 1), keep: true }, { ...O('only', 'Sparks around the picture', ['On', 'Off'], 0), keep: true }],
};
/** One press sets everything but the picture. */
export const SHOWS = {
  Classic: {}, 'Golden rain': { kind: 1, col: 1, size: 1.25, g: 0.55, n: 130, life: 1.5, tail: 1.6, tw: 0.35, w: 1.6, when: 3, rocket: 1 }, Crackle: { kind: 2, size: 0.9, n: 180, w: 1.3, tw: 1, life: 0.8, many: 2 }, Hearts: { kind: 3, size: 1.1, n: 150, g: 0.25, life: 1.2, tw: 0.2, w: 2.2 }, 'Star shapes': { kind: 4, size: 1.15, n: 160, g: 0.25, life: 1.2, tw: 0.2, w: 2 },
  Rings: { kind: 5, size: 1.2, n: 150, g: 0.4, tw: 0.3, w: 1.8 }, Palms: { kind: 6, size: 1.3, n: 170, g: 0.9, life: 1.2, tail: 1.4, rocket: 1, col: 1, when: 3 }, 'Quiet night': { kind: 7, size: 1.4, n: 90, g: 0.3, life: 2, w: 1.2, tw: 0.25, col: 2, when: 4, rocket: 1 }, 'Pastel sky': { kind: MIX, col: 4, size: 1.1, n: 130, g: 0.35, life: 1.3, w: 2.2, tw: 0.2 }, 'Grand finale': { kind: MIX, col: 3, size: 1.2, n: 130, many: 3, life: 1.2, w: 1.6 },
};
/** Where spark i of burst B is after t seconds. Pictures that fly out use the same paths, so they make hearts and rings too. */
const PATH = `
uniform vec4 uB[${MOST}];uniform vec4 uC[${MOST}];uniform float uN;
vec2 turn(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
vec2 fly(float i,vec4 z,vec4 c){float G=hash(i+z.w),H=hash(i+z.w+50.),K=c.x,an=G*6.2832;
if(K<.5)return vec2(cos(an),sin(an))*(.35+.65*sqrt(H));
if(K<2.5||K>6.5){float y=2.*H-1.;return vec2(cos(an),sin(an))*sqrt(1.-y*y)*(K<1.5?.8:1.)*(.92+.08*G);}
if(K<3.5){float a=i/uN*6.2832,s=sin(a);return vec2(16.*s*s*s,13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.)/17.*(mod(i,3.)<.5?.62:.96+.04*G);}
if(K<4.5){float f=i/uN*10.,k=floor(f),r0=mod(k,2.)<.5?1.:.42,r1=mod(k,2.)<.5?.42:1.;vec2 a=vec2(sin(k*.62832),cos(k*.62832))*r0,b=vec2(sin((k+1.)*.62832),cos((k+1.)*.62832))*r1;return turn(mix(a,b,fract(f)),(c.z-.5)*.7)*(mod(i,4.)<.5?.55:1.);}
if(K<5.5){float a=i/uN*6.2832*3.;bool in_=mod(i,3.)<.5;return turn(vec2(cos(a),sin(a)*(in_?1.:.38))*(in_?.45:1.),(c.z-.5)*2.4);}
float arm=floor(i/uN*9.),f=fract(i/uN*9.);return vec2(sin(arm*.69813+c.z),cos(arm*.69813+c.z))*(.45+.6*f)+vec2(G-.5,H-.5)*.1;}
vec2 at(vec2 v,vec4 z,vec4 c,float t){float drag=c.x>.5&&c.x<1.5?1.7:2.3,dr=(1.-exp(-t*drag))/drag;return z.xy+v*uP[0]*c.y*dr*2.1-vec2(0,uP[1]*t*t*.42*(c.x>.5&&c.x<1.5?.55:1.));}
`;
export const FIRE_V = (HEAD) => HEAD + `uniform float uW;out float e,br;out vec3 tint;` + PATH + `
vec3 hsv(float h,float s){return mix(vec3(1),clamp(abs(fract(h+vec3(0,.6667,.3333))*6.-3.)-1.,0.,1.),s);}
void main(){int v=gl_VertexID,s=gl_InstanceID%${SEG},q0=gl_InstanceID/${SEG},n=int(uN),B=q0/n;float side=(v&1)==0?-1.:1.,i=float(q0%n),S=float(s);bool end=v>1;vec4 z=uB[B],c=uC[B];float K=c.x,t=z.z,w=uW;vec2 a,b;
float gap=.028*uP[6]*(K>.5&&K<1.5?2.6:K>5.5&&K<6.5?2.:1.),h=hash(i+z.w+9.);
if(t<0.){/* the rocket on its way up */float f=clamp(1.+t/c.w,0.,1.),f0=max(0.,f-.05*(S+i*.12)),x=(c.z-.5)*.25;vec2 g0=vec2(z.x+x,-1.15);float u=1.-(1.-f)*(1.-f),u0=1.-(1.-f0)*(1.-f0);a=mix(g0,z.xy,u);b=mix(g0,z.xy,u0)+vec2(hash(i+S+floor(uTime*30.))-.5,0)*.012*(S+1.);br=i<14.?(.55-.13*S)*step(.001,f):0.;w*=.8;}
else{vec2 d=fly(i,z,c);float t0=max(0.,t-S*gap),t1=max(0.,t-(S+1.)*gap);a=at(d,z,c,t0);b=at(d,z,c,t1);float l=(.9+h*1.3)*uP[4]*(K>.5&&K<1.5?1.7:K>1.5&&K<2.5?.85:K>2.5&&K<5.5?.85:1.);if(K>2.5&&K<5.5)l=mix(l,1.45*uP[4],.7);
br=step(t,l)*pow(max(0.,1.-t/l),1.3)*1.7*pow(1.-S/${SEG}.,1.4)*mix(1.,.55+.6*sin(t*40.+i*2.4),uP[5]);
if(K>1.5&&K<2.5&&t>.38*uP[4]){float p=t-.38*uP[4],A=hash(i*3.+z.w)*6.28;vec2 j=vec2(cos(A),sin(A))*p*.32*uP[0]*c.y;a+=j;b+=j;br*=step(.45,hash(i+floor(t*26.)*7.+z.w))*3.4;}}
float hu=hash(z.w),m=hash(z.w+floor(i/37.));if(K>2.5&&K<5.5)m=mod(i,K<3.5||K>4.5?3.:4.)<.5?hash(z.w+3.):hash(z.w+8.);
tint=uP[7]<.5?ramp(.25+.75*m):uP[7]<1.5?mix(vec3(1.,.55,.16),vec3(1.,.86,.6),h):uP[7]<2.5?mix(vec3(.62,.74,1.),vec3(1.),h):uP[7]<3.5?hsv(hu+m*.16,.92)*1.15:mix(hsv(hu+m*.22,.5),vec3(1.),.12);
tint=mix(tint,vec3(1),.55*exp(-max(t,0.)*7.)*step(0.,t));
vec2 d=b-a;float L=length(d);d=L>1e-6?d/L:vec2(1,0);float px=w*2./uRes.y;vec2 q=(end?b+d*px*.5:a-d*px*.5)+vec2(-d.y,d.x)*side*px*2.;if(br<=0.)q=vec2(9);e=side;gl_Position=vec4(q.x*uRes.y/uRes.x,q.y,0,1);}`;
export const FIRE_F = (HEAD) => HEAD + `in float e,br;in vec3 tint;out vec4 o;void main(){o=vec4(tint*exp(-e*e*7.)*br*1.05,1);}`;
/** Your picture: one big one that springs open, or many small ones on the paths of the sparks. */
export const PIC_V = (HEAD) => HEAD + `uniform float uAsp,uSize,uBig;out vec2 uv;out float al;` + PATH + `
void main(){int v=gl_VertexID,n=uBig>.5?1:${COPIES},B=gl_InstanceID/n;float i=float(gl_InstanceID%n);vec4 z=uB[B],c=uC[B];float t=z.z;vec2 q=vec2((v&1)==0?-1.:1.,v>1?1.:-1.);uv=q*.5+.5;q*=uAsp>1.?vec2(1.,1./uAsp):vec2(uAsp,1.);al=0.;vec2 p=z.xy;float s=0.,r=0.;
if(t>=0.){float l=1.7*uP[4];if(uBig>.5){float o=min(1.,t/.42);s=.42*uSize*uP[0]*c.y*(1.-pow(1.-o,3.)*cos(o*7.5))*(1.+uBeat*.05);p.y-=uP[1]*t*t*.10;r=(c.z-.5)*.35*(1.+t*.25);al=1.-smoothstep(l*.55,l,t);}
else{float f=i/float(${COPIES})*uN;p=at(fly(floor(f),z,c),z,c,t);s=.085*uSize*(.75+.5*hash(i+z.w))*min(1.,t*9.);r=(hash(i+z.w+4.)-.5)*(1.+t*3.);al=1.-smoothstep(l*.45,l*(.75+.35*hash(i+2.)),t);}}
q=turn(q*s,r)+p;if(al<=0.)q=vec2(9);gl_Position=vec4(q.x*uRes.y/uRes.x,q.y,0,1);}`;
export const PIC_F = (HEAD) => HEAD + `uniform sampler2D tPic;in vec2 uv;in float al;out vec4 o;void main(){vec4 t=texture(tPic,uv);if(t.a*al<.004)discard;vec3 c=t.rgb/max(t.a,.004);c=-log(1.-min(c*.86,vec3(.9)))/1.45;o=vec4(c*t.a*al,t.a*al);}`;

/** Your picture as frames. GIFs and other moving pictures are unpacked once, small enough to stay light on memory. */
export async function frames(url, most = 80) {
  const b = await (await fetch(url)).blob(), type = b.type || 'image/png', fit = (w, h, m) => { const k = Math.min(1, m / Math.max(w, h)); return { resizeWidth: Math.max(1, Math.round(w * k)), resizeHeight: Math.max(1, Math.round(h * k)), resizeQuality: 'high', imageOrientation: 'flipY', premultiplyAlpha: 'premultiply' }; };
  if (/gif|webp|png/.test(type) && window.ImageDecoder && await ImageDecoder.isTypeSupported(type)) {
    const d = new ImageDecoder({ data: await b.arrayBuffer(), type }); await d.tracks.ready; const n = d.tracks.selectedTrack?.frameCount || 1; if (n > 1) { await d.completed; const all = d.tracks.selectedTrack.frameCount, step = Math.max(1, all / most), out = []; let at = 0, next = 0; for (let i = 0; i < all; i++) { const { image } = await d.decode({ frameIndex: i }), len = Math.max(0.02, (image.duration || 1e5) / 1e6); if (i >= next) { next += step; out.push({ at, img: await createImageBitmap(image, fit(image.displayWidth, image.displayHeight, 320)) }); } image.close(); at += len; } d.close(); return { list: out, len: at }; } d.close();
  }
  const a = await createImageBitmap(b), img = await createImageBitmap(b, fit(a.width, a.height, 640)); a.close(); return { list: [{ at: 0, img }], len: 1 };
}

export class Fire {
  constructor(viz) { this.v = viz; this.l = []; this.n = 0; this.avg = [0, 0]; this.hot = [0, 0]; this.last = 0; this.gap = 0.5; }
  get(k) { return this.v.s.params.sparks?.[k] ?? FIRE.params.find((p) => p.k === k).def; }
  /** A bass hit. Rockets that are nearly there open right on it. */
  beat() { const now = this.v.time, d = now - this.last; if (d > 0.25 && d < 1.2) this.gap += (d - this.gap) * 0.3; this.last = now; this.n++; for (const b of this.l) if (b.t < 0 && b.t > -0.3) b.t = 0; const w = this.get('when'); if (w === 0 || (w === 3 && this.n % 2 === 0) || (w === 4 && this.n % 4 === 0)) this.go(); }
  go() { const v = this.v, A = v.cv.width * (1 - v.inset / v.cv.width) / v.cv.height, m = this.get('many'); let x = (Math.random() * 1.5 - 0.75) * A; for (let i = 0; i < m; i++) { this.add(x, Math.random() * 0.9 - 0.2, this.get('rocket') === 1, m > 1 ? 0.7 + Math.random() * 0.4 : 1, i * 0.09); x += A * (1.1 / m + Math.random() * 0.3); if (x > 0.8 * A) x -= 1.6 * A; } }
  add(x, y, rocket, size = 1, late = 0) { const k = this.get('kind'), rise = Math.min(1, Math.max(0.35, this.gap * (this.gap < 0.45 ? 2 : 1))); this.l.push({ x, y, t: rocket ? -rise - late : 0, seed: Math.random() * 500, kind: k === MIX ? Math.floor(Math.random() * KINDS.length) : k, size, r: Math.random(), rise }); while (this.l.length > MOST) this.l.shift(); }
  step(dt) {
    const v = this.v, w = this.get('when'); [v.mid, v.treb].forEach((x, i) => { this.hot[i] -= dt; if (w === i + 1 && x > this.avg[i] * 1.22 + 0.025 && x > 0.12 && this.hot[i] <= 0) { this.hot[i] = 0.16; this.go(); } this.avg[i] += (x - this.avg[i]) * (1 - Math.exp(-dt * 4)); });
    const end = 4.2 * this.get('life'); for (const b of this.l) b.t += dt; this.l = this.l.filter((b) => b.t < end);
  }
  /** Picks up the picture when it changes, in the background. */
  want(name, url) { if (this.name === name) return; this.name = name; this.pic = null; if (name) frames(url).then((p) => { if (this.name === name) { this.pic = p; this.at = 0; this.shown = null; } }, () => { if (this.name === name) this.bad?.(); }); }
  draw(progs, mul) {
    const v = this.v, { gl } = v, l = this.l, mode = this.pic ? this.get('pic') : 0; if (!l.length) return; const B = new Float32Array(MOST * 4), C = new Float32Array(MOST * 4), n = Math.round(this.get('n')); l.forEach((b, i) => { B.set([b.x, b.y, b.t, b.seed], i * 4); C.set([b.kind, b.size, b.r, b.rise], i * 4); });
    const put = (u) => { gl.uniform4fv(u.uB, B); gl.uniform4fv(u.uC, C); gl.uniform1f(u.uN, n); }; gl.enable(gl.BLEND);
    if (!mode || !this.get('only') || l.some((b) => b.t < 0)) { const u = v.use('fire', progs.v, progs.f); put(u); gl.uniform1f(u.uW, this.get('w') * mul); gl.blendFunc(gl.ONE, gl.ONE); const some = mode && this.get('only') ? l.map((b, i) => (b.t < 0 ? -1 : i)) : null; if (some) for (const i of some) if (i >= 0) B[i * 4 + 2] = 99; if (some) gl.uniform4fv(u.uB, B); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.length * n * SEG); if (some) l.forEach((b, i) => { B[i * 4 + 2] = b.t; }); }
    if (mode) {
      const u = v.use('firepic', progs.pv, progs.pf), p = this.pic, now = (performance.now() / 1000) % p.len; let f = p.list[0]; for (const x of p.list) if (x.at <= now) f = x; put(u); gl.activeTexture(gl.TEXTURE10); if (!this.tex) { this.tex = gl.createTexture(); this.shown = null; } gl.bindTexture(gl.TEXTURE_2D, this.tex);
      if (this.shown !== f) { this.shown = f; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f.img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
      gl.uniform1i(u.tPic, 10); gl.uniform1f(u.uAsp, f.img.width / f.img.height); gl.uniform1f(u.uSize, this.get('ps')); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const big of mode === 3 ? [0, 1] : [mode === 1 ? 1 : 0]) { gl.uniform1f(u.uBig, big); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.length * (big ? 1 : COPIES)); }
    }
    gl.disable(gl.BLEND);
  }
}
