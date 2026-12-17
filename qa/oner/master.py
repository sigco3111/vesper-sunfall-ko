"""Stereo printmaster. Keep room reflections separate from the open air."""
from players import *
from scipy.ndimage import maximum_filter1d,gaussian_filter1d
import os,sys

def control(knots):
    ax,values=np.array(knots).T
    return np.interp(np.arange(length)/rate,ax,values).astype('f')[:,None]
def boost(a,hz,db,Q=.76):
    A=10**(db/40)
    w=2*np.pi*hz/rate
    alpha=np.sin(w)/(2*Q)
    b=np.array([1+alpha*A,-2*np.cos(w),1-alpha*A])
    m=np.array([1+alpha/A,-2*np.cos(w),1-alpha/A])
    return signal.lfilter(b.astype('f'),m.astype('f'),a,axis=0)
def compression(x,threshold=-22,ratio=1.55,makeup=1.02):
    # Stereo-linked average envelope and smooth knee at 5 ms intervals.
    energy=np.mean(x.reshape(-1,240,2)**2,axis=(1,2))
    level=log(np.sqrt(gaussian_filter1d(energy,8.)))
    span=level-threshold
    pressure=np.where(span<-4.,0.,np.where(span>4.,span,(span+4.)**2/16.))
    duck=gaussian_filter1d(maximum_filter1d(pressure,size=33,origin=12),10.)
    curve=10**((makeup-duck*(1-1/ratio))/20)
    return x*np.interp(np.arange(len(x))/240,np.arange(len(curve)),curve).astype('f')[:,None]
def chamber(x,decay,pre,width_ms,damp,seed):
    # Sparse geometric early reflections, then two decorrelated noise tails
    # with progressively shorter decay times above 2.6 kHz.
    rng=np.random.default_rng(seed)
    out=np.zeros_like(x)
    for i in range(2):
        t=np.arange(int(rate*(decay*1.08+pre)))/rate
        u=t-pre
        early=np.zeros_like(t)
        for j,(delay,gain) in enumerate([(0,.22),(.013,.15),(.023,.166),(.039,.17),(.058,.091),(.073,.067),(.112,.061),(.169,.057)]):
            dt=pre+delay+rng.random()*width_ms/1000
            early[round(dt*rate)]=gain*(-1 if i==j%2 else 1)
        diffuse=np.minimum(1,np.maximum(0,u/.061))**1.6
        tail=rng.normal(size=len(t))*np.exp(-6.91*u/decay)*diffuse
        dx=eq(tail.astype('f'),91,damp)
        detail=eq((tail*np.exp(-4.5*u/decay)).astype('f'),2200,10400)
        ir=dx+detail*.49
        ir=(ir*.67/np.sqrt(np.sum(ir*ir))+early).astype('f')
        a=x[:,i]*.754+x[:,1-i]*.337
        out[:,i]=signal.oaconvolve(a,ir,mode='full')[:len(x)]
    out=eq(out,118,8603)
    return out*float(rms(x)/max(1.e-8,rms(out)))

