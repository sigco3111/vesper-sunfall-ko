"""Small stereo sampler for the Vesper film. Common music clock: 96 BPM."""
from fractions import Fraction
from pathlib import Path
from functools import lru_cache
import json
import warnings
import numpy as np
from scipy import signal
from scipy.io import wavfile

warnings.filterwarnings('ignore',category=wavfile.WavFileWarning)
rate = 48000
beat = 60 / 96
length = 80 * rate
root = Path('artifacts/chamber')
render = Path('artifacts/orchestra')
render.mkdir(exist_ok=True)
scale = dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def key(n):
    if isinstance(n,str):
        return scale[n[0]] + 12*(1+int(n[-1]))+n.count('#')-n.count('b')
    return n
def freq(n):
    return 440*2**((key(n)-69)/12)
def ramp(count):
    t=np.linspace(0.,1.,count,dtype=np.float32)
    return t*t*(3-2*t)
def width(y,pan=0,spread=1):
    if y.ndim==1:y=np.repeat(y[:,None],2,axis=1)
    m=.5*(y[:,0]+y[:,1])
    s=.5*(y[:,0]-y[:,1])*spread
    pan=np.clip(pan,-1,1)
    return np.column_stack(((m+s)*np.sqrt(1-pan),(m-s)*np.sqrt(1+pan))).astype('f')
def trim(y,front,back):
    y=y.copy()
    if front>0:
        n=min(len(y),max(1,int(front*rate)))
        y[:n]*=ramp(n).reshape((n,)+(1,)*(y.ndim-1))
    if back>0:
        n=min(len(y),max(1,int(back*rate)))
        y[-n:]*=ramp(n)[::-1].reshape((n,)+(1,)*(y.ndim-1))
    return y
def put(out,offset,src,gain=1.):
    i=int(round(rate*offset))
    j=min(i+len(src),len(out))
    if i<len(out) and j>max(i,0):
        out[max(i,0):j]+=src[max(-i,0):(j-i)]*gain
def empty():
    return np.zeros((length,2),dtype='f')
def rms(y):
    return np.sqrt(np.mean(y*y))
def log(v):
    return 20*np.log10(np.maximum(v,1e-8))
def eq(a,cutlo=0,cuthi=0,order=2):
    for kind,f in (('highpass',cutlo),('lowpass',cuthi)):
        if f:
            sos=signal.butter(order,f,btype=kind,fs=rate,output='sos').astype('f')
            a=signal.sosfilt(sos,a,axis=0)
    return a
def export(name,data):
    wavfile.write('artifacts/'+name+'.wav',rate,np.asarray(data,dtype=np.float32))
    mono=signal.resample_poly(data.mean(axis=1),1,3)
    (np.clip(mono,-1,1)*32767).astype('<i2').tofile('artifacts/'+name+'.pcm')
def report(name,data):
    power=data.reshape(-1,rate*5,2)
    frames=np.sqrt(np.mean(power**2,axis=(1,2)))
    print('%15s peak %5.1f rms %5.1f '%(name,log(abs(data).max()),log(rms(data)))+' '.join('%3d'%round(x) for x in log(frames)),flush=True)
# part, section, left/right placement, effective onset, release (seconds), width
seats={
 'piano':('keys',-.06,.006,.38,1.0), 'harp':('keys',.28,.007,.36,.91),
 'bell':('keys',-.28,.002,.76,.94), 'flute':('wind',.14,.064,.21,.77),
 'cello':('strings',.24,.068,.164,.94), 'celloP':('strings',.31,.265,.58,.97),
 'viola':('strings',.07,.109,.227,.96), 'violins':('strings',-.31,.175,.229,1.03),
 'violinsP':('strings',-.24,.571,.54,1.04), 'bass':('strings',.085,.073,.251,.77),
 'celloS':('ostinato',.28,.025,.224,.95), 'violinsS':('ostinato',-.32,.044,.158,.97),
 'horn':('brass',-.18,.048,.208,.82),'hornP':('brass',-.11,.048,.267,.74),
 'brass':('brass',.14,.054,.22,.75)
}
library={}
for row in json.loads((root/'tuning.json').read_text()):
    part=row['key']
    if 'keynote' in row:
        # VSCO 2 uses C3 for middle C in its string and wind recordings.
        # In particular, low brass often has a stronger second harmonic.
        n=key(row['keynote'])+(0 if part in ('piano','harp') else 12)
    else:
        n=0
    library.setdefault(part,{})[n]=row

