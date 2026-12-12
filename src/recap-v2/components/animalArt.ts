// The four spirit animals of the Festival ID, drawn in docs/reference/recap-please-prototype.html (PARTS, avSvg).
import type { Animal } from '../types';

const star=(cx:number,cy:number,ro:number,ri:number,n:number)=>{let d='';for(let i=0;i<n*2;i++){const r=i%2?ri:ro,a=Math.PI*i/n-Math.PI/2;d+=(i?'L':'M')+(cx+r*Math.cos(a)).toFixed(1)+' '+(cy+r*Math.sin(a)).toFixed(1);}return d+'Z';};
const MZ=(o:string)=>`fill="url(#mz${o})"`;
type Parts={aura:string;head:string;pre?:(u:string)=>string;extra:(u:string)=>string;eyes:string;nose:string;bolt:string};
const PARTS:Record<Animal,Parts>={
 Wolf:{aura:star(50,50,49,38,12),
  head:"M22 8 L37 33 Q50 27 63 33 L78 8 L83 40 L91 49 L85 52 L90 59 L82 62 L84 68 L66 73 L58 89 Q50 95 42 89 L34 73 L16 68 L18 62 L10 59 L15 52 L9 49 L17 40 Z",
  extra:u=>`<path d="M26 17 L35 33 L29 35 Z M74 17 L65 33 L71 35 Z" fill="#2f5c3e"/><path d="M17 50 Q26 56 36 60 L34 72 Q23 70 15 62 Z M83 50 Q74 56 64 60 L66 72 Q77 70 85 62 Z" ${MZ(u)} opacity=".45"/><path d="M41 58 Q50 54 59 58 L58 84 Q50 90 42 84 Z" ${MZ(u)} opacity=".9"/><path d="M43 30 Q50 26 57 30 L55 53 Q50 58 45 53 Z" fill="#030604" opacity=".85"/><path d="M29 44 Q37 39 46 45 M71 44 Q63 39 54 45" stroke="#030604" stroke-width="2.4" fill="none"/>`,
  eyes:"M31 48 Q37 43 45 49 Q38 53 31 48 Z M69 48 Q63 43 55 49 Q62 53 69 48 Z",
  nose:"M44 82 Q50 78 56 82 Q56 87 50 88 Q44 87 44 82 Z",bolt:"M31 48 L23 45 L27 44 L15 38 M69 48 L77 45 L73 44 L85 38"},
 Lion:{aura:star(50,52,50,40,14),
  head:"M32 30 Q50 22 68 30 L74 56 Q70 78 50 88 Q30 78 26 56 Z",
  pre:u=>`<g filter="url(#hr${u})"><path d="${star(50,54,47,37,26)}" fill="#0c1a12"/><path d="${star(50,54,44,32,22)}" fill="url(#hd${u})" transform="rotate(7 50 54)"/><path d="${star(50,54,47,37,26)}" fill="none" stroke="#62ff3b" stroke-width="1.2" opacity=".8"/></g><circle cx="33" cy="29" r="6" fill="#16291e"/><circle cx="67" cy="29" r="6" fill="#16291e"/>`,
  extra:u=>`<path d="M39 60 Q50 55 61 60 Q63 77 50 83 Q37 77 39 60 Z" ${MZ(u)} opacity=".9"/><path d="M45 30 Q50 28 55 30 L53 48 Q50 51 47 48 Z" fill="#030604" opacity=".7"/><path d="M31 45 Q39 40 47 46 M69 45 Q61 40 53 46" stroke="#030604" stroke-width="2.2" fill="none"/>`,
  eyes:"M33 49 Q39 45 46 50 Q39 53 33 49 Z M67 49 Q61 45 54 50 Q61 53 67 49 Z",
  nose:"M44 62 Q50 60 56 62 L50 69 Z",bolt:"M33 49 L25 46 L29 45 L18 40 M67 49 L75 46 L71 45 L82 40"},
 Tiger:{aura:star(50,52,49,39,13),
  head:"M20 46 Q20 18 50 18 Q80 18 80 46 L78 64 Q70 84 50 88 Q30 84 22 64 Z",
  pre:u=>`<path d="M24 32 Q18 10 38 20 Z M76 32 Q82 10 62 20 Z" fill="url(#hd${u})"/><path d="M26 28 Q23 16 34 21 Z M74 28 Q77 16 66 21 Z" fill="#2f5c3e"/>`,
  extra:u=>`<path d="M22 56 Q34 60 42 66 Q38 82 50 86 Q30 84 22 64 Z M78 56 Q66 60 58 66 Q62 82 50 86 Q70 84 78 64 Z" ${MZ(u)} opacity=".75"/><path d="M44 58 Q50 55 56 58 L55 74 Q50 78 45 74 Z" ${MZ(u)}/><path d="M50 20 L47 31 L53 31 Z M40 22 L45 33 L41 34 Z M60 22 L55 33 L59 34 Z M21 44 L34 48 L22 50 Z M22 55 L35 57 L23 59 Z M79 44 L66 48 L78 50 Z M78 55 L65 57 L77 59 Z M32 33 L40 40 L33 39 Z M68 33 L60 40 L67 39 Z" fill="#030604"/>`,
  eyes:"M33 46 Q39 41 46 47 Q39 51 33 46 Z M67 46 Q61 41 54 47 Q61 51 67 46 Z",
  nose:"M45 61 Q50 59 55 61 L50 67 Z",bolt:"M33 46 L25 43 L29 42 L17 36 M67 46 L75 43 L71 42 L83 36"},
 Cheetah:{aura:star(50,52,48,38,12),
  head:"M28 32 Q50 14 72 32 L75 56 Q68 80 50 88 Q32 80 25 56 Z",
  pre:u=>`<path d="M30 33 Q25 17 42 22 Z M70 33 Q75 17 58 22 Z" fill="url(#hd${u})"/>`,
  extra:u=>`<path d="M43 61 Q50 57 57 61 L56 78 Q50 84 44 78 Z" ${MZ(u)}/><path d="M38 52 Q35 66 42 78 L44.5 77 Q38.5 66 41 53 Z M62 52 Q65 66 58 78 L55.5 77 Q61.5 66 59 53 Z" fill="#030604"/>${[[40,34],[50,29],[60,34],[33,44],[67,44],[45,40],[55,40],[29,54],[71,54]].map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="2.1" fill="#030604"/>`).join('')}`,
  eyes:"M35 48 Q41 44 47 49 Q41 52 35 48 Z M65 48 Q59 44 53 49 Q59 52 65 48 Z",
  nose:"M45 66 Q50 64 55 66 L50 71 Z",bolt:"M35 48 L27 45 L31 44 L19 38 M65 48 L73 45 L69 44 L81 38"}};
let avN=0;

/** Our own line art, no outside images. Every drawing gets its own ids, so that two on a page don't share filters. */
export const animalSvg=(a:Animal,still=false):string=>{const P=PARTS[a],u='a'+(++avN);const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>
<radialGradient id="bg${u}" cx="50%" cy="45%" r="62%"><stop offset="0" stop-color="#0d2a12"/><stop offset="1" stop-color="#010402"/></radialGradient>
<filter id="fl${u}" x="-25%" y="-25%" width="150%" height="150%"><feTurbulence type="fractalNoise" baseFrequency=".035 .1" numOctaves="2" seed="3"><animate attributeName="baseFrequency" dur="5s" values=".035 .1;.045 .13;.035 .1" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="16"/><feGaussianBlur stdDeviation="1.4"/></filter>
<filter id="gl${u}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="fur${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".45 .05" numOctaves="3" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .7 0 0 0 0 .9 0 0 0 0 .75 0 0 0 1 -.5"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="hr${u}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".14" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
<radialGradient id="sh${u}" cx="50%" cy="38%" r="60%"><stop offset="0" stop-color="#cfe9d8" stop-opacity=".28"/><stop offset=".45" stop-color="#cfe9d8" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<linearGradient id="hd${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25432f"/><stop offset=".55" stop-color="#0d1a12"/><stop offset="1" stop-color="#050a07"/></linearGradient>
<linearGradient id="mz${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f9e8c"/><stop offset="1" stop-color="#e6f3ea"/></linearGradient>
<radialGradient id="ey${u}"><stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#e6ffdc"/><stop offset="1" stop-color="#62ff3b"/></radialGradient></defs>
<rect width="100" height="100" fill="url(#bg${u})"/>
<g filter="url(#fl${u})"><path d="${P.aura}" fill="#62ff3b" opacity=".5"/><path d="${P.aura}" fill="#d9ffcc" opacity=".25" transform="translate(50 52) scale(.82) translate(-50 -52)"/></g>
${P.pre?.(u)??''}
<g filter="url(#hr${u})"><path d="${P.head}" fill="url(#hd${u})"/></g><path d="${P.head}" fill="#000" filter="url(#fur${u})" opacity=".45"/><path d="${P.head}" fill="url(#sh${u})"/>
${P.extra(u)}
<path d="${P.head}" fill="none" stroke="#62ff3b" stroke-width="1.1" opacity=".75" filter="url(#gl${u})"/>
<g filter="url(#gl${u})"><path d="${P.bolt}" fill="none" stroke="#c8ffb0" stroke-width=".9" stroke-linejoin="round"><animate attributeName="opacity" dur="1.6s" values="1;.35;1;.8;1" repeatCount="indefinite"/></path><path d="${P.eyes}" fill="url(#ey${u})"/></g>
<path d="${P.nose}" fill="#030403"/><ellipse cx="48" cy="${P.nose.includes('82')?82:63}" rx="1.6" ry=".9" fill="#ffffff" opacity=".5"/></svg>`;return still?svg.replace(/<animate[^>]*\/>/g,''):svg;};