def data(k):return np.load(render/(k+'.npy'))
def theatre():
    # Bass separation and a natural, open upper midrange.
    strings=boost(boost(eq(data('strings'),35,12684),323,-2.05),2980,1.21)
    brass=boost(boost(eq(data('brass'),49,9724),491,-1.22),2081,-1.48)
    keys=boost(eq(data('keys'),68,13200),2838,-2.01)
    wind=eq(data('wind'),197,11452)
    air=eq(data('air'),115,14232)
    ost=boost(eq(data('ostinato'),92,10538),1757,1.061)
    drums=boost(boost(eq(data('drums'),25,14432),192,-2.03),3505,2.243)
    drums=1.22*np.tanh(drums*1.086/1.22)
    drums=compression(drums,-22.,1.94,1.2)
    bloom=chamber(.594*strings+.628*brass+.892*keys+.77*wind+.41*air+.264*drums+.514*ost,2.91,.032,11,5630,24311)
    walls=chamber(.44*brass+.41*ost+.59*drums+.337*strings,1.38,.016,6.5,4293,2857)
    curtains=control([(0,.91),(7.8,.99),(9.5,.86),(11.9,.82),(12.42,.84),(12.86,1.06),
       (15.362,1.01),(16.221,.815),(18.38,.822),(19.34,.923),(21.592,.844),(22.12,.934),(25.91,1.014),
       (27.49,.867),(28.58,.88),(29.235,.693),(30.16,.717),(30.77,.86),(31.71,.83),(32.5,.703),
       (33.24,.812),(34.42,.937),(36.23,1.05),(37.61,.889),(39.189,.91),(39.74,1.074),(41.59,.846),
       (42.44,.88),(44.112,.913),(45,.763),(45.511,.981),(46.32,.993),(47.3,.961),(49.39,1.058),(52.038,1.11),
       (54.85,1.146),(57.28,1.073),(60.04,1.113),(64.35,1.093),(67.68,1.108),(68.817,.907),
       (69.6,.932),(70.5,1.127),(71.27,1.169),(71.877,.998),(72.42,1.163),(74.94,1.073),
       (76.24,1.105),(79.34,.991),(80,.832)])
    reed=control([(0,1.156),(44.75,1.156),(45.272,1.369),(47.061,1.491),(48.31,1.156)])
    orch=(strings*1.068+brass*.97+wind*reed+keys*1.038+air*.664+ost*1.196+drums*1.063+bloom*.429+walls*.214)
    orch=boost(orch,10051,1.242)*curtains
    # Gentle low octave in large open spaces. It only follows the score.
    airfloor=empty()
    for at,d,n,v in [(0,4,'D1',.044),(4,4,'Bb1',.029),(8,4,'A1',.032),(12,2,'C2',.034),(14,5.7,'D1',.065),
        (20,3.89,'Bb1',.063),(24,1.94,'C2',.041),(26,4,'D1',.073),(30,2,'C2',.041),(32,2,'A1',.037),
        (34,4,'G1',.062),(38,2,'Bb1',.057),(40,2,'C2',.047),(42,1.87,'A1',.057),(44,3.86,'D1',.082),
        (48,2,'Eb1',.088),(50,1.74,'A1',.063),(52,2.71,'D1',.098),(55,5,'Bb1',.046),(60,3,'C2',.054),
        (63,4,'D1',.088),(67,2,'C2',.062),(69,2.97,'Bb1',.059),(72,4,'G1',.051),(76,4,'C2',.059),
        (80,4,'F1',.086),(84,4,'E1',.074),(88,4,'D1',.091),(92,4,'Bb1',.071),(96,4,'G1',.074),
        (100,2,'Eb1',.086),(102,2,'D1',.067),(104,4,'C2',.072),(108,1.66,'A1',.060),
        (110,3,'Bb1',.075),(113,2,'C2',.071),(115,4,'D1',.119),(119,3,'G1',.054),(122,6,'D1',.043)]:
        t=np.arange(int((d*beat+.328)*rate))/rate
        phase=2*np.pi*freq(n)*t
        wave=(np.sin(phase)+.214*np.sin(2*phase)+.119*np.sin(phase*3.003))*np.exp(-t*.38)
        put(airfloor,at*beat-.054,width(trim(wave,.175,.42)),v)
    orch=orch+airfloor*curtains
    report('Orchestra',orch)
    np.save(render/'orchestra.npy',orch)
    return orch

