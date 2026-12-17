"""Contact-print the camera original as it develops, without a second run."""
from pathlib import Path
import subprocess as sp
import time,json,sys
import imageio_ffmpeg
root=Path('artifacts')
take=sys.argv[1] if len(sys.argv)>1 else 'sunfall'
path=root/(take+'.mkv')
done=root/(take+'-take.json')
out=root/(take+'-stills')
out.mkdir(exist_ok=True)
args=[imageio_ffmpeg.get_ffmpeg_exe(),'-y','-loglevel','error','-threads','2',
  '-f','matroska','-i','pipe:0','-an','-vf',"select=not(mod(n\\,10)),vflip,scale=800:450:flags=area",
  '-fps_mode','passthrough','-threads','1','-q:v','2','-start_number','0',str(out/'view-%04d.jpg')]
seen=time.monotonic()
with sp.Popen(args,stdin=sp.PIPE) as proc:
    with path.open('rb') as video:
        end=False
        while True:
            b=video.read(1024*1024)
            if b:
                proc.stdin.write(b)
                seen=time.monotonic()
            elif end:break
            elif done.exists():end=True
            elif time.monotonic()-seen>240:raise TimeoutError('No frames')
            else:time.sleep(.6)
    proc.stdin.close()
    if proc.wait():raise RuntimeError('Contact print failed')
print('Proofs',len(list(out.glob('*.jpg'))))
