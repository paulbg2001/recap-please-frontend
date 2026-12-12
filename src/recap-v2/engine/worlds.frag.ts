// The 15 worlds behind the story, from docs/reference/recap-please-prototype.html (FS). The worlds are as they are there;
// what differs:
// - One program per world instead of one for all: Direct3D needed almost three minutes to link them together.
//   A transition is two passes, the next world blended over the current one along the same noisy edge.
// - The moon's glow goes round the back of the 360° view; it used to stop at a vertical line there.
// - highp where the phone has it, because the hash and the long-running clock break down in mediump.

/** World id → its function below. */
const FUNCTIONS: Record<number, string> = {
  0: 'w0', 1: 'w1', 2: 'w2', 3: 'w3', 4: 'w4', 6: 'wm', 7: 'w6', 8: 'w7', 9: 'wl', 10: 'wv', 11: 'ws', 12: 'wk', 13: 'wp', 14: 'wn',
};
/** The 360° stage: too heavy to draw three times for the colour split. */
const SINGLE = 13;

const WORLDS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R;uniform float T,F,V,B,Y,TR,BT,TOP;uniform vec2 M;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<OCT;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 iri(float t){return .5+.5*cos(6.2831*(t+vec3(.0,.33,.67)));}
const vec3 NE=vec3(.38,1.,.23);const vec3 PK=vec3(1.,.31,.85);
vec3 w0(vec2 u){vec2 q=u*1.6;float a=fb(q+T*.06),b=fb(q+a*1.8+vec2(T*.05,-T*.04));float k=fb(q+b*2.2);
 float d=length(u-M*.2);float blob=smoothstep(.8,.15,d+.3*(k-.5));
 float sh=pow(abs(sin(k*14.+T*.4)),18.);vec3 c=mix(vec3(.012),vec3(.05,.06,.05)+iri(k*1.2+.3)*.12,blob);
 c+=sh*blob*vec3(.7,1.,.6)*.9;c+=NE*pow(blob,3.)*.18*(1.+B);return c;}
vec3 w1(vec2 u){float r=length(u),a=atan(u.y,u.x);
 float rings=pow(1.-abs(fract(r*5.-T*.7)-.5)*2.,22.)*smoothstep(1.2,.1,r);
 float sweep=fract((a/6.2831)+T*.38);float sw=pow(sweep,10.)*smoothstep(1.,.05,r);
 vec2 g=abs(fract(u*9.)-.5);float grid=max(smoothstep(.485,.5,g.x),smoothstep(.485,.5,g.y))*.12;
 vec2 id=floor(u*9.);float dt2=step(.93,h(id))*smoothstep(.25,.0,length(fract(u*9.)-.5))*(.4+.6*sin(T*3.+h(id)*20.));
 vec3 c=vec3(.006,.012,.006)+NE*(rings*.55+sw*.5+grid+dt2*1.2)*(1.+B*.8);c+=NE*exp(-r*6.)*.35;return c;}
vec3 w2(vec2 u){vec3 c=vec3(.004,.006,.005);vec2 o=vec2(0.,-.62);
 for(int i=0;i<9;i++){float fi=float(i);float ang=1.5708+(fi-4.)*.17+sin(T*.9+fi*.6)*.22;vec2 d=vec2(cos(ang),sin(ang));vec2 p=u-o;
  float t=dot(p,d);float l=length(p-d*t);float beam=exp(-l*(60.+30.*sin(fi)))*step(0.,t)*exp(-t*.6);c+=mix(NE,PK,step(1.,mod(fi,3.))*.0+step(2.,mod(fi,3.)))*beam*(.7+B*1.8);}
 float y=u.y+.62;if(y<0.){float z=.2/(-y+.01);vec2 g=vec2(u.x*z,z-T*1.4);vec2 f=abs(fract(g)-.5);float ln=max(smoothstep(.47,.5,f.x),smoothstep(.47,.5,f.y));c+=NE*ln*.45*smoothstep(4.,.5,z);}
 c+=NE*exp(-length(u-o)*3.)*.45*(1.+B);c+=PK*exp(-length(u-vec2(0.,.55))*2.5)*.12;
 float sm=fb(u*2.5+vec2(T*.1,0.));c+=vec3(.12,.22,.12)*sm*sm*.35;return c;}
