"""Estimate tuning and leading silence once, before arranging the score."""
import json, warnings
from pathlib import Path
from scipy.io import wavfile
from scipy import signal
import numpy as np
warnings.filterwarnings('ignore', category=wavfile.WavFileWarning)
root = Path('artifacts/chamber')
names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
def analyse(item):
    sr, raw = wavfile.read(item['file'])
    x = raw.astype('f') / (2.**(raw.dtype.itemsize*8-1))
    mono = x.mean(axis=1) if len(x.shape) > 1 else x
    levels = np.sqrt(np.mean(mono[:(len(mono)//441)*441].reshape(-1,441)**2,axis=1))
    peak = np.max(np.abs(x))
    start = np.where(levels>.09*max(levels))[0][0]*.01
    early = np.where(levels>.39*max(levels))[0][0]*.01
    out = {**item,'start':float(round(start,3)),'early':float(round(early,3)),'peak':float(peak),'rms':float(max(levels))}
    if item.get('keynote'):
        note = item['keynote']
        k = names.index(note[:-1])
        # Score convention is MIDI 60 for middle C. Check the sample's octave
        # from energy across actual harmonics, allowing for nonuniform names.
        center=round(sr*(start+.024))
        a=mono[center:center+sr*2]
        amp=np.abs(np.fft.rfft(a*np.hanning(len(a)),n=sr*4))
        peaks=signal.find_peaks(amp,height=amp.max()*.041,distance=25)[0]
        candidates=[]
        for octave in range(-1,10):
            n=12*octave+k
            hz=440*2.**((n-69)/12)
            harmonics=hz*np.arange(1,10)
            cents=1200*np.log2(peaks[:,None]/4/harmonics[None,:])
            score=amp[peaks,None]**.81*np.exp(-.5*(cents/28)**2)/np.arange(1,10)**.72
            p=score.sum()
            offset=np.sum(score*cents)/max(p,1e-9)
            candidates.append((p,n,offset))
        _,pitch,offset=max(candidates)
        out.update(midi=int(pitch),cents=float(round(offset,2)))
    return out
if __name__=='__main__':
    group={}
    notes=[]
    for item in json.loads((root/'players.json').read_text()):
        info=analyse(item)
        notes.append(info)
        if 'midi' in info:
            group.setdefault(item['key'],[]).append('%s=%d%+d'%(item['keynote'],info['midi'],round(info['cents'])))
        else:
            print(item['key'],info['start'],info['early'],round(info['rms'],2),round(info['peak'],2))
    for k,v in group.items():print(k,' '.join(v))
    (root/'tuning.json').write_text(json.dumps(notes,indent=2))
