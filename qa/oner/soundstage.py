"""Synchronise physical detail to the actual ride and add space to the mix."""
from players import *
from scipy import ndimage
import sys
r=np.random.default_rng(1934)
sfx=empty()
events=json.loads(Path('artifacts/beastfx.json').read_text())

def noise(d,lo,hi):
    n=round(d*rate)
    x=eq(r.normal(size=n+2048).astype('f'),lo,hi)[2048:]
    return x/max(1e-6,rms(x))
def grain(at,span,lo,hi,vol,pan=0,attack=.002,power=6):
    v=noise(span,lo,hi)
    t=np.arange(len(v))/rate
    g=np.minimum(1.,t/attack)**1.47*np.exp(-power*np.maximum(0,t-attack)/span)
    put(sfx,at,width(trim(v*g,.00045,.009),pan),vol)
def chime(at,d,hz,to,vol,pan=0,attack=.002,power=5,glide=.078,partial=.0):
    t=np.arange(round(d*rate))/rate
    # Integral of an exponential pitch glide.
    phase=2*np.pi*(t*to+(hz-to)*glide*(1-np.exp(-t/glide)))
    v=np.sin(phase)+partial*(.629*np.sin(phase*2.011)+.304*np.sin(phase*3.004)+.166*np.sin(phase*6.013))
    v*=np.minimum(t/attack,1)**1.36*np.exp(-power*np.maximum(0,t-attack)/d)
    put(sfx,at,width(trim(v,.00054,.031),pan),vol)
def tick(at,gain,pan,pitch=1):
    # A moving clutch and the short, inharmonic resonance left in its housing.
    grain(at,.058,2523*pitch,11416*pitch,.038*gain,pan)
    grain(at+.001,.104,470*pitch,1934*pitch,.046*gain,pan,.002,7)
    for i,(tone,a,d) in enumerate([(247,.039,.219),(731,.021,.131),(1801,.013,.195),(3119,.011,.078),(4939,.004,.109)]):
        f=tone*pitch
        chime(at+i*.00086,d,f*1.019,f,gain*a,pan,.001,6,.027,.218)
def passby(at,d,gain,pan=1,high=1,low=1):
    # Doppler pass of linked low, high and turbulent bands in stereo.
    n=round(d*rate)
    u=np.linspace(-1,1,n)
    t=u*d/2
    dir=np.tanh(u*5)
    energy=np.maximum(0,1-np.abs(u)**1.31)**2.13
    mod=.79+.21*np.cos(t*49)+.1*np.sin(t*168+1.54)
    sub=noise(d,43*low,171*low)
    middle=noise(d,217*low,741*high)
    top=noise(d,1237*high,3863*high)
    wave=(sub*.82+middle*(.41-.287*dir)+.192*top*mod*(1.-.72*dir))*energy
    wave+=np.sin(2*np.pi*(t*126*low-28*low*t*u))*energy*.24
    put(sfx,at-d/2,width(wave,pan*dir),gain)
def punch(at,gain,pan=0,pitch=1):
    chime(at,.803,118*pitch,34*pitch,.176*gain,pan,.009,5.8,.048,.619)
    grain(at,.59,36*pitch,112*pitch,.089*gain,pan,.018,4.319)
    grain(at,.347,136*pitch,846*pitch,.059*gain,pan,.003,7)
    grain(at+.016,.305,2603*pitch,7178*pitch,.016*gain,-pan,.006,7)
def blade(at,d,pitch,scale,pan):
    for j,n in enumerate([1,1.497,2.012,3.124,4.773]):
        chime(at+j*.019,d*.93,pitch*n*.89,pitch*n,
              scale*[.029,.017,.011,.007,.004][j],pan*(1-j*.34),.121,.95,d*.175,.327)
    grain(at,d,1261,4334,.009*scale,pan,.42*d,2.16)