vec3 w3(vec2 u){vec3 c=mix(vec3(.012,.006,.02),vec3(.0,.04,.01),u.y+.5);
 for(int l=0;l<3;l++){float fl=float(l);float sc=8.+fl*7.;vec2 p=u*sc+vec2(T*(.12+fl*.08),fl*3.1);vec2 id=floor(p);vec2 f=fract(p)-.5;
  float r=h(id+fl);vec2 off=vec2(h(id*1.3),h(id*2.1))-.5;float d=length(f-off*.6);
  float tw=.5+.5*sin(T*(2.+r*4.)+r*30.);float s=exp(-d*(28.+fl*10.))*tw*step(.3,r)*smoothstep(-.7,.25,-u.y*.4+u.y);
  c+=mix(vec3(1.,.96,.86),NE,step(.86,r))*s*(1.25-fl*.25)*(1.+B*.6);}
 c+=NE*exp(-abs(u.y-.42)*5.)*.08;return c;}
vec3 w4(vec2 u){float hz=.02;vec3 c;
 if(u.y>hz){float y=u.y-hz;c=mix(vec3(1.,.48,.3),vec3(.08,.08,.2),smoothstep(0.,.6,y));c=mix(c,vec3(.02,.02,.05),smoothstep(.45,1.,y));
  float sd=length(u-vec2(-.35,hz+.12));c+=vec3(1.,.72,.42)*smoothstep(.13,.11,sd);c+=vec3(1.,.42,.25)*exp(-sd*5.)*.55;
  float sk=0.;for(int i=0;i<6;i++){float fi=float(i);sk+=step(abs(u.x-.2-fi*.09),.006+.004*h(vec2(fi)))*step(y,.03+.06*h(vec2(fi,2.)));}c=mix(c,vec3(.02),sk);
  c+=NE*step(abs(u.x-.48),.002)*step(y,.12)*(.5+.5*sin(T*6.));}
 else{float y=hz-u.y;float z=.25/(y+.02);vec2 p=vec2(u.x*z,z+T*.8);float w=fb(p*vec2(1.,.6));
  float spec=pow(w,3.)*exp(-abs(u.x+.35)*(3.+z*.3));vec3 deep=mix(vec3(.03,.08,.1),vec3(.0,.015,.03),smoothstep(0.,.6,y));
  c=deep+vec3(1.,.55,.3)*spec*2.+NE*pow(w,6.)*.12*smoothstep(.6,0.,y);}
 return c;}
vec3 w5(vec2 u){float bl=floor(u.y*24.+floor(T*8.));float g=step(.82,h(vec2(bl,floor(T*12.))))*(h(vec2(bl,1.))-.5)*.3*(1.+B);
 vec2 q=u+vec2(g,0.);float st=step(.9,fract(T*2.13))*B;
 float r=fb(q*3.+vec2(T*.3,0.)+.02),gg=fb(q*3.+vec2(T*.3,0.)),b=fb(q*3.+vec2(T*.3,0.)-.02);
 vec3 c=vec3(pow(r,4.)*2.,pow(gg,4.)*2.6,pow(b,4.)*2.)*vec3(.9,.6,1.);
 c+=PK*pow(abs(sin(q.y*40.+T*3.)),40.)*.25;c+=NE*pow(abs(sin(q.x*30.-T*5.)),60.)*.35;
 c*=.8+.2*sin(u.y*R.y*1.5);c+=vec3(.9,1.,.9)*st*.3;return c;}
