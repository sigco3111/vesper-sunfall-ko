"""Make both 60 Hz AVC deliverables directly from the same RGB movie.

The first encoding pass may follow the growing Matroska stream. It checks
the writer's finish report before closing the pipe. A checkpointed take
uses the original frames and only the new frames of a matched resumption.
"""
import argparse, json, time, shutil, subprocess as sp
from pathlib import Path
import imageio_ffmpeg

ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
parser=argparse.ArgumentParser()
parser.add_argument('take',nargs='?',default='sunfall')
parser.add_argument('mode',nargs='?',choices=['proof','first','share','both'],default='both')
parser.add_argument('--live',action='store_true')
parser.add_argument('--previous',help='Camera original preceding this uninterrupted frame range')
parser.add_argument('--audio',default='concert')
parser.add_argument('--crf',default='15.5')
parser.add_argument('--prefix',default='Vesper-OneTake')
opt=parser.parse_args()
folder=Path('artifacts')
full=folder/(opt.take+'.mkv')
audio=folder/(opt.audio+'.wav')
progress=folder/(opt.take+'-progress.json')
report=folder/(opt.take+'-take.json')
proof=opt.mode=='proof'
master=Path('artifacts/master-check.mp4' if proof else opt.prefix+'-4K.mp4')
share=Path('artifacts/share-check.mp4' if proof else opt.prefix+'-Share.mp4')
log=folder/(opt.take+'-avc')
count=32 if proof else 4800
duration=str(count/60)
start=4800-count
mark=max(4572,start)
delay=mark-start
resume=None
if opt.previous:
    if proof:raise ValueError('A partial test cannot be delivered as the full camera take')
    resume=json.loads((folder/(opt.take+'-overlap.json')).read_text())
    old=folder/(opt.previous+'.mkv')
    if (not resume.get('matched') or resume['previous']!=opt.previous or
        resume['continuation']!=opt.take or resume['total']!=count or
        old.stat().st_size!=resume['originalBytes']):
        raise ValueError('Validate both original frame ranges using overlap.py first')
    progress_meta=json.loads(progress.read_text())
    if progress_meta['first']+resume['discard']!=resume['firstLength']:
        raise ValueError('Missing or repeated timeline frames')
    if progress_meta['count']+progress_meta['first']!=count:
        raise ValueError('Wrong final frame')
def check_take():
    info=json.loads(report.read_text())
    if (info.get('pictureComplete',True) is False or not info['win'] or
            info['end']!=6739 or info['health']<=0 or info['quality']!=3):
        raise ValueError('Incomplete take')
    if info['events']!=json.loads((folder/'dawn.json').read_text())['events']:
        raise ValueError('Controller and reference ride diverged')
    if info['eye']['distance']>=1 or info['eye']['degrees']>=1:
        raise ValueError('Review an unexpected camera displacement')
    on_disk=json.loads(progress.read_text())
    if on_disk['index']!=on_disk['count'] or on_disk['first']+on_disk['index']!=count:
        raise ValueError('Rendering is incomplete')
common=['-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
        '-pix_fmt','yuv420p','-profile:v','high','-g','120','-sc_threshold','0','-fps_mode','cfr','-r','60']
audio_args=['-map','1:a:0','-c:a','aac','-b:a','288k','-ar','48000','-ac','2']
metadata=['-movflags','+faststart+write_colr','-metadata','title=Vesper | Mechanical Beast Rider',
          '-metadata','comment=The Last Crossing. One continuous ride through Sunfall Vale. https://vesper-sunfall.lazypers.chatgpt.site/',
          '-metadata:s:v:0','handler_name=Sunfall Vale','-metadata:s:a:0','handler_name=The Last Crossing']
def colouring(w,h):
    # Pass the primaries and transfer on the frames too. Some FFmpeg builds
    # otherwise retain "unspecified" fields from the WebGL RGB stream.
    return ('scale=%d:%d:flags=lanczos+accurate_rnd+full_chroma_int:in_range=full:out_range=limited:out_color_matrix=bt709,'
            'format=yuv420p,setsar=1,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709')%(w,h)
