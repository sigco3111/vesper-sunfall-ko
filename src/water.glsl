in vec3 wPos;
in vec3 wNorm;
in vec3 color;
in vec4 props;
in vec2 tex;
in vec3 local;
uniform sampler2D uHeight;
uniform sampler2D uSceneColor;
uniform sampler2D uSceneDepth;
uniform mat4 uInvProj;
uniform vec2 uPixel;
uniform vec4 uTracks[8];
uniform vec4 uPaws[4];
uniform vec4 uFalls[8];
#ifdef STREAM
uniform sampler2D uSlipMap;
uniform float uSlipActive;
uniform vec3 uFocus;
in float parcel;
precision highp sampler3D;
uniform sampler3D uVapour;
#endif
uniform sampler2D uMirrorMap;
uniform mat4 uMirrorPV;
uniform float uMirrorStrength;
out vec4 frag;
float viewDepth(vec2 uv){
    float d=textureLod(uSceneDepth,uv,0.).r;
    return 1./max(.00022,uInvProj[2].w*(d*2.-1.)+uInvProj[3].w);
}
vec2 projectUV(vec3 p){
    return .5-.5*p.xy/(p.z*vec2(uInvProj[0][0],uInvProj[1][1]));
}
float innerView(vec2 uv){
    vec2 q=min(uv,1.-uv);
    return smoothstep(.0,.068,min(q.x,q.y));
}
#ifdef WATER
vec2 wavelet(vec2 p,vec2 k,float a,float phase) {
    float rad=dot(k,p)-sqrt(9.81*length(k))*uTime+phase;
    return -k*(a*cos(rad));
}
// Interference of the short crosswind ripples. Integrate the fine normal
// field independently of the geometric swells to avoid grazing-angle steps.
vec2 windSlope(vec2 p,float t,float dist,vec2 wind){
    vec2 shortWaves=wavelet(p,vec2(3.121,4.544),.00543,.621)
        +wavelet(p,vec2(-5.861,3.049),.00338,.87);
    float close=1.-smoothstep(12.,103.,dist);
    if(close>.001){
        shortWaves+=close*(wavelet(p+wind*.253,vec2(7.12,11.74),.00147,2.757)
           +wavelet(p+wind*.185,vec2(17.45,-3.918),.000793,.72));
    }
    vec2 at=p+wind*.831;
    vec2 hi=texture(uRock,at*vec2(.077,.267)+t*vec2(.019,-.101)).xy-.5;
    vec2 lo=texture(uRock,mat2(.618,.786,-.786,.618)*at*vec2(.119,.044)-t*vec2(.074,.029)).xy-.5;
    return shortWaves+(.051+.038*close)*hi+.111*lo;
}
#endif
// March away from the reflecting plane. Refine only the first intersection,
// then weight by screen edge distance and depth agreement at the hit.
vec4 trace(vec3 pos,vec3 ray,float nv) {
    float t=max(.13,-pos.z*.0064);
    float stepLen=max(.27,-pos.z*.019);
    float prev=0.;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    t+=stepLen*jitter*.48;
    vec4 result=vec4(0.);
    for(int i=0;i<26;i++){
        vec3 at=pos+ray*t;
        vec2 uv=projectUV(at);
        if(at.z>=-.13||uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.)break;
        float z=viewDepth(uv);
        float diff=-at.z-z;
        if(diff>.014){
            for(int j=0;j<5;j++){
                float mid=(t+prev)*.5;
                vec3 p=pos+ray*mid;
                if(viewDepth(projectUV(p))<-p.z)t=mid;
                else prev=mid;
            }
            at=pos+ray*t;
            uv=projectUV(at);
            float width=1.+.04*abs(at.z);
            float visible=innerView(uv)*(1.-smoothstep(.13*width,width,abs(at.z+viewDepth(uv))));
            if(visible>.0001){
                result=vec4(textureLod(uSceneColor,uv,0.).rgb,visible);
            }
            break;
        }
        prev=t;
        t+=stepLen;
        stepLen*=1.197;
    }
    return result;
}
void main(){
    vec3 V=normalize(cameraPosition-wPos);
    float t=uTime;
    #ifdef STREAM
        // UV height follows a squared drop in world space. A uniform phase speed
        // in that parameter accelerates each streak as it approaches the pool.
        float a=tex.x,b=max(0.,tex.y);
        float sheet=step(color.g,.3);
        float fall=parcel;
        float channel=floor(props.x*8.);
        vec4 outlet=uFalls[int(channel)];
        float width=(outlet.w-1.69)/.729;
        float x=(a-.5)*width+71.2*channel+8.7*sheet;
        float travel=fall*sqrt(19.62*outlet.y);
        float aerated=smoothstep(.068,.723,b);
        float plume=smoothstep(.387,.99,b);
        // Ribbed laminar tongues across the sill become air-filled jets,
        // then break up into a much less directional spray near impact.
        vec3 q=vec3(x*.083,travel*.051,channel*.241+t*.041+sheet*.273);
        float billow=textureLod(uVapour,q,0.).r;
        float curl=textureLod(uVapour,q.zxy*2.347+billow*.148,0.).r;
        vec2 flow=vec2(x,travel);
        vec4 warp=texture(uNoise,flow*vec2(.041,.022)+vec2(.108,.137*sheet));
        flow.x+=(warp.x-.49)*(.331+.83*b)+(.421*(curl-.45)+.916*(billow-.5))*b;
        flow.y+=(warp.z-.69)*.479+curl*.511;
        vec4 stream=texture(uNoise,flow*vec2(.12,.026)+.692*sheet);
        vec4 froth=texture(uNoise,flow*vec2(.229,.19)+vec2(.3,t*.023));
        vec4 jet=texture(uNoise,flow*vec2(.442,.066)+vec2(.526,-t*.017));
        vec3 drops=texture(uNoise,flow*vec2(.694,.662)+vec2(.147*warp.z,.112*stream.x)).rgb;
        float strand=texture(uNoise,flow*vec2(1.153,.29)+vec2(.029*jet.r,.231*jet.g)).r;
        float foamlet=texture(uNoise,flow*vec2(1.037,2.106)+drops.xy*.08).b;
        float mist=mix(aerated,plume,.471);
        float edges=min(a,1.-a)*width;
        float flurry=(1.321*(billow-.485)+.816*(curl-.481)+1.18*(froth.x-.51))*b;
        float edge=smoothstep(.0,.299+.194*width*b,edges+flurry-.162*sheet);
        edge*=smoothstep(.0,.061+.077*b,min(a,1.-a));
        float bed=texture(uNoise,vec2(.083*x,.0043*travel)).r;
        float threads=.41*stream.r+.183*bed+.241*jet.r+.166*strand;
        float bubbles=.215*billow+.272*froth.r+.183*drops.r+.218*curl+.112*foamlet;
        float irregular=mix(threads,bubbles,.114+.636*mist);
        irregular+=.16*(warp.r-.52)+.14*(drops.b-.758)+.239*(curl-.47)*b;
        float dense=smoothstep(.36,.667,irregular+.067*aerated);
        float veil=smoothstep(.417,.718,irregular+.038*mist);
        float s=shadowAt(wPos,vec3(0.,1.,0.));
        float back=pow(max(0.,dot(-V,uSun)),11.);
        float grain=.413*strand+.283*drops.x+.207*jet.b+.097*foamlet;
        vec3 cold=mix(vec3(.025,.137,.156),vec3(.582,.768,.817),.777*dense+.156*mist);
        float crest=smoothstep(.583,.781,irregular*.435+grain*.565+.059*dense);
        vec3 hot=vec3(.724,.816,.855)*(crest+.134*dense);
        vec3 c=(cold+hot)*(.521+.796*s)*(.867+.213*curl+.144*froth.x);
        c+=vec3(.691,.538,.395)*back*(.049+.57*dense+.367*s)*(.29+warp.x);
        c+=vec3(.126,.182,.213)*mist;
        c*=mix(1.,.764+.331*billow+.154*jet.r,plume);
        float core=(.229+.923*dense)*(.811+.16*grain+.19*bed);
        float film=(.037+.664*veil)*(.297+.724*mist)*(.413+1.262*curl);
        float alpha=mix(core*(1.-.316*plume),film,sheet)*edge;
        float across=abs(dot(normalize(wNorm),V));
        float coverage=smoothstep(.026,.638,across);
        float strength=uQuality>.92?1.-smoothstep(209.,385.,length(cameraPosition-wPos)):0.;
        alpha*=mix(.191+.809*coverage,.104+.836*coverage,strength);
        alpha*=1.-strength*sheet*.69;
        if(uSlipActive>.5&&b>.025){
          // Shear the split with the incoming filaments. Both sheets share
          // the cut, but spray refills the thinner, faster one in fine ropes.
          vec2 scatter=vec2((froth.r-.51)*.056+(drops.b-.725)*.025,
                            (jet.r-.51)*.031+(drops.r-.5)*.014);
          vec2 at=vec2((floor(props.x*8.)+clamp(a+scatter.x,.008,.992))*.125,fall+scatter.y);
          float gap=textureLod(uSlipMap,at,0.).r;
          gap*=smoothstep(.026,.063,b)*(.691+.334*drops.r+.21*jet.z);
          float foam=smoothstep(.033,.296,gap)*(1.-smoothstep(.32,.633,gap));
          foam*=smoothstep(.31,.76,froth.r*.45+jet.r*.324+drops.r*.357);
          c+=vec3(.497,.634,.682)*foam;
          alpha=mix(alpha,.763,foam*edge*coverage)*(1.-.956*smoothstep(.047,.872,gap));
        }
        // When the camera is behind the water keep the saddle readable,
        // while leaving an undisturbed veil outside the rider's silhouette.
        vec3 ray=mix(uPlayer+vec3(0.,1.78,0.),uFocus,.73)-cameraPosition;
        float dist=dot(wPos-cameraPosition,ray)/max(.2,dot(ray,ray));
        float nearRider=length(wPos-cameraPosition-ray*dist);
        alpha*=mix(1.,.122+.878*smoothstep(1.68,3.97,nearRider),
          (1.-smoothstep(.95,1.14,dist))*smoothstep(.021,.213,b));
        if(tex.y<.132){
          float flatness=1.-smoothstep(.012,.132,tex.y);
          float foam=0.;
          for(int j=0;j<8;j++){
            vec4 stepAt=uTracks[j];
            vec3 v=wPos-stepAt.xyz;
            float age=1.-stepAt.w;
            v.z=(v.z-age*1.714)*.856;
            float d=length(v)+.191*(jet.r+froth.r-1.);
            foam+=exp(-6.134*abs(d-2.941*age))*stepAt.w*(.17+.62*drops.x);
          }
          vec3 N=normalize(vec3((jet.x-.51)*.371,1.,(froth.x-.57)*.491+.246*b));
          vec3 R=reflect(-V,N);
          float fresnel=.057+.59*pow(1.-sat(dot(N,V)),3.);
          vec3 wash=mix(vec3(.011,.158,.201),vec3(.093,.431,.514),dense);
          wash*=.67+s*.761;
          wash=mix(wash,skyLight(R,2.),fresnel);
          wash+=vec3(.841,.89,.962)*(foam+.491*smoothstep(.54,.79,irregular)
                +s*pow(sat(dot(R,uSun)),256.)*3.74);
          c=mix(c,wash,flatness*(1.-sheet));
          alpha=mix(alpha,.941,flatness*(1.-sheet));
          alpha*=1.-sheet*(1.-smoothstep(.0,.075,b));
        }
        alpha*=smoothstep(-.41,1.186,wPos.y+.688*(drops.x-.5));
        c*=mix(vec3(1.),vec3(.056,.171,.292),uNight);
        frag=vec4(fogged(c,wPos),sat(alpha));
    #else
        vec2 p=wPos.xz;
        vec2 pixel=gl_FragCoord.xy*uPixel;
        vec3 pos=(viewMatrix*vec4(wPos,1.)).xyz;
        float depth=viewDepth(pixel)+pos.z;
        float distanceToEye=length(pos);
        vec2 a=texture(uNoise,p*vec2(.081,.112)+vec2(.014,.022)*t).xz-vec2(.5,.769);
        vec2 b=texture(uNoise,p*vec2(.286,.434)+vec2(-.076,.087)*t).xz-vec2(.5,.769);
        vec2 c=texture(uNoise,p*.034+vec2(-.009,.015)*t).xz-vec2(.5,.769);
        vec4 surge=texture(uNoise,(p+c)*.053+vec2(.005,.031)*t);
        vec4 ripples=texture(uNoise,(p+a*.24)*vec2(.27,.436)+vec2(-.023,.034)*t);
        vec2 swell=vec2(cos(dot(p,vec2(.901,.49))+t*.947),
                        sin(dot(p,vec2(.369,1.77))-1.572*t));
        vec2 wind=(a*.683+b*.164+c*.74);
        float area=1.-smoothstep(26.,95.,distanceToEye);
        vec2 fine=windSlope(p,t,distanceToEye,wind);
        vec2 slope=(wind*.133+swell*.014+fine)*vec2(.899,1.1)+wNorm.xz*.689;
        float foam=0.,charge=0.,disturbance=0.;
        vec2 current=vec2(0.);
        for(int i=0;i<8;i++) {
            vec3 delta=wPos-uTracks[i].xyz;
            float r=length(delta);
            float k=1.-uTracks[i].w;
            float acc=sin(r*9.-k*47.)*exp(-abs(r-k*5.)*2.1)*uTracks[i].w;
            slope+=delta.xz/max(.01,r)*acc*.271;
            foam+=abs(acc)*.636;
            float rad=uFalls[i].w;
            vec2 diff=p-uFalls[i].xz;
            if(dot(diff,diff)<8.1*rad*rad){
              diff=vec2(sign(diff.x)*max(.0,abs(diff.x)-rad*.392),1.146*(diff.y-.883));
              float dist=length(diff);
              vec2 outward=diff/max(.024,dist);
              float radius=dist+2.17*c.x+.53*swell.y+.671*a.x;
              float spray=1.-smoothstep(.27,3.61+rad*1.016,radius);
              float strength=1.-smoothstep(.1,2.431*rad,radius);
              float phase=3.73*radius-5.716*t;
              charge=max(charge,spray);
              current+=outward*strength;
              disturbance=max(disturbance,strength);
              float rim=.5+.5*cos(phase+1.29*ripples.x);
              foam+=spray*(.774+.176*rim)+strength*(rim*.245+.121);
              slope+=strength*(vec2(swell.x,swell.y)*.12+.207*outward*cos(phase)+.421*wind);
            }
        }
        vec2 ride=p-uPlayer.xz;
        float wash=1.-smoothstep(.21,1.88,uPlayer.y);
        float levitation=0.;
        if(dot(ride,ride)<39.&&wash>.01){
          for(int j=0;j<4;j++){
            vec4 contact=uPaws[j];
            vec2 delta=p-contact.xz;
            float radial=length(delta);
            float wave=radial*13.2-t*8.8+float(j)*1.39;
            float pressure=contact.w*exp(-1.73*radial);
            slope+=delta/max(.01,radial)*(.37*cos(wave)+.182)*pressure;
            foam+=pressure*(.539+.297*cos(wave));
            levitation+=pressure*(.257+1.18*exp(-11.*abs(radial-.393))+.115*sin(wave));
          }
        }
        float speed=length(uSpeed.xz);
        vec2 heading=uSpeed.xz/max(.01,speed);
        vec2 wakeUV=vec2(dot(ride,vec2(heading.y,-heading.x)),dot(ride,-heading));
        float wake=wash*smoothstep(1.,7.,speed)*smoothstep(-1.,1.,wakeUV.y)*(1.-smoothstep(2.,10.,wakeUV.y));
        float trail=abs(wakeUV.x)-wakeUV.y*.382-.814;
        foam+=wake*exp(-abs(trail+c.x*.95)*1.877)*1.34;
        slope+=heading*wake*.125*sin(trail*7.1);
        vec3 N=normalize(vec3(slope.x,1.,slope.y));
        float nv=sat(dot(N,V));
        vec3 R=reflect(-V,N);
        R.y=max(.002,R.y);
        float h=texture(uHeight,(p+vec2(640.5,800.5))/1281.).r*512.-112.;
        float shore=1.-smoothstep(.087,2.13,-h);
        float border=max(shore,1.-smoothstep(.023,1.08,depth));
        foam+=border*smoothstep(.249,.893,c.r+.579+a.x+sin(h*4.12+t*2.37)*.188);
        // Crest foam advects out of the plunge pool. Multiple moving
        // octaves allow isolated ribbons to survive on sheltered banks.
        vec2 eddy=p+.65*wind-current*.916;
        vec4 foamA=texture(uNoise,eddy*vec2(.133,.162)+t*vec2(.031,.043));
        vec4 foamB=texture(uNoise,eddy*vec2(.499,.614)-t*vec2(.119,.071)+.086*foamA.rb);
        vec4 foamC=texture(uNoise,eddy*vec2(1.721,1.32)+t*vec2(-.176,.044)+.107*foamB.rb);
        float coverage=.348*foamA.r+.366*foamB.r+.167*foamC.r+.119*foamA.z;
        float line=1.-smoothstep(.014,.137,abs(foamB.x+.421*foamA.r-.724));
        float bead=.37*line+.16*foamB.g+.314*foamC.r+.156*foamA.b;
        foam+=.38*disturbance*smoothstep(-.027,.31,wPos.y);
        float lather=foam;
        foam=smoothstep(.62,.995,coverage+.461*foam+.041*bead);
        foam*=smoothstep(.03,.57,lather+.112*charge);
        foam=mix(foam,sat(lather*coverage*1.896),1.-area);
        float f=.0275+.943*pow(1.-nv,4.534);
        float sun=shadowAt(wPos,vec3(0.,1.,0.));
        float shallows=smoothstep(-21.,.2,h);
        vec3 under=mix(vec3(.004,.045,.066),vec3(.02,.215,.176),shallows);
        under+=vec3(.032,.064,.027)*pow(surge.z,2.)*shallows;
        under+=vec3(.061,.133,.122)*disturbance*(.621+.636*coverage);
        // Subsurface scatter softens the sun's projected edge under the ripples.
        float scattered=shadowAt(wPos+vec3(.89,0.,-.37),N)+shadowAt(wPos-vec3(.89,0.,-.37),N);
        under*=.329+.286*sun+.187*scattered;
        under*=mix(vec3(1.),vec3(.086,.17,.316),uNight);
        // Blue-green absorption, with a visible, displaced bed at the shallows.
        vec2 uv=pixel+slope*min(.147,.76/max(1.,-pos.z))*smoothstep(.0,2.,depth);
        float bed=viewDepth(uv)+pos.z;
        if(bed>0.&&bed<34.){
            vec3 floorColor=textureLod(uSceneColor,uv,0.).rgb;
            float caustic=1.-smoothstep(.013,.144,abs(ripples.r-.52+surge.x-.5));
            floorColor+=vec3(.174,.307,.23)*caustic*sun*(1.-.815*uNight);
            under=mix(under,floorColor,exp(-vec3(.69,.306,.277)*bed)*innerView(uv));
        }
        vec3 reflection=skyLight(R,3.2)*(.45+.389*smoothstep(.05,.36,R.y));
        if(uQuality>.52&&distanceToEye<354.&&uMirrorStrength<.999){
            vec4 hit=trace(pos,mat3(viewMatrix)*normalize(R),nv);
            reflection=mix(reflection,hit.rgb,hit.a*(1.-smoothstep(212.,354.,distanceToEye)));
        }
        if(uMirrorStrength>.001){
            // Project a point on the disturbed reflection ray. Close ripples
            // displace a distant mountain more than an object in shallow water.
            vec3 pt=vec3(wPos.x,0.,wPos.z)+R*clamp(depth*.936+1.5,1.39,8.81);
            vec4 projected=uMirrorPV*vec4(pt,1.);
            vec2 uvp=.5+.5*projected.xy/max(.001,projected.w);
            vec3 mirrored=textureLod(uMirrorMap,uvp,0.).rgb;
            reflection=mix(reflection,mirrored,uMirrorStrength*innerView(uvp));
        }
        float gleam=pow(sat(dot(R,uSun)),2767.)*21.581+pow(sat(dot(R,uSun)),325.)*.849;
        vec3 water=mix(under,reflection,f)+mix(vec3(1.,.83,.557),vec3(.133,.238,.338),uNight)*gleam*sun;
        vec3 spray=mix(vec3(.628,.835,.892),vec3(.056,.114,.202),uNight);
        float top=smoothstep(-.134,.295,wPos.y+wind.x*.31);
        float turbulence=.228+.51*coverage+.228*top+.56*bead;
        spray*=turbulence*(.489+.26*N.z+.174*N.x+sun*.977);
        water=mix(water,spray,sat(foam*(.89+.239*bead)));
        water+=vec3(.019,.351,.602)*uNight*wash*(.143*foam+.425*wake*foam);
        water+=vec3(.021,.767,1.38)*levitation;
        frag=vec4(fogged(water,wPos),0.);
    #endif
}
