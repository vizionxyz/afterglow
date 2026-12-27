/** Visualizer: audio analysis, the scenes, layering, and a finishing pass (glow, trails, motion blur, bounce, mirrors, touch). */
import { SHAPES, COUNT, SIDE, build } from './shapes.js';
import { MORE, LIB, STARS } from './scenes.js';
import { SKIES } from './skies.js';
import { FIRE, Fire, FIRE_V, FIRE_F, PIC_V, PIC_F } from './fire.js';
import { pic, sheet, split, EMOJI_SETS } from './emoji.js';

const N = 256, HIST = 512, HRATE = 40, WAVE = 1024;

export const PALETTES = {
  skin: { name: 'Match skin' },
  cover: { name: 'From cover art' },
  mood: { name: 'From the song\'s mood' },
  ember: { name: 'Ember', c: ['#5a1a6b', '#e0455f', '#ff8a3d', '#ffe9a8'] },
  ocean: { name: 'Deep sea', c: ['#0b3a75', '#0f8fb8', '#35e0c2', '#e6fff4'] },
  acid: { name: 'Acid', c: ['#0f5a3a', '#4fd61e', '#d8ff2e', '#ffffe0'] },
  neon: { name: 'Neon', c: ['#2a27ff', '#b01cff', '#ff2f9e', '#7df9ff'] },
  rainbow: { name: 'Rainbow', c: ['#ff3b5c', '#ffc531', '#2ee6a0', '#4d7dff'] },
  gold: { name: 'Gold leaf', c: ['#4a2a10', '#b8752a', '#f2c14e', '#fff6d6'] },
  ice: { name: 'Ice', c: ['#24345c', '#5a86c9', '#a9d8ff', '#ffffff'] },
  mono: { name: 'White', c: ['#3a3a3a', '#8a8a8a', '#d0d0d0', '#ffffff'] },
  peach: { name: 'Peach', c: ['#7a3a6a', '#f08a8a', '#ffc9a0', '#fff5e6'] },
  matcha: { name: 'Matcha', c: ['#1f4a3a', '#6aa86a', '#c8e0a0', '#fffbe6'] },
  grape: { name: 'Grape soda', c: ['#2a1060', '#7a3ae0', '#c890ff', '#f8ecff'] },
  reef: { name: 'Coral reef', c: ['#0a4a6a', '#18b0a8', '#ff8a7a', '#fff0d0'] },
  custom: { name: 'My colors' },
};
const R = (k, label, min, max, step, def) => ({ k, label, min, max, step, def });
const O = (k, label, opts, def) => ({ k, label, opts, def });
export const SCENES = {
  mood: { name: 'Mood glow', hint: 'Colors, light and movement picked from how the song feels', params: [R('glow', 'Light', 0.2, 2, 0.05, 1), R('flow', 'Movement', 0.1, 2.5, 0.05, 1), R('size', 'Softness', 0.5, 2.5, 0.05, 1.2)] },
  video: { name: 'Video clips', hint: 'Anime edits and AMVs picked to suit the song and cut to its beat', params: [R('zoom', 'Zoom', 1, 2, 0.01, 1), R('tint', 'Skin colors', 0, 1, 0.01, 0), R('punch', 'Beat flash', 0, 1, 0.01, 0.25), R('kick', 'Bounce on the beat', 0, 1.5, 0.05, 0.7), R('surge', 'Speed up on the beat', 0, 1, 0.05, 0.4), O('look', 'Video look', ['As it is', 'Crisp', 'Dream', 'One color', 'Black and white', 'VHS'], 0), O('fill', 'Tall videos', ['With soft sides', 'Fill the screen'], 0), R('fx', 'Cut effects', 0, 1.5, 0.05, 1)] },
  milkdrop: { name: 'MilkDrop', hint: 'Hundreds of classic warping presets', params: [] },
  bars: { name: 'Spectrum', hint: 'Bars with falling peaks', params: [R('n', 'Bars', 12, 128, 1, 56), O('shape', 'Shape', ['Solid', 'LED blocks', 'Dots'], 0), O('by', 'Color by', ['Height', 'Pitch'], 0), O('refl', 'Reflection', ['Off', 'On'], 1), O('mir', 'Layout', ['Left to right', 'Mirrored'], 1)] },
  halo: { name: 'Halo', hint: 'Spectrum wrapped around a pulsing ring', params: [R('n', 'Rays', 24, 180, 2, 96), R('size', 'Ring size', 0.12, 0.36, 0.01, 0.23), R('spin', 'Spin', 0, 1, 0.01, 0.2)] },
  scope: { name: 'Oscilloscope', hint: 'The live wave, drawn like a beam', params: [R('w', 'Line width', 0.5, 5, 0.1, 1.8), R('amp', 'Height', 0.3, 2, 0.05, 1), O('st', 'Channels', ['Combined', 'Left / right'], 1)] },
  vector: { name: 'Stereo field', hint: 'Left against right, shows stereo width', params: [R('w', 'Line width', 0.5, 5, 0.1, 1.3), R('amp', 'Size', 0.4, 3, 0.05, 1.6)] },
  horizon: { name: 'Horizon', hint: 'Spectrum as a landscape rolling away', params: [R('h', 'Peak height', 0.2, 2, 0.05, 1), O('sun', 'Sun', ['Off', 'On'], 1), O('dir', 'Direction', ['Rolls away', 'Comes at you'], 0)] },
  tunnel: { name: 'Tunnel', hint: 'Fly through the last few seconds of sound', params: [R('sp', 'Depth', 0.3, 2, 0.05, 1), R('tw', 'Twist', 0, 2, 0.05, 0.6), R('sym', 'Symmetry', 1, 8, 1, 3)] },
  orb: { name: 'Orb', hint: 'Sixteen thousand points on a breathing sphere', params: [R('d', 'Spikes', 0.1, 2, 0.05, 0.9), R('dot', 'Dot size', 0.5, 4, 0.1, 1.6), R('spin', 'Spin', 0, 1, 0.01, 0.3)] },
  silk: { name: 'Silk', hint: 'Slow folds of color that swell with the bass', params: [R('zoom', 'Scale', 0.5, 3, 0.05, 1.2), R('sp', 'Flow', 0.1, 2, 0.05, 0.7)] },
  warp: { name: 'Warp', hint: 'Star streaks that lunge on the beat', params: [R('n', 'Stars', 200, 4000, 50, 1600), R('sp', 'Speed', 0.1, 2, 0.05, 0.7)] },
  galaxy: { name: 'Galaxy', hint: 'A spiral of stars that swells ring by ring', params: [R('arms', 'Arms', 1, 8, 1, 3), R('tw', 'Winding', 0.5, 5, 0.1, 2.4), R('spin', 'Spin', 0, 1.5, 0.01, 0.35), R('tilt', 'Tilt', 0.1, 1.5, 0.05, 0.85), R('dot', 'Star size', 0.5, 4, 0.1, 1.5)] },
  ribbons: { name: 'Ribbons', hint: 'Strands of light that sway together', params: [R('n', 'Strands', 4, 60, 1, 28), R('amp', 'Sway', 0.2, 2, 0.05, 1), R('w', 'Line width', 0.5, 5, 0.1, 1.6), R('sp', 'Flow', 0.1, 2, 0.05, 0.7)] },
  lava: { name: 'Lava lamp', hint: 'Glossy blobs that melt together and bounce', params: [R('n', 'Blobs', 3, 14, 1, 9), R('size', 'Size', 0.5, 2, 0.05, 1.15), R('sp', 'Flow', 0.1, 2, 0.05, 0.8), R('sh', 'Shine', 0, 2, 0.05, 1)] },
  nebula: { name: 'Nebula', hint: 'Drifting clouds lit from inside', params: [R('zoom', 'Scale', 0.5, 3, 0.05, 1.1), R('sp', 'Drift', 0.1, 2, 0.05, 0.6), R('st', 'Stars', 0, 1, 0.05, 0.6)] },
  city: { name: 'City', hint: 'Blocks that bounce outward from the center', params: [R('h', 'Height', 0.2, 2.5, 0.05, 1.1), R('spin', 'Orbit', 0, 1, 0.01, 0.2), R('tilt', 'Camera height', 0.3, 1.2, 0.05, 0.65), R('gap', 'Spacing', 0, 0.6, 0.02, 0.16)] },
  sea: { name: 'Starlit sea', hint: 'A field of dots rolling like water', params: [R('h', 'Swell', 0.2, 2, 0.05, 1), R('dot', 'Dot size', 0.5, 4, 0.1, 1.6), R('sp', 'Flow', 0.1, 2, 0.05, 0.8)] },
  knot: { name: 'Knot', hint: 'A loop of light that swells along its length', params: [O('kind', 'Shape', ['Trefoil', 'Five loops', 'Seven loops', 'Ring'], 0), R('d', 'Swell', 0.1, 2, 0.05, 1), R('spin', 'Spin', 0, 1.5, 0.01, 0.4), R('dot', 'Dot size', 0.5, 4, 0.1, 1.5)] },
  blossom: { name: 'Blossom', hint: 'Petals that open with the bass', params: [R('n', 'Petals', 3, 14, 1, 6), R('lay', 'Layers', 2, 9, 1, 6), R('open', 'Open', 0.4, 1.6, 0.05, 1), R('spin', 'Spin', 0, 1, 0.01, 0.25)] },
  prism: { name: 'Kaleidoscope', hint: 'Folded silk, turning slowly', params: [R('n', 'Folds', 3, 16, 1, 6), R('zoom', 'Scale', 0.5, 3, 0.05, 1.3), R('sp', 'Flow', 0.1, 2, 0.05, 0.7)] },
  bokeh: { name: 'Bokeh', hint: 'Soft lights floating up, bouncing on the beat', params: [R('n', 'Lights', 10, 200, 5, 80), R('size', 'Size', 0.3, 2.5, 0.05, 1), R('sp', 'Rise', 0, 2, 0.05, 0.6)] },
  sparks: FIRE,
  ridges: { name: 'Ridgelines', hint: 'Stacked lines, each a moment of the song', params: [R('n', 'Lines', 12, 48, 1, 32), R('h', 'Height', 0.2, 2.5, 0.05, 1.1), O('fill', 'Color', ['Line only', 'Glowing fill'], 1)] },
  spectrogram: { name: 'Spectrogram', hint: 'Every pitch over time', params: [R('sec', 'Seconds shown', 2, 12, 0.5, 7)] },
};
for (const [k, [name, hint, params]] of Object.entries(MORE)) SCENES['m-' + k] = { name, hint, params, ...(/^e(rain|ring|stack)$/.test(k) && { group: 'Emoji' }) };
/* The shapes share one shader, so they share controls too. */
const shapeParams = (last) => [R('d', 'Spikes', 0, 2, 0.05, 0.7), R('dot', 'Dot size', 0.5, 4, 0.1, 1.6), R('spin', 'Spin', 0, 1.5, 0.01, 0.4), R('size', 'Size', 0.4, 1.8, 0.01, 1), R('echo', 'Echoes', 0, 4, 1, 0), last];
const WAVY = R('wave', 'Wobble', 0, 2, 0.05, 0.6);
SCENES['s-shift'] = { group: 'Shapes', name: 'Shape shifter', hint: 'Melts from one shape to the next on the beat. Click the picture to change it yourself', params: shapeParams(O('every', 'Change every', ['4 beats', '8 beats', '16 beats', '32 beats', 'Only when clicked'], 1)) };
for (const [k, q] of Object.entries(SHAPES)) SCENES['s-' + k] = { group: 'Shapes', name: q.name, hint: 'Sixteen thousand points that breathe and spike with the sound', params: shapeParams(WAVY) };
SCENES['s-text'] = { group: 'Shapes', name: 'My words', hint: 'Your name, a tag, a track title, whatever you type', params: shapeParams(WAVY) };
SCENES['s-emoji'] = { group: 'Emoji', name: 'Emoji in 3D', hint: 'The first of your emoji, made of sixteen thousand points. Grab it and spin it', params: shapeParams(WAVY) };
SCENES['s-logo'] = { group: 'Shapes', name: 'My logo', hint: 'Any picture turned into points. A PNG with a clear background works best', params: [...shapeParams(WAVY).slice(0, 5), O('own', 'Colors', ['From the picture', 'Match the visuals'], 0)] };
export const DEFAULTS = { scene: 'horizon', palette: 'skin', glow: 0.7, trails: 0.45, ambient: 0.6, sens: 1, smooth: 0.6, beat: 0.6, quality: 1, fpsCap: 60, eco: true, auto: true, text: 'Afterglow', emoji: EMOJI_SETS.Party, logo: '', firePic: '', extra: [], arrange: 'stack', blur: 0.15, bounce: 0.6, sway: 0, zoom: 1, mirror: 0, speed: 1, hue: 0, drift: 0, sat: 1, bright: 1, mine: ['#3a1c71', '#d76d77', '#ffaf7b', '#fff4e0'], looks: [], showFps: false, cycle: 0, mdTime: 25, mdBlend: 3, mdShuffle: true, mdPreset: '', params: {} };

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D tSpec,tWave,tHist; uniform vec2 uRes; uniform float uTime,uPhase,uBnc,uBass,uMid,uTreb,uLevel,uBeat,uHead,uFrac,uDay; uniform vec3 uPal[4]; uniform float uP[8]; uniform vec4 uFeel; uniform mat3 uSpin; uniform float uTurn;
#define PI 3.14159265
vec3 ramp(float t){t=clamp(t,0.,1.)*3.;return t<1.?mix(uPal[0],uPal[1],t):t<2.?mix(uPal[1],uPal[2],t-1.):mix(uPal[2],uPal[3],t-2.);}
float spec(float x){return texture(tSpec,vec2(x,.125)).r;}
float peak(float x){return texture(tSpec,vec2(x,.375)).r;}
float even(float x){return texture(tSpec,vec2(x,.625)).r;}
float high(float x){return texture(tSpec,vec2(x,.875)).r;}
float hist(float x,float ago){return texture(tHist,vec2(x,(uHead-ago+.5)/${HIST}.)).r;}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
`;
const QUAD = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FRAG = (body) => HEAD + `out vec4 o;\nvoid main(){vec2 uv=gl_FragCoord.xy/uRes;vec2 p=mat2(cos(uTurn),sin(uTurn),-sin(uTurn),cos(uTurn))*((gl_FragCoord.xy*2.-uRes)/uRes.y);vec3 c=vec3(0);\n${body}\no=vec4(c,1);}`;

/** Skies of small, sharp things: they fill the whole stage, leave no trails and bring their own glow. */
const CRISP = new Set(['m-stars', ...Object.keys(SKIES).map((k) => 'm-' + k)]);
const BARS = FRAG(`
float n=floor(uP[0]),fl=uP[3]>.5?.24:.1,x=(uv.x-.035)/.93;float side=step(0.,x)*step(x,1.);x=clamp(x,0.,.9999);
if(uP[4]>.5)x=abs(x*2.-1.);x=min(x,.9999);
float i=floor(x*n),f=fract(x*n)-.5,v=0.,k=0.;
for(int j=0;j<5;j++){float s=clamp((i-.5+float(j)*.5)/n,0.,1.)*.93+.012,w=j==0||j==4?.14:.24;v+=even(s)*w;k+=high(s)*w;}
float u=(i+.5)/n,end=smoothstep(1.03,.82,u);v=min(1.,v*(.45+.55*end)*.98);k=min(1.03,k*(.45+.55*end)*.98);
float H=.9-fl,Y=(uv.y-fl)*uRes.y,r=1.;
if(Y<-1.){Y=-Y-1.;r=uP[3]>.5?.3*exp(-Y/uRes.y*11.):0.;}
float bw=uRes.x*.93/n*(uP[4]>.5?.5:1.),hw=max(1.,bw*.34),X=f*bw,h=max(v*H*uRes.y,hw*2.),y=Y/(H*uRes.y),key=uP[2]>.5?u:y*.92;
if(uP[1]>1.5){float cy=Y/bw;vec2 q=vec2(f,fract(cy)-.5);float on=step((floor(cy)+.5)*bw,h);c=ramp(uP[2]>.5?u:min(1.,y))*smoothstep(.34,.34-1.5/bw,length(q))*(on*1.15+.045);}
else if(uP[1]>.5){float sg=max(5.,bw*.42),g=mod(Y,sg);float ed=smoothstep(.6,-.6,abs(X)-hw)*smoothstep(0.,1.,g-sg*.26);c=ramp(key)*ed*(step((floor(Y/sg)+.5)*sg,h)+.05*step(y,1.));}
else{float d=length(vec2(X,Y-clamp(Y,hw,h-hw)))-hw;c=ramp(key)*smoothstep(.7,-.7,d)*(.62+.45*clamp(Y/h,0.,1.));}
if(uP[1]<1.5){float t=clamp(bw*.09,1.,2.5),py=max(k*H*uRes.y+bw*.35,h+bw*.35);float d=length(vec2(X-clamp(X,t-hw,hw-t),Y-py))-t;c+=ramp(uP[2]>.5?u:1.)*smoothstep(.7,-.7,d)*.8*smoothstep(.02,.08,k);}
c*=r*side*(1.+uBeat*.22);`);
const HALO = FRAG(`
float ra=length(p),a=atan(p.x,p.y)+uTime*uP[2]*.6;a=mod(a+PI,2.*PI)-PI;
float r0=uP[1]*2.*(1.+uBass*.13+uBeat*.06),n=floor(uP[0]*.5),t=abs(a)/PI;
float i=floor(t*n),f=fract(t*n),v=max(spec((i+.3)/n*.92),spec((i+.7)/n*.92)),k=peak((i+.5)/n*.92);
float len=v*(.95-r0*.6),arc=ra*PI/n,px=2./uRes.y;
float w=smoothstep(.5,.5-px/arc,abs(f-.5)+.16);
float d=ra-r0-.03;
c+=ramp(.12+d/max(.7,.01)*1.1)*w*smoothstep(0.,px,d)*smoothstep(len+px,len,d)*1.15;
c+=ramp(.95)*w*smoothstep(.006+px,.006,abs(d-k*(.95-r0*.6)-.015));
c+=ramp(.65)*smoothstep(.005+px,.004,abs(ra-r0))*(1.+uBeat);
float in_=max(0.,1.-ra/r0);c+=ramp(.25+.3*uBass)*in_*in_*(.15+uBass*.9);
c+=ramp(.2)*exp(-ra*2.2)*uBass*.22;`);
const SILK = FRAG(`
vec2 q=p*uP[0]*(1.-uBeat*.05);float T=uPhase*uP[1]*.35;
for(int i=1;i<7;i++){float k=float(i);q+=vec2(sin(k*1.31*q.y+T*(1.+k*.13)+k*1.7),cos(k*1.17*q.x-T*(.8+k*.09)+k*2.3))*(.62+uBass*.22)/k;}
float a=.5+.5*sin(q.x*1.6+q.y*.7),b=.5+.5*sin(q.y*2.1-T);
float fold=pow(1.-abs(sin(q.x*1.9+q.y*1.3)),5.);
c=ramp(a*.85)*(.10+.55*b*b)*(.45+uLevel*1.1);
c+=ramp(.55+.45*b)*fold*(.35+uMid*1.6);
c+=ramp(1.)*pow(fold,6.)*uTreb*1.2;
vec2 e=p/vec2(max(1.,uRes.x/uRes.y),1.);c*=1.-.14*dot(e,e);`);
const TUNNEL = FRAG(`
p+=vec2(sin(uTime*.31),cos(uTime*.23))*.14;
float ra=length(p)+1e-4,d=.42/ra,a=atan(p.y,p.x)+uTime*.07+uP[1]*d*.25*sin(uTime*.17);
float s=abs(fract(a/(2.*PI)*uP[2])*2.-1.),ago=d*26.*uP[0];
float fog=exp(-d*.12)*smoothstep(0.,.35,ra);
float v=hist(s*.9,min(ago,500.));
c=ramp(.2+v*.9+.08*sin(d))*(v*v*3.4+v*.5)*fog;
float g=fract(d*2.2*uP[0]-uPhase*.55),w=fwidth(d*2.2*uP[0]);
c+=ramp(.5)*smoothstep(.05+w,.0,min(g,1.-g))*fog*(.16+uBass*.7)/(1.+w*6.);
float sp=fract(a/(2.*PI)*uP[2]*4.),sw=fwidth(p.x)/ra*uP[2]*4./6.28;
c+=ramp(.3)*smoothstep(.02+sw*1.5,.0,min(sp,1.-sp))*fog*.16;
c+=ramp(.9)*exp(-ra*9.)*(uBass*.9+uBeat*.5);`);
const SPECTRO = FRAG(`
float ago=(1.-uv.x)*uP[0]*${HRATE}.-uFrac;
float v=hist(uv.y,max(ago,0.));
c=ramp(pow(v,.8))*smoothstep(.03,.75,v)*1.35;
c+=ramp(1.)*smoothstep(3./uRes.x,0.,1.-uv.x)*spec(uv.y);`);
const LAVA = FRAG(`
float f=0.,A=uRes.x/uRes.y,T=uPhase*uP[2]*.5;vec2 g=vec2(0);vec3 q3=vec3(0);
for(int i=0;i<14;i++){float k=float(i);if(k>=uP[0])break;float s=hash(k+1.);
vec2 b=vec2(sin(T*(.3+s*.5)+k*2.4)*A*.72,sin(T*(.27+hash(k+9.)*.6)+k*1.7)*.66+uBnc*(.12+.2*s));
float r=uP[1]*(.15+.15*hash(k+4.))*(1.+spec(k/uP[0]*.75)*.8);vec2 d=p-b;float dd=dot(d,d)+1e-4,q=r*r/dd;f+=q;g-=2.*d*q/dd;q3+=ramp(.18+.8*s)*q;}
vec3 b=q3/f;float px=length(g)*1.6/uRes.y,m=smoothstep(1.-px,1.+px,f),i1=min(1.,1./f);vec3 N=normalize(vec3(-normalize(g+1e-6)*pow(i1,1.4),sqrt(max(0.,1.-i1*i1))+.02)),L=normalize(vec3(-.45,.7,.6));
float df=.32+.68*max(dot(N,L),0.),rim=pow(1.-N.z,2.5),sp=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),60.);
c=(b*df+ramp(1.)*sp*.9*uP[3]+ramp(.85)*rim*.4)*m*(1.+uBeat*.2)+b*exp(-(1.-min(f,1.))*5.)*.28*(1.-m);`);
const NOISE = `float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=dot(i,vec2(1.,57.));return mix(mix(hash(a),hash(a+1.),f.x),mix(hash(a+57.),hash(a+58.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
`;
const NFRAG = (b) => FRAG(b).replace('out vec4 o;', NOISE + 'out vec4 o;');
const MORE_F = {};
const NEBULA = NFRAG(`
float T=uPhase*uP[1]*.12;vec2 q=p*uP[0]*(1.-uBnc*.05)+vec2(T,T*.4);float a=fbm(q*1.2),b=fbm(q*1.2+vec2(a*2.6-T,a*1.9+4.));float d=fbm(q*2.3+b*2.2+9.);
float cl=smoothstep(.36,.78,b);c=ramp(b*1.05-.08)*cl*(.42+uBass*1.1);c+=ramp(.5+d*.5)*pow(max(d-.42,0.)*2.2,2.)*(.4+uMid*2.);c+=ramp(.95)*pow(max(a*b-.24,0.)*3.,2.)*(.25+uBeat*.9);
for(int l=0;l<2;l++){float z=l==0?13.:27.;vec2 s=p*z+vec2(T*z*.35,0.),i=floor(s),f=fract(s)-.5;float h=hash(dot(i,vec2(1.,113.))+float(l)*7.);vec2 o2=vec2(hash(h*91.),hash(h*37.))-.5;float tw=.6+.4*sin(uTime*(1.+h*4.)+h*40.);c+=step(1.-.22*uP[2],h)*smoothstep(.09,0.,length(f-o2*.7))*tw*(1.2+uTreb*2.);}`);
const BLOSSOM = FRAG(`
float ra=length(p),n=floor(uP[0]),L=floor(uP[1]);
for(int i=0;i<9;i++){float k=float(i);if(k>=L)break;float z=1.-k/L,e=spec(.05+k/L*.8);float a=atan(p.y,p.x)+uTime*uP[3]*(mod(k,2.)<.5?.5:-.4)+k*PI/n;
float w=abs(cos(a*n*.5));float R=(.16+z*.62)*uP[2]*(1.+uBnc*.14+e*.55)*(.45+.55*pow(w,.7));float d=R-ra,px=2./uRes.y;float m=smoothstep(-px,px,d);
vec3 u=ramp(.12+.8*(1.-z)+e*.2);float sh=.35+.65*smoothstep(0.,R,ra);vec3 q=u*sh*(.55+e*.9)+u*exp(-d*38.)*.9+u*pow(w,14.)*.18;c=mix(c*(1.-.35*exp(-max(-d,0.)*16.)),q,m*.93);}
c+=ramp(1.)*exp(-ra*13.)*(.5+uBass*1.4);`);
const PRISM = FRAG(`
float ra=length(p),n=floor(uP[0]),a=atan(p.y,p.x)+uTime*.05,s=PI/n;a=abs(mod(a,2.*s)-s);vec2 q=vec2(cos(a),sin(a))*ra*uP[1]*(1.-uBnc*.08);float T=uPhase*uP[2]*.32;q+=vec2(T*.4,.3);
for(int i=1;i<6;i++){float k=float(i);q+=vec2(sin(k*1.4*q.y+T*(1.+k*.2)),cos(k*1.2*q.x-T))*(.55+uBass*.25)/k;}
float x=.5+.5*sin(q.x*2.1+q.y),y=.5+.5*sin(q.y*2.6-T),f=pow(1.-abs(sin(q.x*2.3+q.y*1.6)),6.);
c=ramp(x)*(.16+.7*y*y)*(.5+uLevel*1.2)+ramp(.4+.6*y)*f*(.45+uMid*1.8)+ramp(1.)*pow(f,5.)*(.2+uTreb*1.4);c*=smoothstep(2.4,.2,ra);`);
const RIDGES = FRAG(`
float n=floor(uP[0]);p.y+=.04;float A=min(uRes.x/uRes.y,1.55),x=p.x/A;if(abs(x)<.98){float e=smoothstep(.95,.25,abs(x));
for(int i=0;i<48;i++){float k=float(i);if(k>=n)break;float u=k/n;float b=-.86+u*1.45;float w=abs(x+.12*sin(k*1.7))*1.05;float v=hist(clamp(w*.9+.015,0.,1.),k*3.+uFrac*0.)*e;v=pow(v,1.25);float y=b+v*.62*uP[1]+.006*sin(x*40.+k)*e;float d=p.y-y,px=2./uRes.y;
float ln=smoothstep(px*1.9,px*.5,abs(d)/(1.+abs(dFdx(y))*0.));float fo=1.-u*.65;if(d<px){c+=ramp(.35+v*.9)*ln*fo*1.35;if(uP[2]>.5)c+=ramp(.08+v*.8)*exp(d*9.)*v*fo*.9;if(d<0.)break;}else c+=ramp(.4+v)*exp(-d*60.)*v*.35*fo;}c*=smoothstep(.98,.72,abs(x));}`);
const MOOD = FRAG(`
float dr=uFeel.x,T=uPhase*uP[1]*(.16+.34*dr);vec2 q=p*1.05;for(int i=1;i<5;i++){float k=float(i);q+=vec2(sin(q.y*1.1*k+T+k),cos(q.x*.95*k-T*.8))*(.40+dr*.22)/k;}
float f=.5+.5*sin(q.x*1.3+T*.5),g=.5+.5*cos(q.y*1.6-T*.4);c=ramp(f*.55+.03)*(.07+.36*g*g)*(.5+uLevel*1.6);
for(int i=0;i<7;i++){float k=float(i),h=hash(k+3.),e=spec(k/7.*.8+.04);vec2 b=vec2(sin(T*(.4+h)+k*2.1)*uRes.x/uRes.y*.72,sin(T*(.35+h*.6)+k*1.3)*.6+(uFeel.z-.5)*.35+uBnc*(.05+.12*h));float s=uP[2]*(.15+.2*h)*(1.+e*.7),d=length(p-b);c+=ramp(.22+.78*fract(h*3.7))*(exp(-d*d/(s*s))*.42+s*.07/(d+.07))*(.22+e*1.5)*uP[0];}
c+=ramp(.8)*exp(-abs(length(p)-(1.-uBeat)*1.7)*(4.+9.*dr))*uBeat*(.1+.35*dr)*uP[0];c*=.72+.45*uFeel.y;`);
/* Video clips. uCrop is the lit part of the picture, uCut how long ago the last cut was, its direction and its strength, uFlash a flash's kind and age. */
const VIDEO_LIB = `uniform sampler2D tMilk,tSoft;uniform vec4 uCrop,uCut;uniform vec2 uFlash;uniform float uPxl;
vec2 wrap(vec2 w){return 1.-abs(1.-mod(w,2.));}
vec3 vid(vec2 w){return texture(tMilk,mix(uCrop.xy,uCrop.zw,clamp(wrap(w),.002,.998))).rgb;}`;
const VIDEO = FRAG(`float A=uRes.x/uRes.y,a=uFeel.w/A,K=uFeel.x*uP[3],age=uCut.x,k=uCut.w*exp(-age*7.5);vec2 w=uv-.5;
bool tall=uFeel.w<A*.55&&uP[6]<.5;w*=(a>1.)==!tall?vec2(1./a,1.):vec2(1.,a);
w/=uP[0]*(1.+.025*uP[3]+K*.1+uFeel.z*uP[3]*.05+k*.22);w+=vec2(uFeel.y*.012,-.014)*K;
if(k>.004){float s=sin(age*58.)*k;w+=uCut.yz*s*.085;float r=s*.05*uCut.y;w.x*=A;w=mat2(cos(r),sin(r),-sin(r),cos(r))*w;w.x/=A;}
vec2 q=w+.5;float in1=1.;if(tall){vec2 e=smoothstep(vec2(.5),vec2(.497),abs(w));in1=e.x;}
vec3 v;float bl=uCut.w*exp(-age*11.);
if(uFlash.x>2.5&&uFlash.y<.12){float row=floor(uv.y*26.),n=hash(row+floor(uTime*24.));q.x+=(n-.5)*.16*step(.55,n)*(1.-uFlash.y/.12);}
if(bl>.02){v=vec3(0);vec2 dir=uCut.yz*bl*.26;float j=hash21(gl_FragCoord.xy+fract(uTime)*61.)-.5;for(int i=0;i<12;i++)v+=vid(q+dir*((float(i)+.5+j)/12.-.5));v/=12.;}
else{vec2 z=w*(K*.016+k*.03);if(uP[5]>4.5)z+=vec2(.0035,0);v=vec3(vid(q+z).r,vid(q).g,vid(q-z).b);}
float l=dot(v,vec3(.3,.59,.11));int L=int(uP[5]+.5);
if(L==1){vec2 t=vec2(uPxl);vec3 b=(vid(q+vec2(t.x,0))+vid(q-vec2(t.x,0))+vid(q+vec2(0,t.y))+vid(q-vec2(0,t.y)))*.25;if(bl<=.02)v+=clamp((v-b)*.9,-.12,.12);v=clamp(v,0.,1.);v=mix(v,v*v*(3.-2.*v),.62);l=dot(v,vec3(.3,.59,.11));v=mix(vec3(l),v,1.28)*vec3(.985,1.,1.035);}
else if(L==2){vec3 b=vec3(0);for(int i=0;i<8;i++){float an=float(i)*.785+.4;b+=vid(q+vec2(cos(an)/A,sin(an))*(.012+.012*float(i&1)));}b/=8.;v=1.-(1.-v)*(1.-b*b*.62);v=mix(v,vec3(1.,.93,.97)*sqrt(max(v,0.)),.22);}
else if(L==3){float mx=max(v.r,max(v.g,v.b)),mn=min(v.r,min(v.g,v.b)),sa=(mx-mn)/(mx+.02),wa=smoothstep(.02,.22,v.r-max(v.g,v.b)*.92);v=mix(vec3(smoothstep(.02,.92,l)),v*1.12,smoothstep(.34,.62,sa)*wa);}
else if(L==4){v=vec3(smoothstep(.03,.9,l));}
else if(L==5){float sc=.93+.07*sin(uv.y*uRes.y*1.6),n=hash21(floor(gl_FragCoord.xy/2.)+fract(uTime)*97.);v=mix(vec3(l),v,.82)*vec3(1.05,.99,.93)*sc+(n-.5)*.07;v=v*.93+.035;float tr=smoothstep(.985,1.,sin(uv.y*3.+uTime*.7));v+=tr*.09*n;}
v=mix(v,ramp(l)*1.1,uP[1]);
if(uFlash.y<.5){float fa=uFlash.y;if(uFlash.x<1.5)v=mix(v,vec3(1),.72*exp(-fa*13.));else if(uFlash.x<2.5&&fa<.085){vec2 t=vec2(uPxl)*1.6;vec3 gx=vid(q+vec2(t.x,0))-vid(q-vec2(t.x,0)),gy=vid(q+vec2(0,t.y))-vid(q-vec2(0,t.y));float e=smoothstep(.07,.34,length(gx)+length(gy));v=mix(vec3(.93),vec3(.03),e);}else if(uFlash.x<2.5)v=mix(v,vec3(1),.3*exp(-(fa-.085)*14.));}
if(tall){vec2 s=uv-.5;s*=a>1.?vec2(1./a,1.):vec2(1.,a);vec3 b=texture(tSoft,wrap(s*.8+.5)).rgb;float edge=abs(w.x)-.5;b*=.5*(.62+.38*smoothstep(0.,.12,edge));if(uP[5]>3.5&&uP[5]<4.5)b=vec3(dot(b,vec3(.3,.59,.11)));v=mix(b,v,in1);}
v*=1.+max(uBeat*.6,uFeel.x)*uP[2]*.7;c=-log(1.-min(v,vec3(.985)))/1.45;`).replace('out vec4 o;', () => VIDEO_LIB + 'float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}out vec4 o;');
const MILK = FRAG(`c=-log(1.-min(texture(tMilk,uv).rgb,vec3(.985)))/1.45;`).replace('uniform vec2 uRes;', 'uniform sampler2D tMilk;uniform vec2 uRes;');
const SKY = FRAG(`
if(uP[1]>.5){vec2 s=p-vec2(0,.42);float R=.47+uBass*.05,d=length(s);
float cut=smoothstep(.0,.012,abs(fract((s.y-uTime*.02)*11.)-.5)-(.02+.42*clamp(.35-s.y*1.1,0.,1.)*step(s.y,.25)));
if(s.y>.22)cut=1.;
c+=ramp(.45+s.y*.9)*smoothstep(R+.004,R-.004,d)*cut*(.75+uBeat*.3);c+=ramp(.35)*exp(-max(d-R,0.)*3.2)*(.12+uBass*.25);}
vec2 g=floor(gl_FragCoord.xy/3.);float h=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);c+=vec3(step(.9988,h))*(.3+.5*uTreb)*step(0.,p.y);`);
const MESH_V = HEAD + `out vec2 g;out float h,z;
const int C=128,Rw=140;
void main(){int cell=gl_VertexID/6,k=gl_VertexID%6;int cx=cell%C,cy=Rw-1-cell/C;
ivec2 q=k==0?ivec2(0,0):k==1||k==3?ivec2(1,0):k==2||k==5?ivec2(0,1):ivec2(1,1);if(k==4)q=ivec2(1,1);
float u=float(cx+q.x)/float(C)*2.-1.;float j=float(cy+q.y);
float ago=uP[2]>.5?float(Rw)-j:j;float e=abs(u);
h=hist(e*.85+.01,ago)*(.35+.65*smoothstep(0.,.2,e));if(uP[2]<.5&&j<1.)h=mix(spec(e*.85+.01)*(.35+.65*smoothstep(0.,.2,e)),h,j);
h=pow(h,1.35);
z=1.1+(uP[2]>.5?j-uFrac:j+uFrac)*.075;float x=u*5.2,y=h*1.35*uP[0]-.95;
g=vec2(u*32.,uHead-ago);float a=uRes.x/uRes.y;
gl_Position=vec4(x*1.35/a,y*1.35+.06*z,(z/12.5*2.-1.)*z,z);}`;
const MESH_F = HEAD + `in vec2 g;in float h,z;out vec4 o;
void main(){vec2 f=vec2(g.x,g.y/4.),w=fwidth(f),d=abs(fract(f-.5)-.5);vec2 l=1.-smoothstep(w*.6,w*1.7,d);
l*=clamp(.55/max(w,vec2(1e-4)),0.,1.);float m=max(l.x,l.y),fog=exp(-(z-1.1)*.2);
vec3 c=ramp(.12+h*1.15)*(m*(.55+h*1.5)+h*h*.35)*fog*(1.+uBeat*.3);o=vec4(c+uPal[0]*.012,1);}`;
const LINE_V = HEAD + `uniform int uMode;uniform float uW;out float e,k;out float br;
vec2 rot(vec2 v,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*v;}
vec2 pt(int i,int ch){float t=float(i)/${WAVE - 1}.;vec2 s=texelFetch(tWave,ivec2(clamp(i,0,${WAVE - 1}),0),0).rg;float A=uRes.x/uRes.y;
if(uMode==0){float v=ch==0?s.r:s.g,off=ch==0?.42:-.42;if(uP[2]<.5){v=(s.r+s.g)*.5;off=0.;}else v*=.62;return vec2((t*2.-1.)*A*1.02,off+v*.95*uP[1]);}
if(uMode==1){return vec2(s.g-s.r,s.r+s.g)*.72*uP[1];}
float m=(s.r+s.g)*.5*sin(t*PI);float r=uP[1]*2.*(.72+uBass*.1)+m*.3;return rot(vec2(0,r),t*2.*PI);}
void main(){int v=gl_VertexID;float side=(v&1)==0?-1.:1.;bool end=v>1;vec2 a,b;float w=uW;br=1.;
if(uMode==3){float id=float(gl_InstanceID),A=uRes.x/uRes.y;vec2 s=vec2(hash(id)*2.-1.,hash(id+.37)*2.-1.)*vec2(A,1.)*1.6;float zz=1.-fract(hash(id+.71)+uPhase*.11*uP[1]);
float st=.012+uBass*.09+uBeat*.10;float z1=zz*3.+.05,z2=z1+st*3.;a=s/z1*.55;b=s/z2*.55;br=smoothstep(1.,.75,zz)*(.35+1.1*(1.-zz));k=hash(id+.13);w*=.5+1.4*(1.-zz);}
else if(uMode==4){int S=gl_InstanceID/120;float i=float(gl_InstanceID%120),n=floor(uP[0]),u=float(S)/n,A=uRes.x/uRes.y,T=uPhase*uP[3]*.45;vec2 q[2];for(int j=0;j<2;j++){float t=(i+float(j))/120.,x=t*2.-1.;float env=.35+.65*sin(t*PI);
float y=sin(x*2.1+T+u*1.6)*.34+sin(x*3.7-T*1.3+u*3.1)*.16+sin(x*1.1+T*.6)*(u-.5)*1.1;y+=(hist(u*.85,abs(x)*46.)-.12)*.62*sin(t*22.+u*9.+T*4.)*env;q[j]=vec2(x*A*1.04,y*uP[1]*env*(1.+uBnc*.25));}a=q[0];b=q[1];k=.12+u*.85;br=.28+hist(u*.85,abs(i/60.-1.)*46.)*1.5;}
else{int ch=gl_InstanceID/${WAVE - 1},i=gl_InstanceID%${WAVE - 1};a=pt(i,ch);b=pt(i+1,ch);float L=length(b-a);k=uMode==0?.3+.65*min(1.,abs(a.y-(uP[2]<.5?0.:ch==0?.42:-.42))*2.)
:uMode==1?.25+length(a)*.8:.75;br=uMode==1?clamp(.035/(L+.02),.12,1.2):clamp(.05/(L+.02),.45,1.3);}
vec2 d=b-a;float L=length(d);d=L>1e-6?d/L:vec2(1,0);float px=w*2./uRes.y;vec2 q=(end?b+d*px*.5:a-d*px*.5)+vec2(-d.y,d.x)*side*px*2.;
e=side;gl_Position=vec4(q.x*uRes.y/uRes.x,q.y,0,1);}`;
const LINE_F = HEAD + `in float e,k,br;out vec4 o;void main(){float a=exp(-e*e*7.);o=vec4(ramp(k)*a*br*1.1,1);}`;
const PTS_V = HEAD + `uniform int uMode;uniform float uDot;out float k,br;flat out int md;
mat2 rt(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void pj(vec3 s,float dist,float f,float sz){float z=dist-s.z;gl_Position=vec4(s.x*f*uRes.y/uRes.x,s.y*f,0,z);if(z<.05)gl_Position=vec4(9,9,9,1);gl_PointSize=max(1.,uDot*uRes.y/900.*sz/max(z,.05));}
void main(){float i=float(gl_VertexID),a=hash(i*.137+1.),b=hash(i*.311+2.),c=hash(i*.173+5.);md=uMode;
if(uMode==0){float r=pow(a,.62)*1.75,arm=floor(b*uP[0])*6.2832/uP[0],w=(hash(i*.71+3.)-.5);float an=arm+r*uP[1]+w*w*w*9./(1.+r)+uTime*uP[2]/(.35+r)*.7;float e=spec(r/1.75*.85+.03);
vec3 s=vec3(cos(an)*r,(c-.5)*(.05+.42*exp(-r*3.2))+(c-.5)*e*.95,sin(an)*r)*(1.+uBnc*.07);s.yz=rt(uP[3])*s.yz;s=uSpin*s;pj(s,3.3,1.9,4.);k=.95-r*.42+e*.35;br=(.35+e*1.7)*(.4+.6*b);}
else if(uMode==1){float x=mod(i,200.),y=floor(i/200.);float X=(x/199.*2.-1.),z=y/90.;float d=z*7.;float T=uPhase*uP[2]*.7;float w=sin(X*7.+T*1.3+z*6.)*.10+sin(X*3.-T+z*15.)*.09+sin(z*22.-T*2.)*.05;float e=hist(abs(X)*.8+.02,z*60.);
float H=(w+e*.55)*uP[0]-.62+uBnc*.04;float Z=.75+d;gl_Position=vec4(X*4.6*1.2*uRes.y/uRes.x*(1.+z*1.2),(H*1.2+.16*Z),0,Z);gl_PointSize=max(1.,uDot*uRes.y/900.*4.6/Z*(1.+e));k=.2+e*.9+w;br=exp(-z*1.6)*(.45+e*2.);}
else if(uMode==2){float kd=uP[0],P=kd<.5?2.:kd<1.5?2.:kd<2.5?3.:1.,Q=kd<.5?3.:kd<1.5?5.:kd<2.5?7.:0.;float t=i/15000.*6.2832,ph=b*6.2832;float e=spec(abs(fract(i/15000.*2.)*2.-1.)*.75+.02);
#define KN(u) vec3((1.+.42*cos(Q*(u)))*cos(P*(u)),(1.+.42*cos(Q*(u)))*sin(P*(u)),.42*sin(Q*(u)))
vec3 o=KN(t),tn=normalize(KN(t+.01)-o),u=normalize(cross(tn,vec3(.3,.2,1.))),v=cross(tn,u);float R=(.07+e*.42*uP[1]+uBass*.05)*(.75+.25*c);vec3 s=(o+(u*cos(ph)+v*sin(ph))*R)*(.82+uBnc*.07);
s.xz=rt(uTime*uP[2]*.8)*s.xz;s.yz=rt(.5+.4*sin(uTime*.2))*s.yz;s=uSpin*s;pj(s,3.4,1.9,4.4);k=.12+e*.7+.25*c;br=smoothstep(4.8,2.2,3.4-s.z)*.75+.06;}
else{float n=uP[0],A=uRes.x/uRes.y,sp=.02+.05*b;float y=fract(a+uPhase*sp*uP[2])*2.8-1.4;y+=uBnc*(.06+.16*c);float x=(hash(i*.77+8.)*2.-1.)*A*1.05+sin(uTime*(.2+b*.3)+i)*.08;float e=spec(c*.75);gl_Position=vec4(x/A,y,0,1);gl_PointSize=uRes.y*(.03+.17*b*b)*uP[1]*(1.+e*.8);k=.15+.8*hash(i*.91);br=(.10+e*.85)*(1.-.55*b);}
}`;
const PTS_F = HEAD + `in float k,br;flat in int md;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);float a=md==3?smoothstep(1.,.93,d)*(.45+.55*smoothstep(.55,.97,d))+exp(-d*d*2.)*.12*step(d,1.):smoothstep(1.,.2,d*d);o=vec4(ramp(k)*a*br,1);}`;
const CUBE_V = HEAD + `out vec3 n,wp;out float h,rr;
void main(){int N=26;int g=gl_InstanceID;vec2 c=vec2(float(g%N),float(g/N))-12.5;rr=length(c)/13.;h=hist(clamp(rr*.75+.02,0.,.95),rr*20.)*(1.-smoothstep(.9,1.45,rr)*.7);h=pow(h,1.2);
int f=gl_VertexID/6,v=gl_VertexID%6;vec2 q=v==0?vec2(-1,-1):v==1||v==3?vec2(1,-1):v==2||v==5?vec2(-1,1):vec2(1,1);if(v==4)q=vec2(1,1);
vec3 P;if(f==0){P=vec3(q.x,1,q.y);n=vec3(0,1,0);}else if(f==1){P=vec3(q.x,q.y,1);n=vec3(0,0,1);}else if(f==2){P=vec3(q.x,q.y,-1);n=vec3(0,0,-1);}else if(f==3){P=vec3(1,q.y,q.x);n=vec3(1,0,0);}else{P=vec3(-1,q.y,q.x);n=vec3(-1,0,0);}
float H=.05+h*2.1*uP[0]*(1.+uBnc*.25);wp=vec3(P.x,P.y,P.z);vec3 s=vec3((c.x+P.x*(.5-uP[3]*.5))*.17,(P.y*.5+.5)*H,(c.y+P.z*(.5-uP[3]*.5))*.17);
float a=uTime*uP[1]*.6+.6+uTurn;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));s.xz=r*s.xz;n.xz=r*n.xz;s.y-=.35;float t=uP[2];s.yz=mat2(cos(t),sin(t),-sin(t),cos(t))*s.yz;float z=4.-s.z;gl_Position=vec4(s.x*2.*uRes.y/uRes.x,s.y*2.,(z/9.*2.-1.)*z,z);}`;
const CUBE_F = HEAD + `in vec3 n,wp;in float h,rr;out vec4 o;void main(){float d=.18+.55*max(dot(n,normalize(vec3(.5,.8,.6))),0.);vec3 u=ramp(.1+h*1.05);vec3 c=u*d*(.25+h*1.1);float top=step(.5,n.y);c+=u*top*(.18+h*1.1);vec2 e=top>.5?abs(wp.xz):vec2(abs(wp.x*n.z)+abs(wp.z*n.x)>1.?abs(wp.x):max(abs(wp.x),abs(wp.z)),0.);
c+=u*exp(-(1.-wp.y)*(3.-h*1.5))*(1.-top)*h*.9;c*=1.-.45*smoothstep(.7,1.4,rr);o=vec4(c*(1.+uBeat*.25)+uPal[0]*.01,1);}`;
const ORB_V = HEAD + `out float k,br;uniform float uDot;
void main(){float i=float(gl_VertexID),n=16000.;float y=1.-2.*(i+.5)/n,r=sqrt(1.-y*y),a=i*2.39996323;vec3 s=vec3(cos(a)*r,y,sin(a)*r);
float lat=abs(y),v=spec(lat*.8+.02);float w=sin(s.x*3.+uTime*.7)*sin(s.y*4.-uTime*.5)*sin(s.z*3.5+uTime*.9);
float D=1.+uP[0]*(v*v*.75*(.6+.8*hash(i))+w*(.08+uMid*.35))+uBass*.12+uBeat*.06;s*=D;
float t=uTime*uP[2]*.9;s.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*s.xz;float q=.38+.15*sin(uTime*.13);s.yz=mat2(cos(q),sin(q),-sin(q),cos(q))*s.yz;s=uSpin*s;
float z=3.1-s.z;gl_Position=vec4(s.x*1.75*uRes.y/uRes.x,s.y*1.75,0,z);k=(D-.95)*1.25+.12;br=smoothstep(4.3,1.9,z)*.95+.05;gl_PointSize=max(1.,uDot*uRes.y/900.*4.2/z*(1.+v));}`;
const SHAPE_V = HEAD + `uniform sampler2D tA,tB,tC;uniform float uDot,uMix,uWave,uOwn;uniform vec2 uFlat;out float k,br;out vec4 cc;
mat2 rt(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 turn(vec3 s,float fl){float t=uTime*uP[2];s.xz=rt(fl>.5?sin(t*.9)*.75:t*.9)*s.xz;s.yz=rt(fl>.5?.16*sin(t*.63+1.):.38+.15*sin(uTime*.13))*s.yz;return s;}
void main(){ivec2 q=ivec2(gl_VertexID%${SIDE},gl_VertexID/${SIDE});vec4 a=texelFetch(tA,q,0),b=texelFetch(tB,q,0);float i=float(gl_VertexID),h=hash(i*.173+1.),e=float(gl_InstanceID);
float m=clamp(uMix*1.5-h*.5,0.,1.);m=m*m*(3.-2.*m);float mid=sin(m*PI);vec3 s=mix(turn(a.xyz,uFlat.x),turn(b.xyz,uFlat.y),m);float w=mix(a.w,b.w,m);
s.xz=rt(mid*1.6*(h-.3))*s.xz;s*=1.+mid*.28*(h-.2);
float v=e<.5?spec(w*.8+.02):hist(w*.8+.02,e*5.);float n=sin(s.x*3.+uTime*.7)*sin(s.y*4.-uTime*.5)*sin(s.z*3.5+uTime*.9+1.);
float D=1.+uP[0]*v*v*.6*(.35+1.2*h*h)+uWave*n*(.05+uMid*.3)+uBass*.1+uBeat*.05+uBnc*.08;s*=D*uP[3]*(1.+e*.32);s.z+=uP[0]*v*(h-.5)*.35;s=uSpin*s;
float z=3.4+e*.55-s.z;gl_Position=vec4(s.x*2.*uRes.y/uRes.x,s.y*2.,0,z);k=.16+w*.42+v*.55+e*.08;br=(smoothstep(4.7,2.3,z-e*.55)*.8+.12)*pow(.5,e)*(1.05+v*.8);cc=vec4(texelFetch(tC,q,0).rgb,uOwn);cc.rgb=cc.rgb*cc.rgb+.015;
gl_PointSize=max(1.,uDot*uRes.y/900.*4.4/z*(1.+v*.8));}`;
const SHAPE_F = HEAD + `in float k,br;in vec4 cc;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float a=smoothstep(1.,.2,dot(q,q));o=vec4(mix(ramp(k),cc.rgb*1.3,cc.a)*a*br,1);}`;
const ORB_F = HEAD + `in float k,br;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float a=smoothstep(1.,.2,dot(q,q));o=vec4(ramp(k)*a*br,1);}`;
const PH = `#version 300 es
precision highp float;uniform sampler2D a,b;uniform vec2 px;uniform vec4 u;uniform vec3 bg;out vec4 o;
`;
// One broken pixel would live on in the trails and spread, so it is dropped here.
const TRAIL = PH + `void main(){vec2 v=gl_FragCoord.xy*px;vec3 s=texture(a,v).rgb,p=texture(b,(v-.5)*u.y+.5).rgb;if(any(isnan(s))||!(dot(s,s)<1e8))s=vec3(0);if(any(isnan(p))||!(dot(p,p)<1e8))p=vec3(0);o=vec4(mix(max(s,p*u.x-.0008),p,u.z),1);}`;
const ADD = PH + `uniform vec4 cell;void main(){o=vec4(texture(a,(gl_FragCoord.xy-cell.xy)/cell.zw).rgb*u.x,1);}`;
const DOWN = PH + `void main(){vec2 v=gl_FragCoord.xy*px,h=px*.5;vec3 c=texture(a,v).rgb*4.+texture(a,v+h).rgb+texture(a,v-h).rgb+texture(a,v+vec2(h.x,-h.y)).rgb+texture(a,v-vec2(h.x,-h.y)).rgb;o=vec4(c/8.,1);}`;
const UP = PH + `void main(){vec2 v=gl_FragCoord.xy*px,h=px;vec3 c=texture(a,v+vec2(h.x*2.,0)).rgb+texture(a,v-vec2(h.x*2.,0)).rgb+texture(a,v+vec2(0,h.y*2.)).rgb+texture(a,v-vec2(0,h.y*2.)).rgb+2.*(texture(a,v+h).rgb+texture(a,v-h).rgb+texture(a,v+vec2(h.x,-h.y)).rgb+texture(a,v-vec2(h.x,-h.y)).rgb);o=vec4(c/12.*u.x+texture(b,v).rgb,1);}`;
const CROP = PH + `void main(){o=vec4(texture(a,mix(u.xy,u.zw,gl_FragCoord.xy*px)).rgb,1);}`;
const SOFTEN = PH + `void main(){vec2 v=gl_FragCoord.xy*px;vec3 c=vec3(0);for(int y=-2;y<3;y++)for(int x=-2;x<3;x++)c+=texture(a,v+vec2(x,y)*.055).rgb;o=vec4(c/25.,1);}`;
const FIRES = { v: FIRE_V(HEAD), f: FIRE_F(HEAD), pv: PIC_V(HEAD), pf: PIC_F(HEAD) };
const FINAL = PH + `uniform vec4 v0,v1;
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 v=gl_FragCoord.xy*px;v=vec2((v.x-v0.w)/(1.-v0.w),v.y);float side=mix(1.,.3,smoothstep(0.,-.1,v.x));float A=px.y/px.x*(1.-v0.w);vec2 p=(v*2.-1.)*vec2(A,1.);
float m=v0.x;if(m>.5&&m<1.5)p.x=-abs(p.x);else if(m>1.5&&m<2.5)p=-abs(p)*vec2(1.,-1.);else if(m>2.5){float s=3.14159265/(m<3.5?4.:m<4.5?6.:10.),r=length(p),t=atan(p.y,p.x);t=abs(mod(t,2.*s)-s);p=vec2(cos(t),sin(t))*r;}
p=mat2(cos(v0.y),sin(v0.y),-sin(v0.y),cos(v0.y))*p/v0.z;vec2 w=p/vec2(A,1.)*.5+.5;
vec3 c=texture(a,w).rgb;c+=texture(b,w).rgb*u.x;c*=side;
float g=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(g),c,v1.x),0.)*v1.y;float M=max(c.r,max(c.g,c.b))+1e-5;c*=(1.-exp(-M*1.45))/M;c=mix(c,vec3(1),smoothstep(1.3,5.,M)*.55);
float h=v1.z;if(abs(h)>.001){vec3 k=vec3(.57735);c=clamp(c*cos(h)+cross(k,c)*sin(h)+k*dot(k,c)*(1.-cos(h)),0.,1.);}
vec2 q=v-.5;float vg=1.-dot(q,q)*.55;c=bg*vg*(1.-c)+c*mix(1.,vg,.5);c+=(n(gl_FragCoord.xy+u.y)-.5)/255.;o=vec4(c,v1.w>.5?clamp(max(c.r,max(c.g,c.b))*(v1.w>1.5?1.:1.15),0.,1.):1.);}`;

/** For the party page, where you set the size with your fingers: scales the drawing itself, so it stays sharp and never repeats at the sides. */
function viewed(vs, fs) {
  const V = 'uniform vec3 uView;\n', put = (s) => s.replace('void main()', V + 'void main0()'); if (vs !== QUAD) { if (vs.includes('uRes') && vs.includes('void main()')) vs = put(vs) + `\nvoid main(){main0();gl_Position.xy*=uView.xy;${vs.includes('gl_PointSize') ? 'gl_PointSize=max(1.,gl_PointSize*uView.z);' : ''}}`; }
  else if (fs.includes('vec2 uv=gl_FragCoord.xy/uRes;')) fs = fs.replace('void main()', V + 'void main()').replace('vec2 uv=gl_FragCoord.xy/uRes;', 'vec2 uv=(gl_FragCoord.xy/uRes-.5)/max(uView.y,1.)+.5;').replace('((gl_FragCoord.xy*2.-uRes)/uRes.y);', '((gl_FragCoord.xy*2.-uRes)/uRes.y/uView.y);');
  return [vs, fs];
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => c.map((v) => v ** 1.25);

/* Round pictures that can be spun like a record. */
const ROUND = new Set(['halo', 'blossom', 'tunnel', 'prism', 'm-disc', 'm-rings', 'm-burst', 'm-life', 'm-portal', 'm-iris', 'm-crystal', 'm-julia', 'm-moire', 'm-hex', 'm-check', 'm-cells', 'm-glass', 'm-speaker', 'm-halftone']);
const GRIP = (k) => (k.startsWith('s-') || ['orb', 'knot', 'galaxy'].includes(k) ? 'solid' : k === 'city' ? 'stand' : ROUND.has(k) ? 'disc' : null);

export class Visualizer {
  constructor(canvas, mdCanvas, engine) {
    this.cv = canvas; this.md = mdCanvas; this.engine = engine;
    this.s = structuredClone(DEFAULTS); this.pal = PALETTES.ember.c; this.bg = [0.05, 0.03, 0.06];
    this.level = new Float32Array(N); this.pk = new Float32Array(N); this.pkV = new Float32Array(N);
    this.freq = new Float32Array(2048); this.wl = new Float32Array(2048); this.wr = new Float32Array(2048);
    this.wave = new Float32Array(WAVE * 2); this.bass = this.mid = this.treb = this.lvl = this.beat = 0;
    this.avg = 0.2; this.phase = 0; this.time = 0; this.head = 0; this.acc = 0; this.fps = 60;
    this.bx = this.bv = this.inset = 0; this.fade = 0; this.fire = new Fire(this); this.lead = 0; this.drift = 0;
    this.feel = [0.5, 0.5, 0.5]; this.moodPal = null; this.palNow = new Float32Array(12); this.moodNow = new Float32Array(12); this.auto = 1; this.slow = 0;
    this.spin = { q: [0, 0, 0, 1], v: [0, 0, 0], m: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), turn: 0, yaw: 0, held: false, at: 0, flat: false };
    this.initGL();
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.dead = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.dead = false; this.timer = this.query = undefined; this.asked = this.timing = false; this.fire.tex = null; this.initGL(); });
  }
  initGL() {
    const gl = this.gl = this.cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) { this.dead = true; return; }
    gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    const tex = (w, h, ifmt, fmt, wrapT) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, gl.FLOAT, new Float32Array(w * h * (fmt === gl.RG ? 2 : 1)));
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, wrapT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    this.even = new Float32Array(N); this.lift = new Float32Array(N).fill(1); this.top = new Float32Array(N).fill(0.4); this.high = new Float32Array(N); this.tSpec = tex(N, 4, gl.R16F, gl.RED, gl.CLAMP_TO_EDGE);
    this.tWave = tex(WAVE, 1, gl.RG16F, gl.RG, gl.CLAMP_TO_EDGE);
    this.tMilk = tex(1, 1, gl.R16F, gl.RED, gl.CLAMP_TO_EDGE); this.tVid = tex(1, 1, gl.R16F, gl.RED, gl.CLAMP_TO_EDGE);
    this.tHist = tex(N, HIST, gl.R16F, gl.RED, gl.REPEAT);
    this.progs = {}; this.size = ''; this.targets = null; this.soft = null;
  }
  prog(name, vs, fs) {
    if (this.progs[name]) return this.progs[name];
    if (this.views) [vs, fs] = viewed(vs, fs); const gl = this.gl, p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('shader ' + name, gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('link ' + name, gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); }
    return (this.progs[name] = { p, u });
  }
  target(w, h, depth) {
    const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let d = null;
    if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); }
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, d, w, h };
  }
  free(t) { if (!t) return; const gl = this.gl; gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); if (t.d) gl.deleteRenderbuffer(t.d); }
  /** Where each layer goes: all on top of each other, or side by side. */
  cells(n) {
    const w = this.cv.width - this.inset, h = this.cv.height; if (this.s.arrange !== 'split' || n < 2) return Array(n).fill([0, 0, w, h]);
    const cols = n === 4 ? 2 : w > h ? n : 1, rows = Math.ceil(n / cols), cw = Math.floor(w / cols), ch = Math.floor(h / rows);
    return Array.from({ length: n }, (_, i) => [(i % cols) * cw, h - ch * (Math.floor(i / cols) + 1), cw, ch]);
  }
  /** Pixels per CSS pixel. Big or high-DPI windows are capped, and a computer that falls behind gets fewer pixels, not fewer frames. */
  get scale() { const s = (devicePixelRatio || 1) * this.s.quality * (this.s.auto ? this.auto : 1), n = this.cv.clientWidth * this.cv.clientHeight * s * s, max = this.s.quality > 1 ? 9e6 : 3.8e6; return n > max ? s * Math.sqrt(max / n) : s; }
  pace(ms, target) {
    if (!this.s.auto) return;
    // The graphics card may spend about a fifth of each frame on the picture. More than that, and the picture is drawn with fewer pixels. Every visual keeps its own setting.
    const key = this.layers.map((l) => l.scene).join(), M = (this.costs ||= {}); if (this.costKey !== key) { if (this.costKey) M[this.costKey] = this.auto; this.costKey = key; this.auto = M[key] ?? 1; this.gpu = 0; this.over = 0; }
    if (this.gpu > target * 0.22) { this.over += ms; if (this.over > 1200 && this.auto > 0.6) { this.auto = Math.max(0.6, this.auto * Math.max(0.78, Math.sqrt((target * 0.2) / this.gpu))); this.over = 0; this.gpu = 0; } } else this.over = Math.max(0, (this.over || 0) - ms); this.slow = ms > target * 1.35 ? this.slow + ms : Math.max(0, this.slow - ms * 0.5);
    if (this.slow > 2500 && this.auto > 0.45) { this.auto *= 0.82; this.slow = 0; }
  }
  /** Out of sight: hand back everything that is as big as the picture. The next draw makes it again. */
  rest() {
    if (!this.targets) return; const T = this.targets; for (const t of [T.mix, ...T.trail, ...T.bloom, ...T.up, this.layer]) this.free(t);
    this.targets = this.layer = null; this.size = ''; this.cv.width = this.cv.height = 1; if (this.bc) { this.mdSize = ''; this.md.width = this.md.height = 1; }
  }
  resize() {
    const r = this.scale, f = this.force, w = f ? f[0] : Math.max(2, Math.round(this.cv.clientWidth * r)), h = f ? f[1] : Math.max(2, Math.round(this.cv.clientHeight * r));
    // `lead` is the strip covered by the floating player. The visual is drawn beside it, so nothing is hidden or off center; a mirror image shows through the glass. A sky of stars just goes on behind it.
    const inset = f || (CRISP.has(this.s.scene) && !this.s.extra.length) ? 0 : Math.round(Math.min(this.lead * r, w * 0.5)), id = `${w}x${h}x${inset}`; if (this.size === id) return;
    this.size = id; this.inset = inset; if (this.cv.width !== w) this.cv.width = w; if (this.cv.height !== h) this.cv.height = h;
    const gl = this.gl;
    if (this.targets) { [this.targets.mix, ...this.targets.trail, ...this.targets.bloom, ...this.targets.up].forEach((t) => this.free(t)); }
    const bloom = [], up = [], tw = w - inset;
    let bw = tw, bh = h;
    for (let i = 0; i < 5; i++) { bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); bloom.push(this.target(bw, bh)); if (i < 4) up.push(this.target(bw, bh)); }
    this.targets = { mix: this.target(tw, h), trail: [this.target(tw, h), this.target(tw, h)], bloom, up };
  }

  /* ---------- audio ---------- */
  analyse(dt) {
    const { an, anL, anR, ctx } = this.engine, s = this.s;
    an.getFloatFrequencyData(this.freq); anL.getFloatTimeDomainData(this.wl); anR.getFloatTimeDomainData(this.wr);
    const hz = ctx.sampleRate / an.fftSize, up = 1 - Math.exp(-dt * 45), down = 1 - Math.exp(-dt * (22 - 19 * s.smooth));
    const F = this.freq;
    for (let i = 0; i < N; i++) {
      const f0 = 35 * (15500 / 35) ** (i / N), f1 = 35 * (15500 / 35) ** ((i + 1) / N), a = f0 / hz, b = f1 / hz;
      let db;
      if (b - a < 1) { const k = Math.floor(a), t = a - k, u = t * t * (3 - 2 * t); db = F[k] + (F[k + 1] - F[k]) * u; } else { db = -200; for (let k = Math.floor(a); k < b; k++) if (F[k] > db) db = F[k]; }
      if (!(db > -200)) db = -200;
      let v = (db + 3.2 * Math.log2(f0 / 1000) + 79) / 62;
      v = Math.min(1.15, Math.max(0, v) ** 1.7 * 1.25 * s.sens);
      const L = this.level;
      L[i] += (v - L[i]) * (v > L[i] ? up : down);
      if (L[i] >= this.pk[i]) { this.pk[i] = L[i]; this.pkV[i] = -0.25; } else { this.pkV[i] += dt * 1.6; if (this.pkV[i] > 0) this.pk[i] = Math.max(L[i], this.pk[i] - this.pkV[i] * dt * 1.3); }
    }
    // Every note measured against how loud its part of the song has been lately, so a spectrum fills its whole width and not only the bass end.
    { const T = this.top, L = this.level, slow = Math.exp(-dt / 8), W = 14; for (let i = 0; i < N; i++) T[i] = Math.max(L[i], T[i] * slow, 0.05); let sum = 0, n = 0; for (let i = 0; i < W; i++) { sum += T[i]; n++; } for (let i = 0; i < N; i++) { if (i + W < N) { sum += T[i + W]; n++; } if (i - W > 0) { sum -= T[i - W - 1]; n--; } this.lift[i] = Math.min(4.5, 0.3 + 0.62 / Math.max(0.12, sum / n)); this.even[i] = Math.min(1.1, L[i] * this.lift[i]); this.high[i] = Math.min(1.1, this.pk[i] * this.lift[i]); } }
    const band = (a, b) => { let t = 0; for (let i = a; i < b; i++) t += this.level[i]; return t / (b - a); };
    this.bass = band(4, 60); this.mid = band(80, 165); this.treb = band(175, 250); this.lvl = band(0, N);
    const raw = this.bass;
    if (raw > this.avg * 1.28 + 0.03 && this.beat < 0.35 && raw > 0.18) { this.beat = 1; this.bv += 5.5; this.onbeat?.(); this.pulse(); if (this.uses('sparks')) this.fire.beat(); }
    this.avg += (raw - this.avg) * (1 - Math.exp(-dt * 3)); this.beat *= Math.exp(-dt * 7);
    // A springy value every scene can lean on: beats kick it, then it wobbles back to rest.
    for (let i = 0, h = dt / 4; i < 4; i++) { this.bv += (-190 * this.bx - 10.5 * this.bv) * h; this.bx += this.bv * h; }
    if (this.uses('sparks')) this.fire.step(dt * s.speed);
    // Hold the wave still by starting it at a rising zero crossing.
    let st = 0;
    for (let i = 1; i < 1000; i++) if (this.wl[i - 1] + this.wr[i - 1] <= 0 && this.wl[i] + this.wr[i] > 0) { st = i; break; }
    // Slow automatic gain, so quiet mixes still fill the scope.
    let top = 0;
    for (let i = 0; i < WAVE; i++) top = Math.max(top, Math.abs(this.wl[st + i]), Math.abs(this.wr[st + i]));
    this.wpk = Math.max(top, (this.wpk || 0.2) * Math.exp(-dt * 0.35), 0.12);
    const g = (s.sens * 0.9) / this.wpk;
    for (let i = 0; i < WAVE; i++) { this.wave[i * 2] = this.wl[st + i] * g; this.wave[i * 2 + 1] = this.wr[st + i] * g; }
    this.phase += dt * (0.35 + this.bass * 2.6 + this.lvl * 1.2) * s.speed;
    // Colors melt into each other when the song, skin or palette changes.
    for (const [now, want] of [[this.palNow, this.pal], [this.moodNow, this.moodPal || this.pal]]) { if (now.want !== want) { now.want = want; now.to = want.flatMap((h) => lin(hex(h))); now.go = 3; if (!now.init) { now.init = true; now.set(now.to); } } if (now.go > 0) { now.go -= dt; const k = 1 - Math.exp(-dt * 3); for (let i = 0; i < 12; i++) now[i] += (now.to[i] - now[i]) * k; } }
    this.time += dt * s.speed; this.drift += dt * s.drift; if (this.shift?.t < 1) this.shift.t = Math.min(1, this.shift.t + dt / 1.1);
  }
  get layers() { return [{ scene: this.s.scene, mix: 1 }, ...this.s.extra.filter((l) => SCENES[l.scene])]; }
  uses(k) { return this.layers.some((l) => l.scene === k); }
  /** Every beat counts towards the next shape. */
  pulse() { if (!this.uses('s-shift')) return; const e = this.s.params['s-shift']?.every ?? 1; this.shift ||= { a: 'star', b: 'star', t: 1, n: 0 }; if (e < 4 && ++this.shift.n >= [4, 8, 16, 32][e]) this.morph(); }
  /** A click on the picture, for the visuals that answer to one. x and y run 0..1 from the top left. */
  touch(x, y) {
    const l = this.inset / this.cv.width, A = (this.cv.clientWidth * (1 - l)) / this.cv.clientHeight, X = (((x - l) / (1 - l)) * 2 - 1) * A;
    if (this.uses('sparks')) this.fire.add(X, 1 - y * 2); if (this.uses('s-shift')) this.morph();
  }
  /** How a visual turns under your hand: 'solid' like a globe, 'disc' like a record, 'stand' like a model on a turntable, or not at all. */
  grip(k = this.layers.find((l) => GRIP(l.scene))?.scene) { return k ? GRIP(k) : null; }
  /** Dragging, in pixels from the last point, with where the pointer is from the middle of the picture. */
  drag(dx, dy, x, y, dt, now) {
    const H = this.cv.clientHeight, S = this.spin, r2 = Math.max(x * x + y * y, (H * 0.08) ** 2), step = [dy / (H * 0.3), dx / (H * 0.3), (x * dy - y * dx) / r2]; S.held = true; this.roll(step[0], step[1]); S.turn += step[2]; S.yaw -= step[1];
    const k = 1 - Math.exp(-dt / 0.045); for (let i = 0; i < 3; i++) S.v[i] += (Math.max(-45, Math.min(45, step[i] / Math.max(dt, 0.001))) - S.v[i]) * k; S.at = now;
  }
  /** Let go: it keeps the speed your hand had. Holding still first means it stays put. */
  release(now) { const S = this.spin; if (S.held && now - S.at > 90) S.v.fill(0); S.held = false; }
  roll(ax, ay) { const a = Math.hypot(ax, ay); if (a < 1e-6) return; const s = Math.sin(a / 2) / a, [x, y, w] = [ax * s, ay * s, Math.cos(a / 2)], [X, Y, Z, W] = this.spin.q, q = [w * X + x * W + y * Z, w * Y - x * Z + y * W, w * Z + x * Y - y * X, w * W - x * X - y * Y], n = Math.hypot(...q); this.spin.q = q.map((v) => v / n); }
  get turning() { return this.spin.held || Math.hypot(...this.spin.v) > 0.02; }
  /** Momentum: a hard fling runs for several seconds, slows down smoothly and settles. */
  coast(dt) {
    const S = this.spin, v = S.v; if (!S.held) {
      const sp = Math.hypot(...v); if (sp > 0) { const k = Math.max(0, sp * Math.exp(-dt * 0.6) - dt * 0.12) / sp; for (let i = 0; i < 3; i++) v[i] *= k; this.roll(v[0] * dt, v[1] * dt); S.turn += v[2] * dt; S.yaw -= v[1] * dt; }
      // Words, logos and flat shapes ease back to face you once they have nearly stopped.
      if (sp < 1.2 && S.flat) { let [x, y, z, w] = S.q; if (w < 0) [x, y, z, w] = [-x, -y, -z, -w]; const k = Math.exp(-dt * 1.6 * (1 - sp / 1.2)), n = Math.hypot(x * k, y * k, z * k, 1 - (1 - w) * k); S.q = [(x * k) / n, (y * k) / n, (z * k) / n, (1 - (1 - w) * k) / n]; }
    }
    const [x, y, z, w] = S.q; S.m.set([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]);
  }
  upload(dt) {
    const gl = this.gl;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tSpec);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 1, gl.RED, gl.FLOAT, this.level); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 1, N, 1, gl.RED, gl.FLOAT, this.pk); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 2, N, 1, gl.RED, gl.FLOAT, this.even); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 3, N, 1, gl.RED, gl.FLOAT, this.high);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tWave);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, WAVE, 1, gl.RG, gl.FLOAT, this.wave);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.tHist);
    this.acc = Math.min(this.acc + dt * HRATE, 8);
    while (this.acc >= 1) { this.acc -= 1; this.head++; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, this.head % HIST, N, 1, gl.RED, gl.FLOAT, this.level); }
  }

  /* ---------- drawing ---------- */
  param(k) { const def = SCENES[this.now].params.find((p) => p.k === k); return this.s.params[this.now]?.[k] ?? def.def; }
  /** How big a scene is drawn: across, up and its points. Round things shrink to fit a tall screen. Scenes that reach the sides keep reaching them. */
  sizeOf(k) { const v = this.view ?? 1, w = Math.max(1, v); if (GRIP(k)) { const s = v * Math.min(1, Math.max(0.5, (this.vw / this.vh) * 1.4)); return [s, s, s]; } return /warp|spark|bokeh|rain|confetti/.test(k) ? [w, w, v] : [w, v, v]; }
  use(name, vs, fs) {
    const gl = this.gl, { p, u } = this.prog(name, vs, fs), s = this.s, b = s.beat;
    gl.useProgram(p);
    gl.uniform1i(u.tSpec ?? null, 0); gl.uniform1i(u.tWave ?? null, 1); gl.uniform1i(u.tHist ?? null, 2);
    gl.uniform2f(u.uRes ?? null, this.vw, this.vh); if (u.uView) gl.uniform3f(u.uView, ...this.sizeOf(this.now));
    const f = (n, v) => { if (u[n]) gl.uniform1f(u[n], v); };
    f('uTime', this.time); f('uBnc', this.bx * s.bounce * 1.5); f('uPhase', this.phase); f('uBass', this.bass * (0.5 + b)); f('uMid', this.mid); f('uTreb', this.treb); f('uLevel', this.lvl); f('uBeat', this.beat * b * 1.6);
    f('uHead', this.head % HIST + HIST); f('uFrac', this.acc); f('uDay', this.day && this.clear && !this.force ? 1 : 0);
    if (u.uSpin) gl.uniformMatrix3fv(u.uSpin, false, this.spin.m); if (u.uTurn) gl.uniform1f(u.uTurn, this.now === 'city' ? this.spin.yaw : ROUND.has(this.now) ? this.spin.turn : 0);
    if (u.uPal) gl.uniform3fv(u.uPal, this.now === 'mood' ? this.moodNow : this.palNow); if (u.uFeel) gl.uniform4f(u.uFeel, ...(this.now === 'video' ? this.video?.kick || [0, 0, 0] : this.feel), this.now === 'video' ? this.vidAspect || 1.78 : 0);
    if (u.tEmo) { gl.activeTexture(gl.TEXTURE9); if (this.emoSet !== s.emoji) { this.emoSet = s.emoji; this.tEmo ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tEmo); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet(s.emoji)); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } gl.bindTexture(gl.TEXTURE_2D, this.tEmo); gl.uniform1i(u.tEmo, 9); }
    if (u.uP) { const v = new Float32Array(8); SCENES[this.now].params.slice(0, 8).forEach((q, i) => { v[i] = this.param(q.k); }); gl.uniform1fv(u.uP, v); }
    return u;
  }
  pass(dst, name, fs, a, b, u4) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
    const w = dst ? dst.w : this.cv.width, h = dst ? dst.h : this.cv.height;
    gl.viewport(0, 0, w, h);
    const { p, u } = this.prog(name, QUAD, fs); gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(u.a, 3);
    if (b && u.b) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(u.b, 4); }
    if (u.px) gl.uniform2f(u.px, 1 / w, 1 / h);
    if (u.u) gl.uniform4f(u.u, ...u4);
    if (u.bg) gl.uniform3fv(u.bg, this.bg);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  lines(mode, width, count) {
    const gl = this.gl, u = this.use('line', LINE_V, LINE_F);
    gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uW, width * this.scale * Math.max(1, this.cv.clientHeight / 700));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); gl.disable(gl.BLEND);
  }
  scene() {
    const gl = this.gl, quad = (n, f) => { this.use(n, QUAD, f); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const pts = (mode, dot, n) => { const u = this.use('pts', PTS_V, PTS_F); gl.uniform1i(u.uMode, mode); gl.uniform1f(u.uDot, dot); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND); };
    if (this.now.startsWith('m-')) return quad(this.now, MORE_F[this.now] ||= FRAG(MORE[this.now.slice(2)][3]).replace('out vec4 o;', () => LIB + (this.now === 'm-stars' ? STARS : MORE[this.now.slice(2)][4] || '') + 'out vec4 o;'));
    if (this.now.startsWith('s-')) return this.shapes(this.now.slice(2));
    switch (this.now) {
      case 'milkdrop': { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tMilk); const u = this.use('milk', QUAD, MILK); gl.uniform1i(u.tMilk, 5); gl.drawArrays(gl.TRIANGLES, 0, 3); return undefined; }
      case 'mood': return quad('mood', MOOD);
      case 'video': return this.clip();
      case 'galaxy': return pts(0, this.param('dot'), 14000);
      case 'sea': return pts(1, this.param('dot'), 18000);
      case 'knot': return pts(2, this.param('dot'), 15000);
      case 'bokeh': return pts(3, 1, this.param('n'));
      case 'ribbons': return this.lines(4, this.param('w'), 120 * Math.floor(this.param('n')));
      case 'sparks': return this.fire.draw(FIRES, this.scale * Math.max(1, this.cv.clientHeight / 700));
      case 'lava': return quad('lava', LAVA);
      case 'nebula': return quad('nebula', NEBULA);
      case 'blossom': return quad('blossom', BLOSSOM);
      case 'prism': return quad('prism', PRISM);
      case 'ridges': return quad('ridges', RIDGES);
      case 'city': gl.enable(gl.DEPTH_TEST); this.use('cube', CUBE_V, CUBE_F); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, 676); gl.disable(gl.DEPTH_TEST); return undefined;
      case 'bars': return quad('bars', BARS);
      case 'halo': quad('halo', HALO); return this.lines(2, 1.6, WAVE - 1);
      case 'scope': return this.lines(0, this.param('w'), (WAVE - 1) * (this.param('st') ? 2 : 1));
      case 'vector': return this.lines(1, this.param('w'), WAVE - 1);
      case 'warp': return this.lines(3, 1.7, this.param('n'));
      case 'silk': return quad('silk', SILK);
      case 'tunnel': return quad('tunnel', TUNNEL);
      case 'spectrogram': return quad('spectro', SPECTRO);
      case 'horizon': quad('sky', SKY); gl.enable(gl.DEPTH_TEST); this.use('mesh', MESH_V, MESH_F); gl.drawArrays(gl.TRIANGLES, 0, 128 * 139 * 6); gl.disable(gl.DEPTH_TEST); return undefined;
      case 'orb': { const u = this.use('orb', ORB_V, ORB_F); gl.uniform1f(u.uDot, this.param('dot')); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, 16000); gl.disable(gl.BLEND); }
    }
    return undefined;
  }
  /** The video that is on, or the mood lights until there is one. */
  clip() {
    const gl = this.gl, V = this.video, v = V?.frame(); if (!v) { this.use('mood', QUAD, MOOD); gl.drawArrays(gl.TRIANGLES, 0, 3); return; } const { videoWidth: vw, videoHeight: vh } = v.el, [x0, y0, x1, y1] = v.crop || [0, 0, 1, 1];
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tVid); if (v.fresh) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, v.el); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
    this.vidAspect = (vw * (x1 - x0)) / (vh * (y1 - y0)); const to = gl.getParameter(gl.FRAMEBUFFER_BINDING), at = gl.getParameter(gl.VIEWPORT); if (!this.soft) { this.soft = [this.target(96, 96), this.target(24, 24), this.target(48, 48)]; gl.bindFramebuffer(gl.FRAMEBUFFER, to); }
    if (v.fresh && this.vidAspect < (this.vw / this.vh) * 0.55 && !this.param('fill')) { // Soft sides for tall videos: the same picture, made tiny and stretched back.
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); this.pass(this.soft[0], 'clipcrop', CROP, { t: this.tVid }, null, [x0, 1 - y1, x1, 1 - y0]); this.pass(this.soft[1], 'down', DOWN, this.soft[0], null, [0, 0, 0, 0]); this.pass(this.soft[2], 'soften', SOFTEN, this.soft[1], null, [0, 0, 0, 0]); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(...at);
    }
    const u = this.use('video', QUAD, VIDEO); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tVid); gl.uniform1i(u.tMilk, 5); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.soft[2].t); gl.uniform1i(u.tSoft, 6);
    gl.uniform4f(u.uCrop, x0, 1 - y1, x1, 1 - y0); gl.uniform4f(u.uCut, ...(V.cut || [9, 1, 0, 0])); gl.uniform2f(u.uFlash, ...(V.flash?.[1] < 0.6 ? V.flash : [0, 9])); gl.uniform1f(u.uPxl, 1.2 / Math.max(480, vh)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** The points of one shape, made the first time it is needed. */
  cloud(key) {
    const s = this.s, id = key === 'text' ? `text:${s.text}:${this.font}` : key === 'logo' ? `logo:${this.logo?.src || ''}` : key === 'emoji' ? `emoji:${split(s.emoji, 1)[0]}` : key, slot = key;
    this.clouds ||= new Map(); const had = this.clouds.get(slot); if (had?.id === id) return had;
    const gl = this.gl, c = build(key, { text: s.text, font: this.font, img: key === 'emoji' ? pic(split(s.emoji, 1)[0] || '✨', 400) : this.logo }), tex = (f, type, data) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, f, SIDE, SIDE, 0, gl.RGBA, type, data);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    if (had) for (const t of [had.pos, had.col]) if (t) gl.deleteTexture(t);
    const made = { id, flat: +c.flat, pos: tex(gl.RGBA16F, gl.FLOAT, c.pos), col: c.col && tex(gl.RGBA8, gl.UNSIGNED_BYTE, c.col) }; this.clouds.set(slot, made); return made;
  }
  /** Shape shifter: move on to another shape. */
  morph() { const ks = Object.keys(SHAPES), m = this.shift ||= { a: 'star', b: 'star', t: 1, n: 0 }; let k; do k = ks[Math.floor(Math.random() * ks.length)]; while (k === m.b || k === m.a); if (m.t < 0.5) return; m.a = m.b; m.b = k; m.t = 0; m.n = 0; }
  shapes(key) {
    const gl = this.gl, u = this.use('shape', SHAPE_V, SHAPE_F), m = key === 'shift' ? (this.shift ||= { a: 'star', b: 'star', t: 1, n: 0 }) : { a: key, b: key, t: 1 }, A = this.cloud(m.a), B = this.cloud(m.b);
    [[u.tA, A.pos], [u.tB, B.pos], [u.tC, B.col || B.pos]].forEach(([l, t], i) => { gl.activeTexture(gl.TEXTURE6 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, 6 + i); });
    gl.uniform1f(u.uDot, this.param('dot')); gl.uniform1f(u.uMix, m.t); gl.uniform2f(u.uFlat, A.flat, B.flat); this.spin.flat = !!B.flat; gl.uniform1f(u.uWave, key === 'shift' ? 0.6 : key === 'logo' ? 0.3 : this.param('wave')); gl.uniform1f(u.uOwn, B.col && (key === 'emoji' || !this.param('own')) ? 1 : 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.POINTS, 0, COUNT, 1 + Math.floor(this.param('echo'))); gl.disable(gl.BLEND);
  }
  draw(dt) {
    this.fps += (1 / Math.max(dt, 0.001) - this.fps) * 0.05;
    dt = Math.max(0, Math.min(dt, 0.1));
    this.analyse(dt); this.coast(dt);
    if (this.dead) return;
    this.resize(); this.upload(dt);
    this.clock(true); const gl = this.gl, T = this.targets, s = this.s, layers = this.layers, cells = this.cells(layers.length);
    if (this.uses('milkdrop')) this.drawMilk(dt, cells[layers.findIndex((l) => l.scene === 'milkdrop')]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.mix.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    layers.forEach((l, i) => {
      const [x, y, w, h] = cells[i];
      if (layers.length === 1 && l.scene !== 'city') { // One visual can be drawn straight in, with no extra buffer.
        if (this.layer) { this.free(this.layer); this.layer = null; } this.now = l.scene; this.vw = w; this.vh = h; gl.viewport(0, 0, w, h); this.scene(); return;
      }
      if (!this.layer || this.layer.w !== w || this.layer.h !== h) { this.free(this.layer); this.layer = this.target(w, h, true); }
      this.now = l.scene; this.vw = w; this.vh = h;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.layer.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      this.scene();
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.mix.f); gl.viewport(x, y, w, h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const { p, u } = this.prog('add', QUAD, ADD); gl.useProgram(p); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.layer.t); gl.uniform1i(u.a, 3); gl.uniform4f(u.cell, x, y, w, h); gl.uniform4f(u.u, l.mix, 0, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    });
    const [prev, next] = T.trail; T.trail.reverse();
    // Trails and blur are stated per 1/60 s, so they look the same at any refresh rate. fade dissolves one scene into the next.
    const f = dt * 60, milk = s.scene === 'milkdrop' || s.scene === 'video', sharp = CRISP.has(s.scene) && !s.extra.length, keep = s.trails > 0 && !milk && !sharp ? (0.55 + 0.43 * s.trails) ** f : 0; this.fade *= Math.exp(-dt * 3.2);
    const blur = Math.max(s.blur > 0 ? (s.blur * 0.8) ** f : 0, this.fade > 0.02 ? Math.min(0.97, this.fade) ** f : 0);
    this.pass(next, 'trail', TRAIL, T.mix, prev, [keep, 1, blur, 0]);
    let src = next; const glow = s.glow * (milk ? 0.35 : sharp ? (this.day && this.clear ? 0.12 : 0.45) : 1); // Stars bring their own glow, and stay crisp.
    if (glow > 0) {
      for (const b of T.bloom) { this.pass(b, 'down', DOWN, src, null, [0, 0, 0, 0]); src = b; }
      for (let i = 3; i >= 0; i--) { this.pass(T.up[i], 'up', UP, src, T.bloom[i], [0.9, 0, 0, 0]); src = T.up[i]; }
    }
    const { p, u } = this.prog('final', QUAD, FINAL); gl.useProgram(p);
    gl.uniform4f(u.v0, s.mirror, s.sway * 0.14 * Math.sin(this.time * 0.31), s.zoom * (1 + s.sway * 0.12), this.inset / this.cv.width);
    gl.uniform4f(u.v1, s.sat, s.bright, s.hue * 6.2832 + this.drift * 0.6, this.clear && !this.force ? (this.day ? 2 : 1) : 0);
    this.pass(null, 'final', FINAL, next, src, [glow * 0.42, this.time % 10, 0, 0]); this.clock(false);
  }
  /** Asks the graphics card how long the picture took, for one frame in eight. */
  clock(start) {
    const gl = this.gl, X = (this.timer ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') || false); if (!X || this.force) return;
    if (!start) { if (this.timing) { gl.endQuery(X.TIME_ELAPSED_EXT); this.timing = false; this.asked = true; } return; }
    if (this.asked) { if (!gl.getQueryParameter(this.query, gl.QUERY_RESULT_AVAILABLE)) return; this.asked = false; if (!gl.getParameter(X.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(this.query, gl.QUERY_RESULT) / 1e6; this.gpu = this.gpu ? this.gpu + (v - this.gpu) * 0.2 : v; } }
    if ((this.tock = (this.tock || 0) + 1) % 8) return; this.query ||= gl.createQuery(); gl.beginQuery(X.TIME_ELAPSED_EXT, this.query); this.timing = true;
  }

  /* ---------- MilkDrop (butterchurn) ---------- */
  initMilk() {
    const packs = [window.butterchurnPresets, window.butterchurnPresetsExtra, window.butterchurnPresetsExtra2, window.butterchurnPresetsMD1];
    this.presets = Object.assign({}, ...packs.map((p) => (p.default || p).getPresets()));
    this.presetNames = Object.keys(this.presets).sort((a, b) => a.localeCompare(b));
    const bc = window.butterchurn.default || window.butterchurn;
    this.md.width = 800; this.md.height = 600;
    this.bc = bc.createVisualizer(this.engine.ctx, this.md, { width: 800, height: 600, pixelRatio: 1 });
    this.bc.connectAudio(this.engine.post);
    this.mdLeft = 0; this.mdHist = [];
  }
  get milkNames() { return this.presetNames || []; }
  loadPreset(name, blend = this.s.mdBlend) {
    if (!this.bc) return;
    if (!this.presets[name]) name = this.presetNames[Math.floor(Math.random() * this.presetNames.length)];
    try { this.bc.loadPreset(this.presets[name], blend); } catch (e) { console.warn('preset', name, e); }
    this.s.mdPreset = name; this.mdLeft = this.s.mdTime; this.onpreset?.(name);
  }
  stepPreset(dir) {
    const names = this.milkNames, i = names.indexOf(this.s.mdPreset); if (!names.length) return undefined;
    if (dir < 0 && this.mdHist.length) return this.loadPreset(this.mdHist.pop(), 1);
    this.mdHist.push(this.s.mdPreset); if (this.mdHist.length > 50) this.mdHist.shift();
    return this.loadPreset(this.s.mdShuffle ? names[Math.floor(Math.random() * names.length)] : names[(i + dir + names.length) % names.length], dir ? this.s.mdBlend : 1);
  }
  /** The preset library is a few megabytes of script, so it only loads the first time MilkDrop is used. */
  loadMilk() {
    return (this.milkP ||= (async () => { for (const f of ['butterchurn', 'butterchurnPresets', 'butterchurnPresetsExtra', 'butterchurnPresetsExtra2', 'butterchurnPresetsMD1']) await new Promise((ok, no) => { const e = document.createElement('script'); e.src = `vendor/${f}.min.js`; e.onload = ok; e.onerror = no; document.head.append(e); }); this.initMilk(); this.onmilk?.(); })());
  }
  drawMilk(dt, cell) {
    if (!this.bc) { this.loadMilk(); return; }
    if (!this.mdLoaded) { this.mdLoaded = true; this.loadPreset(this.s.mdPreset, 0); }
    const w = Math.max(16, cell[2]), h = Math.max(16, cell[3]), gl = this.gl;
    if (this.mdSize !== w + 'x' + h) { this.mdSize = w + 'x' + h; this.md.width = w; this.md.height = h; this.bc.setRendererSize(w, h); }
    if (this.s.mdTime > 0 && this.engine.playing) { this.mdLeft -= dt; if (this.mdLeft <= 0) this.stepPreset(1); }
    this.bc.render({ elapsedTime: dt });
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.tMilk); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, this.md); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }
}