def pad(at,d,hz,vol,attack=.79):
    for k,res in enumerate([1.,1.0054,1.4991,1.999,3.0015,4.0003,6.023]):
        glide=r.uniform(-.002,.003)
        h=hz*res
        chime(at+r.random()*.146,d,h*(1+glide),h,vol*[.96,.53,.47,.28,.16,.11,.056][k],
              np.sin(k*1.717)*.718,attack,3.46,.233,.091)
def design():
    # Eye stops, fast gear slide and the second, softer stop of the eyelid.
    for t,v,pan,f in [(1.395,.419,.16,1.53),(1.48,.64,.18,1.27),(1.582,.352,.23,1.86),
                      (2.324,.173,.384,1.466),(5.219,.302,.26,.875),(8.579,.47,-.13,.93)]:
        tick(t,v,pan,f)
    chime(1.348,.324,868,2471,.015,.127,.021,4,.098,.49)
    chime(1.5,.314,1396,531,.019,.209,.012,4,.043,.337)
    grain(1.324,.334,803,6311,.011,.198,.041,3.1)
    pad(.06,5.67,73.416,.022,.6)
    passby(5.74,3.11,.019,-.72,.677,.72)
    passby(8.915,2.14,.029,.63,.78,.8)
    # Each claw contacts its own surface at the recorded instant.
    for t,side,leg,speed,wall in events['steps']:
        pan=side*(.175 if t<12.5 else .282)
        strength=np.clip(.48+speed*.033,.48,1.)*(.94 if leg>0 else .844)
        pitch=r.uniform(.86,1.174)
        if wall:
            tick(t+.006,.455*strength,pan,.723*pitch)
            grain(t+.011,.168,5032,12200,.017*strength,pan,.007)
            chime(t+.004,.096,3200*pitch,1223*pitch,.015*strength,pan,.015,4,.032,.21)
        else:
            grain(t,.126,1243*pitch,10141,.025*strength,pan,.004,8.)
            grain(t+.012,.19,433,2679*pitch,.032*strength,pan,.009,5.16)
            chime(t,.22,116*pitch,43*pitch,.055*strength,0,.006,4,.023,.531)
            for j in range(4):
                off=r.uniform(.012,.123)
                grain(t+off,.038,620*pitch,7955,.01*strength,r.uniform(-.41,.41),.002)
        tick(t+r.uniform(.034,.061),.253*strength,-pan,pitch)
    for t,name in events['effects']:
        if name=='servo':
            pan=r.uniform(-.7,.7)
            for j in range(4):
                tick(t+.013*j+.008*r.random(),.43/(1+j*.56),pan,.827+r.random()*.68)
            chime(t-.089,.247,317,996,.017,-pan,.081,5,.049,.65)
        if name in ('lock','latch'):
            punch(t,.479,0,1.197)
            tick(t+.016,.984,-.224,.657)
            tick(t+.053,.611,.32,.833)
            grain(t+.016,.222,742,4760,.033,.15,.006,4)
    # Jump and impact. A tiny number of distinct loose stones trail the claws.
    passby(11.181,1.698,.034,1,1.,1.)
    punch(12.489,.511,.093,1.19)
    passby(12.7,1.31,.051,-1,.96,.722)
    passby(15.891,1.34,.044,.832,.73,.947)
    punch(16.211,.977)
    for j in range(18):
        u=r.uniform(.035,.61)
        grain(16.21+u,.065,718,6215,.054*(1-u*1.47),r.uniform(-.7,.7),.002)
    for at,d,v,direction in [(16.27,1.61,.87,.35),(27.498,2.42,1.07,-.58),(37.493,2.46,1.21,.57)]:
        pane=-direction
        blade(at,d,145.921 if at<37 else 196.04,v,pane)
        grain(at,d,438,2110,.021*v,direction,.436,.86)
        passby(at+.35,.98,.036*v,direction,.71,.975)
        chime(at,.918,68,31,.074*v,-.08,.112,3.63,.117,.24)
    # Warden approach, arc discharge and released plates.
    passby(21.474,.768,.031,-.72,.66,.86)
    passby(26.193,1.008,.044,.686,.889,.88)
    passby(28.892,.896,.051,-.97,1.43,1)
    chime(29.163,.813,102,47,.11,-.21,.055,.845,.4,.8)
    passby(29.769,.57,.062,.917,1.43,1.274)
    punch(29.993,1.19,-.046,.891)
    passby(30.177,.712,.054,-.738,1.477,1)
    grain(30.019,.903,2694,10284,.049,-.312,.011,6)
    chime(30.03,.73,1860,621,.031,-.18,.007,4.91,.134,.36)
    passby(31.683,1.04,.048,1,1.293,.79)
    passby(32.388,.566,.053,-1,.98,.739)
    punch(32.486,1.448,-.18,.863)
    grain(32.495,.982,428,1972,.095,-.137,.023,5.89)
    grain(32.462,1.01,3610,9554,.057,-.317,.026,6.34)
    for j in range(32):
        delay=r.uniform(.045,1.654)
        pan=r.uniform(-.793,.636)
        scale=r.uniform(.158,.63)*(1-delay*.323)
        tick(32.493+delay,scale,pan,r.uniform(.482,2.))
    chime(32.57,1.68,233,41,.067,-.08,.457,5,.24,.52)
    passby(33.571,.634,.059,-1,1.129,1.17)
    pad(34.307,4.519,116.54,.039,.354)
    chime(34.442,2.77,575,587.33,.027,.28,.184,4,.211,.27)
    # Wing release and sweep. Broad downstrokes follow the measured
    # minima in wing-tip height, including the bank around the colossus.
    punch(39.314,.613)
    passby(39.796,1.7,.058,-.77,.898,.894)
    for s in [-1,1]:
        for i in range(17):
            t=39.789+i*.084+r.uniform(-.014,.022)
            tick(t,.31+r.uniform(-.031,.104),s*(.076+i*.052),.702+i*.04)
        grain(39.68,2.053,1803,4830,.018,s*.54,.918,4.44)
    passby(41.42,1.382,.072,.733,.787,.683)
    passby(42.932,1.037,.047,-.968,.584,.881)
    # Wash the waterline, lift, bank, and fly directly past the old titans.
    passby(44.8,1.557,.045,.474,.71,1.11)
    punch(45.02,.611,.04,1.188)
    for j in range(128):
        u=r.uniform(0,2.877)
        pan=r.uniform(-.92,.92)
        g=r.uniform(.003,.017)
        grain(44.934+u,r.uniform(.031,.136),r.uniform(1837,3218),9896,g,pan,.009,4.7)
    for s in (1,-1):
        grain(44.913,2.952,1040,8426,.027,s*.67,.401,.632)
    passby(47.87,1.973,.063,-.814,.883,.76)
    for j,(at,gain) in enumerate([(43.57,.021),(48.1,.021),(50.13,.029),(52.72,.026),
               (55.24,.041),(57.68,.038),(59.88,.044),(62.74,.036),(65.01,.034),
               (67.13,.029),(70.86,.034),(73,.022),(77.49,.018)]):
        passby(at,1.646,gain,.56 if j%2 else -.56,.633,.836)
    pad(49.18,4.331,87.307,.028,.952)
    pad(57.81,5.612,97.999,.03,1.123)
    passby(58.75,2.371,.047,.883,.74,.745)
    passby(64.183,2.077,.059,-.965,.712,.66)
    # Arc left to right through the roll. The vault rings sympathetically.
    passby(69.11,1.076,.071,-1,1.32,1.123)
    passby(69.667,.832,.061,1,.942,.963)
    pad(69.763,4.62,146.83,.047,1.762)
    passby(71.499,1.094,.082,1,.92,.9)
    punch(71.877,1.06,0,.846)
    pad(71.867,6.161,73.416,.081,.226)
    chime(71.896,5.56,578,587.33,.024,-.21,.066,4.79,.2,.118)
    passby(72.38,1.87,.063,-.729,.815,.75)
    passby(75.458,2.563,.023,.804,.45,.76)
    pad(76.19,4.493,146.83,.021,.819)
    np.save(render/'details.npy',sfx)
    report('details',sfx)

if __name__=='__main__':
    design()