def args(first,follow):
    step='master' if first else 'share'
    progressfile=folder/(opt.take+'-'+step+'.log')
    source='[0:v:0]'
    if resume:
        # Trim by decoded frame index. Keep the two seconds of preroll out of
        # the print. The original timeline has one exposure for every 1/60 s.
        source=('[3:v:0]trim=end_frame='+str(resume['firstLength'])+',settb=1/60,setpts=N[already];'
                '[0:v:0]trim=start_frame='+str(resume['discard'])+',settb=1/60,setpts=N[remaining];'
                '[already][remaining]concat=n=2:v=1:a=0,')
    graph=(source+'settb=1/60,setpts=N,vflip[ride];[2:v:0]settb=1/60,setpts=N+'+str(delay)+'[art];'
           '[ride][art]overlay=x=(W-w)/2:y=0:format=rgb:eof_action=pass:alpha=straight:enable=gte(t\\,'+str(delay/60)+')')
    if first:graph+='[print];[print]split=2[plate][small];[plate]'+colouring(3840,2160)+'[master];[small]'+colouring(1920,1080)+'[share]'
    else:graph+=','+colouring(1920,1080)+'[share]'
    a=[ffmpeg,'-nostdin','-hide_banner','-loglevel','warning','-y','-nostats','-progress',str(progressfile),'-stats_period','4','-threads','3' if first else '5']
    a+=['-f','matroska','-i','pipe:0'] if follow else ['-i',str(full)]
    a+=['-ss',str(start/60),'-t',duration,'-i',str(audio),'-framerate','60','-start_number',str(mark),'-threads','2','-i',str(folder/'wordmark/mark-%d.png')]
    if resume:a+=['-threads','4' if first else '5','-i',str(old)]
    a+=['-filter_complex_threads','3','-filter_complex',graph]
    if first:
        a+=['-map','[master]','-c:v','libx264','-threads','7','-preset','medium','-crf',opt.crf,
            '-maxrate','152M','-bufsize','210M','-level:v','5.2','-refs','4','-t',duration]+common+audio_args+metadata+[str(staging(master))]
    a+=['-map','[share]','-c:v','libx264','-threads','3' if first else '10','-preset','slow',
        '-b:v','9200k','-maxrate','18500k','-bufsize','25760k','-level:v','4.2','-refs','4',
        '-pass','1' if first else '2','-passlogfile',str(log),'-t',duration]+common
    if first:a+=['-an','-f','null','-']
    else:a+=audio_args+metadata+[str(staging(share))]
    return a
def staging(out):return folder/(out.stem+'.encoding.mp4')
def feed(proc):
    seen=time.monotonic()
    with full.open('rb') as stream:
        end=False
        while True:
            payload=stream.read(1024*1024)
            if payload:
                proc.stdin.write(payload)
                seen=time.monotonic()
                continue
            if end:break
            if report.exists():
                check_take()
                end=True
                continue
            if time.monotonic()-seen>240:raise TimeoutError('Render no longer advancing')
            time.sleep(.283)
    proc.stdin.close()
def build(first):
    live=opt.live and first and not proof
    out=master if first else share
    if not proof and out.exists():raise FileExistsError(out)
    if not first:
        # AVC analysis is stream two during the dual output pass, and stream
        # zero when the smaller file is printed on its own.
        for ext in ('log','log.mbtree'):
            measured=Path(str(log)+'-2.'+ext)
            if measured.exists():
                shutil.copyfile(measured,str(log)+'-0.'+ext)
    if not live and not proof:
        check_take()
    begin=time.monotonic()
    print('Encoding',out,'live' if live else 'from original RGB',flush=True)
    with sp.Popen(args(first,live),stdin=sp.PIPE if live else sp.DEVNULL) as proc:
        if live:
            try:feed(proc)
            except Exception:
                proc.terminate()
                raise
        if proc.wait()!=0:raise RuntimeError('Encoder returned '+str(proc.returncode))
    if not proof:check_take()
    values=(folder/(opt.take+('-master.log' if first else '-share.log'))).read_text().splitlines()
    done=int([v for v in values if v.startswith('frame=')][-1].split('=')[1])
    if done!=count:raise RuntimeError('Only '+str(done)+' frames written')
    if any(int(v.split('=')[1]) for v in values if v.startswith(('dup_frames=','drop_frames='))):
        raise RuntimeError('Frames repeated or skipped during encoding')
    with staging(out).open('rb') as f:
        if b'colrnclx\x00\x01\x00\x01\x00\x01\x00' not in f.read(16384):
            raise RuntimeError('Missing Rec. 709 color information')
    if proof:staging(out).replace(out)
    else:staging(out).rename(out)
    print('Encoded',out,out.stat().st_size,'bytes in',int(time.monotonic()-begin),'seconds',flush=True)
if not (folder/'wordmark/mark-4799.png').exists():raise FileNotFoundError('Run insignia.cjs first')
if opt.mode!='share':build(True)
if opt.mode!='first':build(False)
