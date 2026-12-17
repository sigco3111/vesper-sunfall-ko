"""Check MP4 display times, stereo packet identity and decoded picture motion."""
from pathlib import Path
from datetime import datetime
import argparse, hashlib, json, struct, subprocess as sp, sys
import imageio_ffmpeg
import numpy as np
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
W,H=160,90
def u32(data,start):
    return struct.unpack_from('>I',data,start)[0]
def boxes(raw):
    at=0
    while at+8<=len(raw):
        size,name=struct.unpack_from('>I4s',raw,at)
        if size<8 or at+size>len(raw):raise ValueError((name,size,at))
        yield name,raw[at+8:at+size]
        at+=size
def follow(raw,*path):
    for name in path:
        raw=next(data for k,data in boxes(raw) if k==name)
    return raw
def table(raw,signed=False):
    n=u32(raw,4)
    return np.asarray([pair for pair in struct.iter_unpack('>Ii' if signed else '>II',raw[8:8+8*n])],dtype='int64')
def samples(file,frames,w,h):
    with open(file,'rb') as stream:
        while True:
            n,tag=struct.unpack('>I4s',stream.read(8))
            if tag==b'moov':
                movie=stream.read(n-8)
                break
            if tag==b'mdat':raise ValueError('Fast start missing')
            stream.seek(n-8,1)
    tracks=[v for k,v in boxes(movie) if k==b'trak']
    assert len(tracks)==2
    output={}
    for track in tracks:
        m=follow(track,b'mdia')
        info=follow(m,b'mdhd')
        assert info[0]==0
        scale=u32(info,12)
        st=follow(m,b'minf',b'stbl')
        stts=table(follow(st,b'stts'))
        desc=follow(st,b'stsd')
        fmt,fmtdata=next(boxes(desc[8:]))
        count=int(stts[:,0].sum())
        ticks=int(np.dot(stts[:,0],stts[:,1]))
        if fmt==b'avc1':
            ww,hh=struct.unpack_from('>HH',fmtdata,24)
            assert (ww,hh)==(w,h),(ww,hh,w,h)
            assert count==frames,(file,count,frames)
            assert len(stts)==1 and stts[0][1]*60==scale,(scale,stts)
            # Decode order may contain B pictures. Display order must have
            # exactly one picture every 1/60 second, including the last one.
            dts=np.arange(count)*int(stts[0][1])
            ctts=next((v for k,v in boxes(st) if k==b'ctts'),None)
            if ctts is not None:
                shifts=table(ctts,ctts[0]==1)
                dts+=np.repeat(shifts[:,1],shifts[:,0])
            pts=np.sort(dts)
            assert np.all(np.diff(pts)==scale//60)
            keys=follow(st,b'stss')
            output['video']={'frames':count,'seconds':ticks/scale,'fps':60,'pixels':[ww,hh],'keyframes':u32(keys,4)}
        elif fmt==b'mp4a':
            channels=struct.unpack_from('>H',fmtdata,16)[0]
            assert channels==2 and scale==48000
            # Include the short AAC encoder priming in the raw sample clock.
            assert 0<=ticks-frames*800<=2048,(ticks,frames,scale)
            output['audio']={'packets':count,'layout':'stereo','rate':scale,'priming':int(ticks-frames*800)}
        else:raise ValueError(fmt)
    aac=sp.check_output([ffmpeg,'-v','error','-xerror','-i',str(file),'-vn','-c:a','copy','-f','adts','-'])
    output['audio']['sha256']=hashlib.sha256(aac).hexdigest()
    return output
def decoded(file,frames):
    command=[ffmpeg,'-v','error','-xerror','-threads','8','-i',str(file),
        '-an','-vf',f'scale={W}:{H}:flags=area:in_color_matrix=bt709:in_range=limited:out_range=full,format=rgb24',
        '-fps_mode','passthrough','-f','rawvideo','-']
    with sp.Popen(command,stdout=sp.PIPE) as proc:
        pictures=np.empty((frames,H,W,3),'u1')
        for first in range(0,frames,120):
            span=pictures[first:first+120]
            read=proc.stdout.readinto(span)
            if span.nbytes!=read:raise ValueError((file,first,len(span),read))
            if first%960==0:print('Decoded through',first+len(span),'of',frames,flush=True)
        assert not proc.stdout.read(1)
        assert proc.wait()==0
    return pictures
def measure(pic):
    N=len(pic)
    luma=np.zeros(N)
    differences=np.zeros(N-1)
    clipped=np.zeros(N)
    for i in range(0,N,120):
        x=pic[i:i+120].astype('f')
        y=x[:,:,:,0]*.2126+x[:,:,:,1]*.7152+x[:,:,:,2]*.0722
        luma[i:i+len(y)]=np.mean(y,axis=(1,2))
        clipped[i:i+len(y)]=np.mean(y>251,axis=(1,2))
        prev=pic[max(0,i-1):i+len(y)-1]
        differences[max(0,i-1):i+len(y)-1]=np.mean(abs(x[0 if i else 1:]-prev),axis=(1,2,3))
    assert np.min(luma)>5 and np.max(luma)<239
    assert np.min(differences)>0,'Adjacent duplicate frame'
    strongest=[]
    for j in differences.argsort()[::-1]:
        stamp=(j+1)/60
        if all(abs(stamp-t)>.53 for t,_ in strongest):strongest.append([round(float(stamp),3),round(float(differences[j]),3)])
        if len(strongest)>=12:break
    return dict(luma=np.round(np.percentile(luma,[0,10,50,90,100]),3).tolist(),
       white=np.round(np.percentile(clipped,[50,98,100]),5).tolist(),
       change=np.round(np.percentile(differences,[0,5,50,95,100]),4).tolist(),strongest=strongest)
def match(a,b):
    assert a.shape==b.shape
    err=[]
    for i in range(0,len(a),120):
        d=a[i:i+120].astype('f')-b[i:i+120]
        err.extend(np.mean(np.abs(d),axis=(1,2,3)))
    mae=np.round(np.percentile(err,[0,50,95,100]),4).tolist()
    if mae[-1]>14:raise ValueError(('Different frames at',np.argmax(err),mae))
    return {'meanAbsoluteError':mae,'largestAt':round(float(np.argmax(err)/60),4)}
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--prefix',default='Vesper-OneTake')
    parser.add_argument('--proof',action='store_true')
    parser.add_argument('--preview',action='store_true')
    parser.add_argument('--only',choices=['master','share','both'],default='both')
    a=parser.parse_args()
    files=[a.prefix+'-4K.mp4',a.prefix+'-Share.mp4']
    frames=4800
    if a.proof:files=['artifacts/master-check.mp4','artifacts/share-check.mp4'];frames=32
    if a.preview:files=['artifacts/Vesper-Opening-Preview.mp4']*2;frames=1050;a.only='share'
    rows=[]
    previous=None
    for idx,file in enumerate(files):
        if a.only!=('master','share')[idx] and a.only!='both':continue
        print('Checking',file,flush=True)
        w,h=(3840,2160) if idx==0 else (1920,1080)
        track=samples(file,frames,w,h)
        print(track,flush=True)
        pix=decoded(file,frames)
        q=measure(pix)
        item=dict(path=file,bytes=Path(file).stat().st_size,**track,**q)
        if previous is not None:
            if a.only=='both':assert rows[0]['audio']['sha256']==track['audio']['sha256']
            item.update(match(previous,pix))
        print(json.dumps(item),flush=True)
        out=Path('artifacts')/(Path(file).stem+'-validation.json')
        out.write_text(json.dumps(item,indent=2))
        if a.only=='master':np.save('artifacts/printref.npy',pix)
        if a.only=='share' and not a.preview and not a.proof and Path('artifacts/printref.npy').exists():
            reference=json.loads((Path('artifacts')/(Path(files[0]).stem+'-validation.json')).read_text())
            assert reference['audio']['sha256']==track['audio']['sha256']
            delta=match(np.load('artifacts/printref.npy'),pix)
            print('Match to 4K:',delta,flush=True)
            item.update(delta)
            out.write_text(json.dumps(item,indent=2))
        rows.append(item)
        previous=pix

if __name__=='__main__':main()