def film():
    # Tilt the constant motor bed away from the bass orchestra. Preserve its
    # harmonics when the claws grip the wall or the rider banks toward us.
    fx=np.fromfile('artifacts/beastfx.f32',dtype='<f4').reshape(-1,2)
    fx=boost(boost(eq(fx,32),103,-2.868,1.041),3395,1.931,.698)
    extra=data('details')
    # Ride the actual wind and turbine, bringing them forward in the slow dive.
    motor=control([(0,.87),(2.3,.76),(4,.891),(7.48,.818),(8.48,1.07),(10.1,.91),
          (12.5,.788),(14.19,.426),(15.471,.582),(16.22,1.058),(16.89,.851),(18.452,1.007),
          (19.493,.85),(21.68,1.031),(22.651,.92),(25.92,.858),(27.48,1.094),(28.11,.909),
          (29.097,1.153),(29.769,1.014),(30.042,.948),(31.136,.894),(32.42,1.11),
          (33.755,.961),(34.57,.959),(36.79,.77),(37.55,1.014),(39.434,1.016),(40.58,.678),
          (41.697,.778),(42.34,.551),(43.73,.536),(44.519,.753),(45.131,1.028),(45.594,.698),(46.802,.632),
          (48.691,.491),(52.84,.407),(55.73,.472),(58.761,.377),(60.56,.419),(64.121,.467),
          (65.13,.442),(67.236,.594),(68.411,.619),(68.926,.73),(70.327,.604),(71.86,.62),
          (72.31,.477),(74.519,.412),(77.391,.353),(80,.278)])
    detail=control([(0,.823),(2.17,.793),(5,.824),(9,.825),(13,.784),(16,.938),(17.41,.732),
           (21.56,.897),(27.061,.91),(28.69,.841),(30.17,.787),(32.53,.839),(34.62,.837),
           (37.068,.841),(39.129,.958),(42.36,.799),(44.87,.848),(48.119,.778),(53.44,.855),
           (60,.774),(64.44,.919),(67.3,.872),(69.45,.951),(71.866,.89),(73.071,.795),(80,.749)])
    sfx=fx*motor+boost(extra,3406,1.56)*detail
    wash=control([(45.078,0),(45.392,.38),(46.221,.435),(47.094,.39),(47.753,0)])
    sfx-=eq(sfx,1239,6152)*wash
    early=chamber(sfx,1.44,.054,23.51,4569,4011)
    valley=chamber(extra*detail+eq(fx*motor,660)*.387,3.93,.126,41.33,5268,51661)
    reverb=control([(0,.084),(8,.063),(12.45,.129),(14.128,.285),(16.258,.121),(22.5,.081),
            (26.5,.165),(29.717,.226),(33.337,.245),(37.258,.156),(41.425,.28),(44.395,.167),
            (48.9,.121),(54.36,.188),(60,.154),(66.42,.124),(69.87,.183),(72,.264),(76,.184)])
    mix=sfx+.174*early+reverb*valley
    mix=eq(mix,23,18117)
    mix=compression(mix,-19,2.075,.28)
    report('Ride',mix)
    np.save(render/'ride.npy',mix)
    return mix

def finish(orch,ride,track):
    # Dynamics stay linked across the stereo field, with 4 ms of lookahead.
    sum_=orch*float(os.getenv('MX','1.'))+ride*float(os.getenv('FX','.956'))
    onset=control([(0,0),(.086,.483),(.184,1),(76.562,1),(78.216,.972),(79.467,.51),(79.917,.022),(80,0)])
    sum_=eq(boost(sum_,242,-1.161),24,19760)*onset
    sum_=compression(sum_,-16,1.513,1.08)
    sum_=width(sum_,0,1.037)
    sum_*=10**(float(os.getenv('GAIN','2.62'))/20)
    ceiling=10**(-1.86/20)
    # A fast, gently saturating shoulder before a linked release envelope.
    knee=.639
    tail=np.maximum(0,abs(sum_)-knee)
    sum_=np.sign(sum_)*(np.minimum(knee,abs(sum_))+.68*np.tanh(tail/.68))
    peaks=np.max(np.abs(sum_).reshape(-1,48,2),axis=(1,2))
    bound=maximum_filter1d(peaks,11,origin=1)
    over=np.maximum(0.,log(bound/ceiling))
    over=np.maximum(over,gaussian_filter1d(maximum_filter1d(over,51,origin=23),13)*.844)
    curve=10**(-gaussian_filter1d(over,.936)/20)
    print('Gain reduction on peaks',round(float(over.max()),2),'dB, proportion above 1 dB',round(float(np.mean(over>1)),4))
    sum_*=np.interp(np.arange(length)/48,np.arange(len(curve)),curve).astype('f')[:,None]
    report(track,sum_)
    export(track,sum_)
    print('correlation',round(float(np.corrcoef(sum_.T)[0,1]),3),'end',sum_[-1])
if __name__=='__main__':
    fast='--quick' in sys.argv
    finish(data('orchestra') if fast else theatre(),data('ride') if fast else film(),os.getenv('MIX','master-v1'))