vec3 w6(vec2 u){float hz=-.08;vec3 c;float rise=.1+.05*sin(T*.08);
 if(u.y>hz){float y=u.y-hz;c=mix(vec3(1.,.7,.5),vec3(.45,.72,.95),smoothstep(0.,.65,y));c=mix(c,vec3(.18,.36,.7),smoothstep(.55,1.15,y));
  float sd=length(u-vec2(.25,hz+rise));c=mix(c,vec3(1.,.97,.85),smoothstep(.15,.13,sd));c+=vec3(1.,.8,.5)*exp(-sd*4.)*.5;
  c+=vec3(1.)*smoothstep(.55,.8,fb(u*vec2(2.,6.)+vec2(T*.02,0.)))*.25*smoothstep(.1,.4,y);}
 else{float y=hz-u.y;float z=.25/(y+.02);float w=fb(vec2(u.x*z,z+T*.3)*vec2(1.,.6));
  c=mix(vec3(.55,.66,.78),vec3(.12,.24,.4),smoothstep(0.,.5,y));c+=vec3(1.,.9,.7)*pow(w,3.)*exp(-abs(u.x-.25)*(4.+z*.4))*2.;}
 c*=.82;return c;}
vec3 wm(vec2 u){vec3 c=mix(vec3(.03,.008,.05),vec3(.006,.002,.012),u.y+.5);float ang=sin(T*.35)*.55;vec2 o=vec2(0.,.7);vec2 p=u-o;vec2 d=vec2(sin(ang),-cos(ang));
 float t=dot(p,d);float w=abs(p.x*d.y-p.y*d.x);float cone=smoothstep(.09+t*.32,0.,w)*step(0.,t)*exp(-t*.9);
 float dust=pow(n(u*40.+vec2(0.,T*.6)),12.)*6.;c+=vec3(1.,.55,.95)*cone*(.55+dust)*(1.+B*.6);
 float pool=exp(-length((u-o-d*1.1)*vec2(1.,2.2))*4.);c+=vec3(.9,.4,1.)*pool*.25;c+=PK*pow(fb(u*1.5+T*.05),4.)*.18;return c;}
vec3 w7(vec2 u){float k=fb(u*1.3+T*.04);return vec3(.012)+NE*pow(k,4.)*.3+PK*pow(fb(u*2.-T*.03),5.)*.15;}
vec3 wl(vec2 u){vec2 g=u*26.;vec2 id=floor(g),f=fract(g)-.5;float r=length(id/26.);
 float v=mix(sin(r*16.-T*4.)*.5+.5,n(id*.15+vec2(T*.8,0.)),.5);v=pow(v,3.)*(1.+B*1.6);
 vec3 col=mix(PK,NE,step(.5,fract(id.x*.031+id.y*.017+T*.1)));return vec3(.008)+col*v*smoothstep(.42,.18,length(f))*1.3*smoothstep(.9,.25,abs(u.y));}
vec3 wv(vec2 u){vec3 c=vec3(.006,.008,.01);for(int i=0;i<16;i++){float fi=float(i);float y0=.5-fi*.065;
 float amp=exp(-u.x*u.x*5.)*(.13+.12*B)*(.5+.5*n(vec2(fi*3.,T*.5)));float yy=y0+amp*(n(vec2(u.x*6.+fi*7.,T*1.4+fi))*1.6-.2);
 float below=step(u.y,yy)*step(yy-.5,u.y);c=mix(c,vec3(.006,.008,.01),below);
 c+=mix(NE,vec3(.95,1.,.9),fi/16.)*smoothstep(.007,.0,abs(u.y-yy))*(.45+fi/22.);}return c;}