@lru_cache(maxsize=52)
def recorded(part,n):
    row=library[part][n]
    sr,s=wavfile.read(row['file'])
    y=s.astype('f')/(2.**(s.dtype.itemsize*8-1))
    if y.ndim<2:y=np.column_stack((y,y))
    preroll=.025 if part!='violinsP' else .11
    offset=max(0,round(sr*(row['start']-preroll)))
    y=y[offset:]
    if len(y)>sr*14:y=y[:sr*14]
    # Tame extreme channel imbalance while preserving the recorded stage.
    amp=np.sqrt(np.mean(y**2,axis=0))
    y*=(amp.mean()/np.maximum(amp,1e-6))**.65
    return y,sr,row['start']-offset/sr
@lru_cache(maxsize=70)
def transposed(part,n,delta):
    y,sr,slate=recorded(part,n)
    factor=2**(delta/1200)
    res=Fraction(float(rate/(sr*factor))).limit_denominator(422)
    z=signal.resample_poly(y,res.numerator,res.denominator,axis=0,window=('kaiser',7.8)).astype('f')
    return z,slate/factor
def strength(y):
    block=2400
    if len(y)<block:return max(1e-6,rms(y))
    ave=np.sqrt(np.mean(y[:len(y)//block*block].reshape(-1,block,2)**2,axis=(1,2)))
    return .79*ave.max()+.21*np.percentile(ave,75)+1e-6
class Stage:
    def __init__(self):
        self.rng=np.random.default_rng(321911)
        self.buses={}
        self.parts={}
        self.short=0
    def mix(self,bus,start,y,gain=1):
        if bus not in self.buses:self.buses[bus]=empty()
        put(self.buses[bus],start,y,gain)
    def note(self,part,at,pitch,duration,vol,pan=None,attack=None,tail=None,alt=0,detune=0,
             late=0,bus=None,rise=0,speed=1,width_factor=1,reverse=False,soften=0):
        if vol<=0 or duration<=0:return
        self.parts[part]=self.parts.get(part,0)+1
        pitched=part in seats
        group,home,advance,fade,wide=seats.get(part,('drums',0.,.004,.262,.93))
        stacc=part.endswith('S') or not pitched
        touch=part in ('harp','bell','piano')
        release=fade if tail is None else tail
        duration=duration*beat
        onset=advance if attack is None else attack
        if not touch and not stacc:
            # Short figures borrow a short portion of the bow's attack.
            advance=min(.63*duration,advance)
        a=key(pitch) if pitched else 0
        near=sorted(library[part].keys(), key=lambda n:abs(n-a)+.04*(n<a))
        n=near[0]
        if alt and len(near)>1 and abs(near[1]-a)<=(6 if part!='flute' else 5):
            n=near[1]
        cents=library[part][n].get('cents',0)
        delta=int(round((a-n)*100+detune-cents*.88+1200*np.log2(speed)))
        w,slate=transposed(part,n,delta)
        # Keep the actual attack for percussion and piano. Use the resonant
        # core of the sample for brass and bow legato joins.
        lead=advance+slate
        cut=0
        if pitched and not stacc and not touch:
            focus=library[part][n]['early']-library[part][n]['start']
            goal=min(max(.0,focus-.20),.5) if part.endswith('P') else min(.17,max(0.,focus-.19))
            cut=int(goal*rate)
            lead=max(.024,lead-min(slate,goal))
        samples=int(rate*(duration+lead+release))
        if reverse:
            fragment=w[:int(duration*rate)][::-1]
            fragment=trim(fragment,.51*duration,.014)
            start=at*beat-duration+late
        else:
            if len(w)-cut<samples-rate*.16 and pitched and not (stacc or touch):
                self.short+=1
            fragment=w[cut:cut+samples]
            if attack is None:
                attack=.002 if stacc or touch else min(.43*duration,max(.023,onset*.86))
            fragment=trim(fragment,attack,release)
            start=at*beat+late-lead
        if len(fragment)<12:raise ValueError((part,pitch,duration))
        if soften:
            fragment=eq(fragment,cuthi=soften)
        if rise!=0:
            # A signed level slope over one bow. Positive swells to the note end.
            env=ramp(len(fragment))
            if rise<0:env=env[::-1]
            fragment*=(1-(1-env)*abs(rise))[:,None]
        amp=strength(fragment)
        placement=home if pan is None else pan
        fragment=width(fragment,placement,wide*width_factor)
        self.mix(bus or group,start,fragment,vol*.001/amp)
    def save(self):
        print('Scored',sum(self.parts.values()),self.parts,'shortened releases',self.short)
        for name,data in self.buses.items():
            report(name,data)
            np.save(render/(name+'.npy'),data)
