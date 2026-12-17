"""Check the overlap between consecutive renders of one simulation timeline."""
from pathlib import Path
import argparse, json, hashlib, subprocess as sp
import imageio_ffmpeg
import numpy as np

ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
root=Path('artifacts')

def extract(file,at,n,fullsize=False):
    # Only seek to full seconds so demuxer millisecond rounding cannot
    # select the previous frame. Select the rest by decoded frame number.
    w,h=(3840,2160) if fullsize else (640,360)
    start=at//60 if file.stem=='sunfall' else 0
    skip=at-60*start
    command=[ffmpeg,'-nostdin','-loglevel','error','-xerror','-threads','5']
    if start:command+=['-ss',str(start)]
    chain='trim=start_frame='+str(skip)+':end_frame='+str(skip+n)+',vflip'
    if not fullsize:chain+=',scale=640:360:flags=area'
    command+=['-i',str(file),'-vf',chain+',format=rgb24','-frames:v',str(n),
              '-fps_mode','passthrough','-f','rawvideo','-']
    payload=sp.check_output(command)
    if len(payload)!=n*h*w*3:raise ValueError('Unexpected frame count for '+str(file))
    return np.frombuffer(payload,dtype='u1').reshape(n,h,w,3)

def mad(a,b):
    return float(np.mean(np.abs(a.astype(np.int16)-b)))

def sha(path,n=1048576):
    with path.open('rb') as f:return hashlib.sha256(f.read(n)).hexdigest()

def check(first,second,quick=False):
    pause=json.loads((root/(first+'-paused.json')).read_text())
    resumed=json.loads((root/(second+'-progress.json')).read_text())
    left=root/(first+'.mkv')
    right=root/(second+'.mkv')
    offset=pause['framesWritten']
    number=offset-resumed['first']
    assert offset==3408 and number>=60 and resumed['count']-number==4800-offset
    assert (resumed['w'],resumed['h'])==(3840,2160)
    assert resumed['index']>=number+40,'Wait for the encoder delay and the continuation'
    a=extract(left,offset-number,number)
    b=extract(right,0,number+4)
    matching=np.array([mad(v,b[i]) for i,v in enumerate(a)])
    changes=np.array([mad(v,b[i+1]) for i,v in enumerate(b[:-1])])
    temporal=np.array([mad(v,b[i+1]) for i,v in enumerate(a)])
    shifts={j:float(np.mean([mad(a[i],b[i+j]) for i in range(number-60,number-1)])) for j in range(-3,4)}
    first_step=mad(a[-1],b[number])
    next_step=changes[number-1]
    mean=float(np.mean(matching[-60:]))
    signed=np.mean(a[-1].astype('f')-b[number-1],axis=(0,1))
    result={'previous':first,'continuation':second,'firstLength':offset,
            'discard':number,'firstNewFrame':offset,'total':offset+resumed['count']-number,
            'correspondence':shifts,'pairs':number,'last60MAE':mean,
            'last60Max':float(matching[-60:].max()),'sameRGBMeanDelta':signed.tolist(),
            'firstFrameStep':first_step,'uninterruptedStep':next_step,
            'motionToDifference':float(np.mean(temporal[-60:])/max(mean,.00001)),
            'lastPairOffset':int(np.argmin([mad(a[-1],b[number+j-1]) for j in range(-3,4)]))-3,
            'originalBytes':left.stat().st_size,'continuationPrefixHash':sha(right)}
    if not quick:
        final=extract(left,offset-1,1,True)[0]
        current=extract(right,number-1,2,True)
        result['fullSizeSameFrameMAE']=mad(final,current[0])
        result['fullSizeStep']=mad(final,current[1])
        result['fullSizeExpectedStep']=mad(current[0],current[1])
    print(json.dumps(result,indent=2),flush=True)
    if (min(shifts,key=shifts.get)!=0 or result['lastPairOffset']!=0 or mean>1.4 or
        result['motionToDifference']<4. or np.max(abs(signed))>.7 or abs(first_step-next_step)>.9 or
        result.get('fullSizeSameFrameMAE',0)>3.):
        raise ValueError('Inspect the motion and exposure before export.')
    if not quick:
        result['matched']=True
        (root/(second+'-overlap.json')).write_text(json.dumps(result,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('first',nargs='?',default='sunfall')
    parser.add_argument('second',nargs='?',default='completion')
    parser.add_argument('--quick',action='store_true')
    opt=parser.parse_args()
    check(opt.first,opt.second,opt.quick)