vec3 ws(vec2 u){vec2 g=abs(fract(u*6.)-.5);vec3 c=vec3(.006,.01,.008)+NE*max(smoothstep(.48,.5,g.x),smoothstep(.48,.5,g.y))*.07;
 c+=NE*.06*smoothstep(.02,.0,abs(length(u-vec2(.25,.1))-.22));c+=PK*.05*smoothstep(.02,.0,abs(length(u-vec2(-.35,-.15))-.18));
 float conv=.5+.5*sin(T*.45);for(int k=0;k<3;k++){float fk=float(k);vec3 col=k==0?NE:(k==1?PK:vec3(.95));
  for(int j=0;j<14;j++){float fj=float(j);float t=T*.35-fj*.05;vec2 p=vec2(sin(t*1.3+fk*2.1)*.55,cos(t*1.7+fk*1.3)*.32)*mix(1.,.12,conv);
   c+=col*exp(-length(u-p)*(70.-fj*3.))*(1.-fj/14.)*(j==0?2.2:.7);}}return c;}
vec3 wk(vec2 u){float a=atan(u.y,u.x),r=length(u);float k=6.;a=mod(a,6.2831/k);a=abs(a-3.14159/k);vec2 p=r*vec2(cos(a),sin(a));
 float v=fb(p*3.+vec2(T*.2,0.)+fb(p*2.-T*.1));vec3 c=iri(v*1.5+T*.05)*pow(v,2.)*1.1;c=mix(c,NE*v,.45)*(1.+B*.5);return c*smoothstep(1.2,.15,r)+vec3(.006);}
