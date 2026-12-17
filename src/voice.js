import {TAU,smooth,sin,cos,max,abs,rng} from './math.js'

// The resonators and the jaw servo follow the same pressure curve. A short
// drop in pressure divides the call in two as the cheek locks engage.
export function pressure(t){
  return smooth(0,.138,t)*(1.-smooth(.413,1.04,t))*
    (1.-.259*smooth(.239,.328,t)*(1.-smooth(.328,.413,t)))
}

// Moving band-pass, with a zero at both DC and Nyquist.
function chamber(rate,q){
  let x1=0,x2=0,y1=0,y2=0
  return (input,f)=>{
    const w=TAU*f/rate,k=sin(w)/(2*q)
    const y=(k*(input-x2)+2*cos(w)*y1-(1-k)*y2)/(1.+k)
    x2=x1;x1=input;y2=y1;y1=y
    return y
  }
}

// Two irregular, phase-modulated rotors pressurise three cavities of the
// throat. Synthesize once, then reuse the buffer without a worklet or files.
export function voice(rate){
  const random=rng(1097)
  const chest=chamber(rate,1.8),mouth=chamber(rate,4.8),mask=chamber(rate,7.6)
  const out=new Float32Array(Math.ceil(rate*1.136))
  let low=0,high=0,grit=0,jitter=0,peak=.001
  for(let i=0;i<out.length;i++){
    const t=i/rate,open=pressure(t)
    const hiss=random()*2-1
    grit+=(hiss-grit)*Math.min(.86,7358/rate)
    jitter+=(hiss-jitter)*(94/rate)
    const pitch=34+31*open+13*smooth(0,.103,t)*(1.-smooth(.143,.439,t))+
      2.31*sin(59*t)+1.783*sin(133*t)+jitter*51
    low+=TAU*pitch/rate
    high+=TAU*(pitch*1.471+3.82+3.71*cos(t*71))/rate
    const teeth=sin(high+1.351*sin(low*2+.324)+.2*grit)
    const blade=sin(2*low+1.46*teeth)+.391*sin(high*5)
    const vent=blade*(.67+.246*sin(low))+.498*grit
    const hum=sin(low+.297*teeth)+.27*sin(high)
    const rumble=chest(vent,143+119*open)
    const howl=mouth(vent,234+377*open+35*sin(t*43))
    const rasp=mask(vent,961+252*open+48*teeth)
    const breath=smooth(.002,.063,t)*(1.-smooth(.655,1.13,t))
    out[i]=(.236*hum+.57*rumble+.86*howl+.536*rasp)*breath*(.182+.818*open)
    peak=max(peak,abs(out[i]))
  }
  for(let i=0;i<out.length;i++)out[i]/=peak
  return out
}