float sdB(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sdS(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
vec2 dancer(vec2 p,float id,float bt,float amp){float r1=h(vec2(id,1.3)),r2=h(vec2(id,2.7)),r3=h(vec2(id,4.1)),r4=h(vec2(id,5.9));
 float ph=bt+(r2-.5)*.18;float bp=fract(ph);float hit=exp(-bp*6.);float typ=floor(r1*5.);
 float jump=0.,sway=0.,lean=0.;
 if(typ<1.){jump=pow(abs(sin(ph*3.14159)),1.4)*(.12+.1*amp);}
 else if(typ<3.){jump=abs(sin(ph*3.14159))*(.04+.03*amp);sway=sin(ph*1.5708)*.04;}
 else{sway=sin(ph*1.5708+r3*3.)*.08;jump=abs(sin(ph*3.14159))*.03;lean=sin(ph*1.5708+r3*3.)*.1;}
 p.y-=jump;p.x-=sway+lean*clamp(p.y+.6,0.,2.)*.35;
 float hw=.23+.1*r3;vec2 q=p-vec2(0.,-.6);float tp=hw-.06*clamp(-q.y,0.,1.);
 float d=sdB(q,vec2(tp-.1,.85))-.1;
 d=min(d,length(p-vec2(-hw+.11,.27))-.12);d=min(d,length(p-vec2(hw-.11,.27))-.12);
 d=min(d,sdB(p-vec2(lean*.2,.44),vec2(.055,.08)));
 vec2 hp=p-vec2(lean*.35,.65-(typ<3.?hit*.035:0.));float hd=length(hp*vec2(1.,.86))-(.122+.02*r2);
 if(r4<.28)hd=min(hd,sdB(hp-vec2(0.,-.17),vec2(.12+.02*r2,.18))-.035);
 else if(r4<.45)hd=min(hd,length(hp-vec2(0.,.15))-.065);
 else if(r4<.62)hd=min(hd,sdB(hp-vec2(0.,.07),vec2(.135,.05))-.02);
 d=min(d,hd);float g=0.;vec2 sL=vec2(-hw+.08,.3),sR=vec2(hw-.08,.3);
 if(typ<1.){vec2 h1=vec2(-hw-.04+sin(ph*3.14159)*.03,1.12+.1*hit),h2=vec2(hw+.04,1.15+.1*hit);
  d=min(d,sdS(p,sL,h1)-.045);d=min(d,sdS(p,sR,h2)-.045);d=min(d,length(p-h1)-.055);d=min(d,length(p-h2)-.055);}
 else if(typ<2.){vec2 el=vec2(hw+.16,.72+.08*hit),hn=vec2(hw+.08,.98+.3*hit);
  d=min(d,sdS(p,sR,el)-.05);d=min(d,sdS(p,el,hn)-.045);d=min(d,length(p-hn)-.065);}
 else if(typ<3.){vec2 el=vec2(hw+.1,.78),hn=vec2(hw-.01,1.17);d=min(d,sdS(p,sR,el)-.05);d=min(d,sdS(p,el,hn)-.045);
  float pc=sdB(p-hn-vec2(0.,.085),vec2(.05,.085));g=exp(-max(pc,0.)*30.);d=min(d,pc);}
 else if(typ<4.){float w=sin(ph*1.5708)*.16;vec2 h1=vec2(-hw-.1+w,1.08),h2=vec2(hw+.1+w,1.08);
  d=min(d,sdS(p,sL,h1)-.045);d=min(d,sdS(p,sR,h2)-.045);}
 return vec2(d,g);}
float wh(vec2 q,float t){float s=0.;
 s+=.32*sin(dot(q,vec2(.05,-.998))*.35-t*1.85);s+=.18*sin(dot(q,vec2(.35,-.94))*.62-t*2.46+1.3);
 s+=.12*sin(dot(q,vec2(-.4,-.92))*.9-t*2.97+2.1);s+=.06*sin(dot(q,vec2(.7,-.71))*1.7-t*4.08+.7);
 s+=.035*sin(dot(q,vec2(-.8,-.6))*2.9-t*5.3+4.);return s;}
vec3 sky(float y,float az){vec3 c=mix(vec3(.06,.03,.09),vec3(.008,.01,.025),smoothstep(0.,.6,y));c+=vec3(.4,.14,.35)*exp(-abs(y)*13.)*.22;
 vec2 md=vec2(mod(az-3.04+3.14159,6.28318)-3.14159,y-.27);c+=vec3(.95,.95,1.)*smoothstep(.034,.03,length(md))+vec3(.4,.45,.7)*exp(-length(md)*8.)*.22;return c;}
vec3 wp(vec2 u){float px=1.15/R.y;vec3 rd=normalize(vec3(u*1.15,1.));float P=-.07;
 rd.yz=mat2(cos(P),-sin(P),sin(P),cos(P))*rd.yz;rd.xz=mat2(cos(Y),sin(Y),-sin(Y),cos(Y))*rd.xz;
 float a=atan(rd.x,rd.z),e=asin(clamp(rd.y,-1.,1.)),sa=abs(a);float az=a;
 vec3 sc=mix(NE,PK,.5+.5*sin(TR*.7));float flood=exp(-sa*2.);
 vec3 c=sky(e,az)+sc*flood*exp(-max(e,0.)*4.)*.14*(1.+B);
 /* ground: sand, shoreline, sea (behind you) */
 if(e<0.){float z=1.6/max(-e,.0015);float da=a-sign(a)*3.14159;vec2 g=vec2(z*sin(da),z*cos(da));
  float shore=13.+1.4*sin(TR*.42+g.x*.08)+.6*n(vec2(g.x*.15,TR*.2));
  vec3 sand=vec3(.05,.04,.035)*(1.+.25*n(g*1.7))+sc*flood*.05+vec3(.9,.6,.4)*exp(-abs(a+1.9)*3.)*.03;
  c=sand;
  float wet=smoothstep(shore-3.,shore,g.y);c=mix(c,vec3(.02,.025,.04)+vec3(.5,.55,.8)*pow(max(0.,1.-abs(da)*3.),6.)*.15,wet*.8);
  if(g.y>shore){float t=TR,fd=exp(-z*.012);vec2 q=g;float hh0=wh(q,t),ex=.08;
   vec3 nrm=normalize(vec3(-(wh(q+vec2(ex,0.),t)-hh0)/ex*fd,1.,-(wh(q+vec2(0.,ex),t)-hh0)/ex*fd));
   vec3 v=normalize(vec3(sin(da)*cos(e),sin(e),cos(da)*cos(e)));vec3 r=reflect(v,nrm);
   float fr=.02+.98*pow(1.-max(dot(nrm,-v),0.),5.);
   vec3 refl=sky(max(r.y,.0)*.9,0.);
   vec3 md=normalize(vec3(-.1,.27,1.));float sp=pow(max(dot(r,md),0.),220.)*3.+pow(max(dot(r,md),0.),20.)*.12;
   vec3 wat=mix(vec3(.004,.018,.026)+vec3(0.,.04,.04)*max(hh0,0.),refl,fr)+vec3(.95,.95,1.)*sp*fd;
   float zone=g.y-shore;float brk=smoothstep(.55,.95,sin(zone*.9+TR*1.7+n(vec2(g.x*.3,TR*.3))*2.))*exp(-zone*.12);
   float foam=brk*(.6+.4*n(g*4.+vec2(0.,TR)))+smoothstep(.6,0.,zone)*(.7+.3*n(g*6.+TR));
   wat=mix(wat,vec3(.55,.6,.68)*(.6+.4*fd),clamp(foam,0.,1.)*.75);
   c=mix(wat,sky(0.,az),1.-exp(-z*.006));}
  else c=mix(c,sky(0.,az),1.-exp(-z*.01));}
 /* stage */
 if(sa<.7&&e>-.035&&e<.4){
  if(sa<.66&&e<.36){c=vec3(.01,.01,.014)+sc*.02;
   float l1=abs(fract((a+e)*55.)-.5),l2=abs(fract((a-e)*55.)-.5);float band=step(.325,e);
   c+=vec3(.2)*band*smoothstep(.07,0.,min(l1,l2))+vec3(.3)*(smoothstep(px,0.,abs(e-.325))+smoothstep(px*1.5,0.,abs(e-.358)));
   if(sa>.62){c=vec3(.012)+vec3(.18)*smoothstep(.08,0.,abs(fract(e*55.)-.5))*.6+vec3(.18)*smoothstep(px,0.,abs(sa-.64));}
   if(sa<.3&&e>.07&&e<.29){vec2 gg=vec2(a,e)*95.;vec2 f=fract(gg)-.5;float rr=length(vec2(a,(e-.18)*1.6));
    float v=mix(sin(rr*30.-TR*5.)*.5+.5,n(floor(gg)*.2+vec2(TR,0.)),.5);v=pow(v,2.)*(1.+B*1.5);
    c=vec3(.01)+mix(PK,NE,step(.5,fract(floor(gg.x)*.03+TR*.1)))*v*smoothstep(.5,.2,length(f))*1.3;
    c+=vec3(.3)*(smoothstep(px*2.,0.,abs(sa-.3))+smoothstep(px*2.,0.,abs(e-.07))+smoothstep(px*2.,0.,abs(e-.29)));}
   if(sa>.31&&sa<.37&&e>.1&&e<.31){float row=floor((e-.1)/.017);float cv=(sa-.31-.012*sin(row*.4));
    c=vec3(.025)*(.7+.3*step(.5,fract(e*240.)))*step(.003,mod(e-.1,.017));c*=step(abs(cv-.03),.03);if(abs(cv-.03)>.03)c=vec3(.01);}
   if(sa>.42&&sa<.6&&e>.1&&e<.26){vec2 sp=vec2((sa-.51)/.09,(e-.1)/.16);vec2 dd=dancer((sp-vec2(sin(TR*.5)*.15,-.05))*vec2(1.3,1.2)*1.6,7.,BT,1.);
    float art=smoothstep(.05,-.05,dd.x);c=mix(vec3(.04,.01,.05)+PK*.15*(1.-sp.y),vec3(.95,.85,.95)*.35+PK*.3,art)*(.85+.15*sin(e*900.));
    c+=vec3(.25)*smoothstep(.04,0.,min(.98-abs(sp.x),.48-abs(sp.y-.5)));}
   c+=NE*smoothstep(.006,0.,abs(e+.002))*.7+sc*smoothstep(.04,0.,e+.03)*.12;
   vec2 ap=(vec2(a-sin(TR*.3)*.12,e)-vec2(0.,-.002))/.07;vec2 ad=dancer(ap,3.,BT,1.);c=mix(c,vec3(.005),smoothstep(.06,-.02,ad.x));
   float cone=smoothstep(.06,0.,abs(a-sin(TR*.3)*.12)-(.36-e)*.1)*step(0.,e)*.35;c+=vec3(1.,.95,.85)*cone*.35;}
  for(int i=0;i<8;i++){float fi=float(i);vec2 o=vec2((fi-3.5)*.15,.33);float ang=-1.5708+(fi-3.5)*.12+sin(TR*.8+fi*1.7)*.4;vec2 d=vec2(cos(ang),sin(ang));vec2 p=vec2(a,e)-o;
   float t=dot(p,d);float l=abs(p.x*d.y-p.y*d.x);c+=mix(vec3(1.,.95,.85),sc,.4)*exp(-l*max(120.-t*60.,35.))*step(0.,t)*exp(-t*2.5)*.35*(.7+B);
   c+=vec3(1.)*exp(-length(p)*400.)*.8;}
  float co2=B*B*smoothstep(.9,.4,abs(sa-.2)*12.)*smoothstep(.0,.15,e)*smoothstep(.32,.05,e)*n(vec2(a*40.,e*30.-TR*6.));c+=vec3(.8,.85,.9)*co2*.6;}
 for(int i=0;i<7;i++){float fi=float(i);vec2 o=vec2((fi-3.)*.18,.36);float ang=1.5708+(fi-3.)*.25+sin(TR*1.1+fi)*.35;vec2 d=vec2(cos(ang),sin(ang));vec2 p=vec2(a,e)-o;
  float t=dot(p,d);float l=abs(p.x*d.y-p.y*d.x);c+=mix(NE,PK,step(.5,fract(fi*.5)))*exp(-l*200.)*step(0.,t)*exp(-t*1.4)*(.5+B*1.2);}
 c+=sc*fb(vec2(a*3.,e*6.)+vec2(TR*.05,0.))*.06*flood*step(-.05,e);
 /* ferris wheel + beach bars */
 vec2 q=vec2(a-1.9,e-.21);float rr=length(q);float ang2=atan(q.y,q.x)+TR*.15;
 float wheel=smoothstep(.006,0.,abs(rr-.19))+smoothstep(.005,0.,abs(rr-.17))*.5;float spokes=smoothstep(.04,0.,abs(sin(ang2*8.)))*step(rr,.18)*.3;
 float lt=0.;for(int k=0;k<16;k++){float th=float(k)*.3927-TR*.15;lt+=exp(-length(q-vec2(cos(th),sin(th))*.19)*220.);}
 float legs=smoothstep(.005,0.,abs(abs(q.x)+q.y*.4))*step(q.y,0.)*step(-.23,q.y);
 c+=iri(TR*.1+ang2*.2)*(wheel*.7+spokes)+vec3(1.,.6,.8)*lt*1.6+vec3(.25)*legs;
 float ax=a+1.9;if(abs(ax)<.65&&e>-.012){if(e<.045)c=mix(c,vec3(.06,.035,.02),.85);float yy=.085-.03*cos(ax*9.7);
  c+=vec3(1.,.72,.35)*smoothstep(.007,0.,abs(e-yy))*step(.55,fract(ax*45.))*(.6+.4*sin(TR*3.+ax*20.));c+=vec3(1.,.6,.3)*exp(-abs(e-.02)*30.)*.12;}
 /* crowd: people dancing, seen from behind, 6 rows back -> front */
 float cm=1.-smoothstep(1.45,2.2,sa);
 if(cm>0.&&e<.03){vec3 cc=c;
  for(int r=0;r<6;r++){float fr=float(r);float H=.028+fr*.03+fr*fr*.011;float top=.016-fr*.03-fr*fr*.0065;float base=top-.92*H;
   if(e>top+.45*H)continue;float W=H*.6;float off=fr*.37*W+h(vec2(fr,9.))*W;float xc=(a+off)/W;float ci=floor(xc);
   float haze=(5.-fr)/5.;
   for(int k=-1;k<=1;k++){float id=ci+float(k);float jit=(h(vec2(id,fr+11.))-.5)*.45;float cx=(id+.5+jit)*W-off;
    float sc2=.85+.3*h(vec2(id,fr+21.));vec2 pp=vec2(a-cx,e-base)/(H*sc2);
    if(abs(pp.x)>1.2)continue;vec2 dd=dancer(pp,id*7.+fr*131.,BT,B);float aa=px/(H*sc2)*1.5;float cov=smoothstep(aa,-aa,dd.x);
    if(cov>0.){float lightDir=exp(-abs(a)*1.6);float rim=smoothstep(-.09,0.,dd.x)*smoothstep(-.3,1.3,pp.y);
     vec3 pc=vec3(.012,.01,.016)+sc*rim*(.25+.9*lightDir)*(1.+B*.5)+vec3(1.,.9,.95)*rim*lightDir*.08;
     pc=mix(pc,sc*.12+vec3(.02,.015,.03),haze*.55*lightDir);
     pc+=vec3(.8,.9,1.)*dd.y*1.4;cc=mix(cc,pc,cov);}
    cc+=vec3(.7,.85,1.)*dd.y*(1.-cov)*.25;}}
  c=mix(c,cc,cm);}
 return c;}
vec3 wn(vec2 u){float f=fb(u*1.4+vec2(T*.02,-T*.015))+.35*fb(u*3.-T*.01);float iso=abs(fract(f*9.)-.5);
 float ln=smoothstep(.05,.0,iso)*.5+smoothstep(.015,.0,iso);vec3 c=vec3(.006,.01,.012)+mix(vec3(.2,.5,.9),NE,smoothstep(.3,.8,f))*ln*.22;
 c+=PK*exp(-length(u-vec2(.45,.2))*3.)*.05;return c;}
`;

/** TOP: 1 when drawn over the current world, with F as the transition. Colour is premultiplied by the edge's coverage. */
const MAIN = `
vec3 tone(vec3 c){c=c/(1.+c*.35);return pow(c,vec3(.92));}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;float f=F;float pass=sin(3.14159*f);
 vec2 uz=u*(1.-.6*pass);float tw=pass*.7*length(u);uz*=mat2(cos(tw),-sin(tw),sin(tw),cos(tw));
 float m=1.;float rim=0.;
 if(TOP>.5){float nz=fb(u*3.+T*.2);float e=f*1.5-.25-(nz-.5)*.9-length(u)*.18;m=smoothstep(-.1,.1,e);rim=smoothstep(.1,.0,abs(e))*pass*1.5;}
#ifdef SPLIT
 float ab=.014*pass+.004*min(abs(V),3.);
 vec3 c=vec3(W(uz*(1.+ab)).r,W(uz).g,W(uz*(1.-ab)).b);
#else
 vec3 c=W(uz);
#endif
 c+=pass*pass*NE*.06;gl_FragColor=vec4(tone(c)*m+tone(NE*rim),m);}`;

/** @param octaves noise detail: 3 on phones, 5 on desktop */
export function worldShader(world: number, octaves: number): string {
  const split = world === SINGLE ? '' : '#define SPLIT\n';
  return WORLDS.replace('#endif\n', `#endif\n#define OCT ${octaves}\n#define W ${FUNCTIONS[world]}\n${split}`) + MAIN;
}
