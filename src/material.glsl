in vec3 wPos;
in vec3 wNorm;
in vec3 color;
in vec4 props;
in vec2 tex;
in vec3 local;
#ifdef RIG
flat in float previousPart;
#endif
#if defined(MOUNT) || defined(WARDEN)
in float wet;
flat in mat3 partFrame;
in vec3 partNormal;
#endif
#ifdef WARDEN
uniform float uBurnout;
uniform float uCharge;
#endif
#ifdef FOLIAGE
in float leafType;
uniform highp sampler2DArray uLeaves;
vec4 leafCoverage(float type,float depth){
    vec4 leaf=texture(uLeaves,vec3(tex,type),-.367);
    float cut=.412-.188*smoothstep(37.,196.,depth);
    if(type==1.)cut-=.062;
    if(type>7.5||type==6.)cut-=.076+.074*smoothstep(11.,45.,depth);
    if(type==11.)cut*=.742;
    if(leaf.a<cut)discard;
    return leaf;
}
#endif
uniform vec4 uTracks[8];
uniform vec3 uFocus;
uniform vec4 uMode;
uniform float uMirrored;
#ifdef GLAZING
uniform sampler2D uSceneColor;
uniform sampler2D uSceneDepth;
#endif
#ifdef ALPINE
uniform sampler2D uAlps;
uniform float uErosion;
#endif
out vec4 frag;
void main(){
    if(uMirrored>.5&&wPos.y<-.033)discard;
    vec3 N=normalize(wNorm);
    if(!gl_FrontFacing)N=-N;
    vec3 base=color;
    float metal=props.x,rough=props.y,em=props.z*16.,ao=props.w;
    float translucency=0.;
    float exposureToSun=1.;
    float depth=length(wPos-cameraPosition);
    #if !defined(RIG) && !defined(TERRAIN) && !defined(DISTANT) && !defined(MEADOW)
    // Feather intervening tree branches, hanging foliage and props in the camera corridor.
    if(depth<30.&&uMirrored<.5&&tex.x<126.&&tex.x> -126.){
        vec3 path=uFocus-cameraPosition;
        float t=dot(wPos-cameraPosition,path)/max(.1,dot(path,path));
        float edgeDistance=length((wPos-cameraPosition)-path*t);
        float radius=mix(.721,1.63,clamp(t,.0,1.));
        radius*=mix(.479,1.,smoothstep(1.2,5.46,length(path)));
        #if defined(BARK) || defined(FOLIAGE)
          // Low branches near the pivot can be in front of the shoulders
          // even at the end of the camera ray. Feather just outside them.
          radius*=1.252;
          // A climber fills the shot vertically. Leave branches visible
          // around the flank, with a clear line up to the face and claws.
          vec3 d=(wPos-cameraPosition)-path*t;
          d.y*=1.-.373*uMode.y*smoothstep(.151,.48,d.y);
          edgeDistance=length(d);
          float keep=max(smoothstep(.766*radius,radius,edgeDistance),smoothstep(.873,1.033,t-.072*uMode.y));
        #elif defined(RUIN)
          // The rider can be almost level with a cornice. Hold a clear
          // sightline until the occluder is close to the saddle itself.
          radius*=1.211;
          float keep=max(smoothstep(.744*radius,radius,edgeDistance),smoothstep(.781,.955,t));
        #else
          float keep=max(smoothstep(.72*radius,radius,edgeDistance),smoothstep(.647,.86,t));
        #endif
        float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(keep<stipple)discard;
    }
    #endif
    #ifdef DEPTH_ONLY
      #ifdef FOLIAGE
        // Wind-blown litter can tear at the edges. Let the full material
        // handle those few fragments and mask the remaining canopy here.
        if(tex.x< -126.)discard;
        if(leafType>.02&&leafType<.791)leafCoverage(floor(leafType*16.-.5),depth);
      #endif
      frag=vec4(0.);
    #else
    #if defined(TERRAIN) || defined(CRAG)
        geology(wPos,N,depth,base,N,rough,ao);
        #ifdef TERRAIN
        float hoof=0.;
        for(int i=0;i<8;i++){
            vec2 d=(wPos-uTracks[i].xyz).xz*vec2(1.,.8);
            hoof=max(hoof,(1.-smoothstep(.04,.13,dot(d,d)))*uTracks[i].w);
        }
        base*=1.-.26*hoof;
        #endif
    #endif
    #ifdef RUIN
        vec3 behindGlass=vec3(0.);
        if(em>8.9&&em<10.1){
            behindGlass=glazing(wPos,tex,depth,em>9.5,base,N,metal,rough,ao);
            em=-1.;
        }
        if(tex.x< -140.){
            // Fresh fractures on flakes of feldspar and basalt are bright
            // against the weathered sides. No soil layer on a loose chip.
            vec3 grain=texture(uNoise,wPos.xz*1.064+vec2(wPos.y*.843)).rgb;
            float top=smoothstep(.036,.87,N.y);
            float fresh=smoothstep(.49,.69,grain.r*.831+grain.b*.163)*top;
            base*=(.649+.347*top+.416*(grain.r-.5))*(1.+.112*fresh);
            N=normalize(N+.162*vec3(grain.x-.49,0.,grain.z-.73));
            rough=.799-.374*fresh;
            ao*=.619+.32*top;
        }else if(em==0.){
            if(tex.x>181.5&&tex.x<190.)marine(wPos,N,tex,depth,base,N,metal,rough,ao);
            else masonry(wPos,N,depth,base,N,metal,rough,ao);
        }
        if(tex.x>126.&&tex.x<128.&&depth<84.)flagstone(wPos,tex,depth,base,N,rough,ao,wNorm.y);
          if(tex.x>=64.99&&tex.x<=66.01&&props.z>.46&&props.z<.48){
              float x=tex.x-65.;
              float rib=.5+.5*sin(x*25.1327+tex.y*.184);
              float tape=1.-smoothstep(.018,.022+fwidth(tex.y),abs(tex.y-.757));
              base*=.89+.166*rib;
              base=mix(base,vec3(.663,.568,.371),.731*tape);
              rough=.856;translucency=.36;em=0.;
          }
        if(tex.x>239.&&wNorm.y>.66)
            behindGlass+=almanac(tex,wPos,base,metal,rough);
        if(tex.x>126.&&dot(wPos.xz,wPos.xz)<8.11&&wNorm.y>.62)
            sundial(wPos,N,base,metal,rough,em);
    #endif
    #if defined(ALPINE) || defined(TERRAIN)
      float span=max(abs(wPos.x),abs(wPos.z+160.));
      float apron=smoothstep(394.,510.,span);
      vec3 dx=dFdx(wPos),dy=dFdy(wPos);
      if(apron>0.){
        vec3 n=normalize(wNorm);
        float runoff=0.;
        float openness=1.;
        #ifdef ALPINE
        // Signed octahedral slopes and long-range solar visibility. The
        // distance field here has a finer pitch than the silhouette mesh.
        float high=uErosion*smoothstep(512.,631.,span)*(1.-smoothstep(1190.,1280.,span));
        vec2 address=((wPos.xz+vec2(1280.,1440.))*(1536./2560.)+.5)/1537.;
        vec4 wind=texture(uAlps,address,-.346);
        vec2 slope=(wind.rg*255.-128.)/127.;
        vec3 relief=normalize(vec3(slope.x,max(.016,1.-abs(slope.x)-abs(slope.y)),slope.y));
        n=normalize(mix(n,relief,high*.981));
        exposureToSun=mix(1.,wind.b,high);
        openness=mix(1.,wind.a,high);
        runoff=tex.x*high;
        #endif
        vec3 axis=vec3(.01273,.02771,.01273);
        vec3 plate=minerals(wPos*.317);
        vec2 line=vec2(wPos.x*.827+wPos.z*.493,wPos.y+wPos.x*.347-wPos.z*.147);
        vec4 bed=texture(uNoise,line*vec2(.00315,.0213)+.049*plate.xy);
        vec4 grit=texture(uNoise,line*vec2(.0317,.146)+.069*bed.rb);
        SurfaceData rock=strata(1.,wPos*axis+.133*plate,dx*axis,dy*axis,weightsAt(n));
        float deposit=.356*(rock.height-.461)+.193*(grit.r-.483)+.22*(bed.r-.497);
        float height=wPos.y+34.*(plate.r-.488)+26.*(bed.r-.531)+73.*deposit;
        float thaw=dot(n,uSun);
        float catchment=.621*runoff+.409*(1.-openness);
        float alpine=smoothstep(99.,274.,height);
        float altitude=smoothstep(213.,427.,height);
        float snowline=height+59.*catchment-16.*thaw;
        float shelf=n.y+deposit+.167*catchment-.081*thaw;
        float snow=smoothstep(.764,.902,shelf+.278*alpine+.298*altitude)*smoothstep(151.,255.,snowline);
        float meadow=smoothstep(.616,.892,shelf+.13*plate.r-.068)*(1.-smoothstep(56.,169.,height));
        vec3 tones=mix(vec3(.252,.305,.353),vec3(.449,.418,.382),smoothstep(.35,.695,plate.r+.062*bed.b));
        vec3 granite=temper(rock.albedo,.29)*.547+tones*.406;
        float scree=smoothstep(.32,.72,bed.x+.146*n.z);
        vec3 scrub=mix(vec3(.163,.231,.147),vec3(.33,.367,.189),scree);
        vec3 cliff=mix(granite,scrub,meadow);
        cliff*=clamp(.946+deposit*1.221+.673*(bed.r-.514)-.197*catchment,.289,1.286);
        vec3 ice=mix(vec3(.621,.727,.793),vec3(.904,.951,.993),openness);
        ice*=clamp(1.+deposit*.435,.861,1.093);
        base=mix(base,mix(cliff,ice,snow),apron);
        vec3 ridge=detailNormal(n,rock.slope*(.942-.78*snow));
        N=normalize(mix(N,ridge,apron));
        rough=mix(rough,.926-.11*snow,apron);
        ao=mix(ao,(.197+.803*openness)*mix(.318+rock.ao*.682,1.,snow),apron);
      }
    #endif
    #ifdef BARK
        timber(tex,local,N,base,N,rough,ao);
    #endif
    #ifdef HARD
        vec2 panelUV=vec2(local.x-local.z*.681,local.y+local.z*.537);
        vec4 grit=texture(uNoise,panelUV*.58);
        #if defined(MOUNT) || defined(WARDEN)
        bool draped=tex.x>=12.99&&tex.x<18.01;
        bool wovenSurface=tex.x>31.5||draped||(em==0.&&rough>.54&&metal<.12);
        if(wovenSurface){
            vec2 thread=tex.x>31.5?(tex-vec2(32.,0.))*vec2(.201,1.648):
                draped?vec2((tex.x-13.)*.978,tex.y*.234):panelUV;
            vec3 facing=normalize(cameraPosition-wPos);
            float pile=pow(1.-sat(dot(facing,N)),3.6);
            vec2 cells=thread*vec2(419.,373.);
            vec2 size=fwidth(cells);
            float resolve=1.-smoothstep(.196,.684,max(size.x,size.y));
            vec3 warp=texture(uNoise,thread*vec2(.647,8.2)).rgb;
            vec3 weft=texture(uNoise,thread*vec2(8.26,2.14)).rgb;
            vec2 knit=cos(6.28318*(cells+.151*warp.xy));
            float fibre=knit.x*knit.y*resolve;
            float wear=.127*(warp.r-.51)+.171*(weft.x-.51);
            base*=.964+wear+fibre*.108;
            base+=vec3(.138,.108,.096)*pile;
            rough=clamp(rough+.154*wear+.054*fibre,.48,.941);
            vec2 dp=dFdx(thread),dq=dFdy(thread);
            vec3 T=dFdx(wPos)*dq.y-dFdy(wPos)*dp.y;
            vec3 B=dFdy(wPos)*dp.x-dFdx(wPos)*dq.x;
            float tangent=sign(dp.x*dq.y-dp.y*dq.x)*inversesqrt(max(max(dot(T,T),dot(B,B)),1.e-23));
            N=normalize(N+(T*((weft.r-.5)*.215+fibre*.121)+B*((warp.r-.5)*.143+knit.x*.079*resolve))*tangent);
        }else if(em==0.&&tex.x<8.01)coat(local,normalize(partNormal),partFrame,tex,previousPart,depth,base,N,metal,rough,ao);
        #else
        vec4 grind=texture(uNoise,panelUV*vec2(.92,4.92));
        vec4 abrasion=texture(uNoise,panelUV*vec2(5.48,1.31)+.312);
        float wear=grit.r*.756+grind.r*.448;
        float chip=(1.-smoothstep(.321,.381,wear))*(1.-grit.y*.74);
        float score=smoothstep(.72,.766,abrasion.x)*smoothstep(.44,.61,grind.r);
        float groove=(1.-smoothstep(.015,.16,abs(abrasion.r-.23)))*.13;
        base*=clamp(.938+.092*grit.z+.226*(grind.x-.52)+.133*(grit.x-.52)-groove,.63,1.18);
        rough=clamp(rough+.236*(grind.r-.493)+.154*(grit.r-.49),.131,.96);
        if(em==0.) {
            float scuff=max(chip,score*.926);
            base=mix(base,vec3(.416,.419,.411),scuff);
            metal=mix(metal,.82,scuff);
            N=normalize(N+vec3(grind.r-.5,abrasion.y-.93,grit.b-.71)*vec3(.047,.019,.021));
            if(metal>.142)finishMetal(panelUV,wNorm,depth,base,N,metal,rough,ao);
        }
        #endif
        #ifdef MOUNT
        if(tex.x>31.5){
            // Woven silk. Gold couching follows the cloth coordinates, with a
            // sun between the two tapering borders near the split hem.
            vec2 cloth=tex-vec2(32.,0.);
            float edge=min(cloth.x,1.-cloth.x);
            float du=max(.002,fwidth(cloth.x));
            float hem=1.-smoothstep(.008,.012+du,abs(edge-.104));
            float selvedge=1.-smoothstep(.027,.041+du,edge);
            vec2 emblem=(cloth-vec2(.5,.824))*vec2(1.,8.);
            float diamond=abs(emblem.x)+abs(emblem.y)*.64;
            float seal=1.-smoothstep(.012,.024+du,abs(diamond-.301));
            seal+=1.-smoothstep(.048,.069+du,length(emblem));
            seal+=1.-smoothstep(.009,.018+du,abs(length(emblem)-.162));
            float seam=1.-smoothstep(.005,.011+du,abs(diamond-.403));
            float fibre=texture(uNoise,cloth*vec2(4.7,8.21)).r;
            float bend=sin(cloth.x*16.1+cloth.y*2.02);
            base*=vec3(.94,.78,.85)*(.928+.071*bend+.257*(fibre-.51));
            base=mix(base,vec3(.448,.045,.034),.66*selvedge);
            float gilt=sat(hem+seal+seam*.65);
            base=mix(base,vec3(1.,.69,.257),gilt*.92);
            rough=.918-.463*gilt;
            em=.074+.146*gilt;
            metal=.017+.276*gilt;
            translucency=.43;
        }else if(tex.x>=21.99&&tex.x<25.01){
            bool eye=tex.x>23.51;
            vec2 p=(tex-vec2(eye?24.5:22.5,.5))*2.;
            float angle=atan(p.y,p.x+1.e-6);
            float r=length(p),width=min(.42,fwidth(r));
            float ring=1.-smoothstep(.012,.038+width,abs(r-.811));
            float narrow=1.-smoothstep(.006,.018+width,abs(r-.923));
            float radial=sin(angle*61.+2.*sin(23.*r))*.43+sin(angle*19.-4.*r)*.31;
            float blades=smoothstep(.058,.913,fract(angle*1.59155-r*.72+uTime*.083));
            float pupil=eye?length(p*vec2(1.251+uMode.w*.361,.756)):r;
            float shade=1.-smoothstep(.266,.364+width,pupil);
            float filament=mix(.814+.173*radial+.138*blades,.84,smoothstep(.025,.152,width));
            float band=smoothstep(.016,.686,r)*(1.-smoothstep(.58,.778+width,r));
            float light=filament*(.511+band*.547)*(1.-.934*shade)*(1.-smoothstep(.616,.824,r));
            light+=.849*ring+.35*narrow;
            if(!eye)light=.421*light+.96*(1.-smoothstep(.192,.471,r));
            else light*=.822+.148*(1.-r)+.362*radial;
            float flux=1.+.053*sin(uTime*2.331+previousPart*.163)+.43*uFlash;
            vec3 cold=mix(vec3(.12,.538,.583),vec3(.61,1.,.992),light);
            vec3 hot=mix(vec3(.59,.212,.072),vec3(1.,.741,.284),light);
            vec3 film=mix(cold,hot,uMode.w);
            base=mix(vec3(.026,.076,.1),film,sat(light*2.21));
            metal=.389+.269*shade;
            em=light*flux*(eye?2.126:2.734);
            rough=.139;
        }else if(tex.x>=18.99&&tex.x<20.01){
            vec2 lens=tex-vec2(19.,0.);
            float x=abs(lens.x-.5)*2.;
            float edge=min(1.-x,min(lens.y,1.-lens.y));
            float iridescence=smoothstep(.07,.791,lens.y-.165*x);
            vec3 V=normalize(cameraPosition-wPos);
            float nv=sat(dot(V,N));
            base=mix(vec3(.081,.134,.152),vec3(.15,.324,.368),iridescence);
            base=mix(base,vec3(.398,.257,.17),(1.-nv)*.646);
            rough=.106+.034*grit.x;
            float glint=.72-.116*x+sin(x*3.62)*.045;
            float seal=smoothstep(.003,.087,edge);
            ao*=.41+.59*seal;
            float du=min(.152,fwidth(lens.y));
            float strip=1.-smoothstep(.005,.019+du,abs(lens.y-glint));
            float eyes=strip*smoothstep(.11,.221,x)*(1.-smoothstep(.645,.938,x));
            float etch=smoothstep(.709,.782,x)*smoothstep(.29,.49,lens.y)*(1.-smoothstep(.558,.587,lens.y));
            etch*=smoothstep(.34,.75,cos(99.*x-5.*lens.y));
            float glow=sat(eyes+etch*.6)*seal;
            base=mix(base,vec3(.196,.784,.842),glow);
            em=glow*1.52;
            metal=.711-.32*glow;
        }else if(tex.x>=12.99&&tex.x<14.01){
            float ribbon=1.-smoothstep(.002,.009+fwidth(tex.y),abs(tex.y-.875));
            float edge=1.-smoothstep(.006,.015+fwidth(tex.y),abs(tex.y-.938));
            float stitch=smoothstep(.35,.52,sin(tex.x*546.));
            float gilding=edge*.578+ribbon*stitch*.38;
            base=mix(base,vec3(.968,.583,.194),gilding);
            rough=.815-.36*gilding;
            translucency=.194;
        }else if(em>0.&&base.b>base.r*1.21){
            vec3 plasma=vec3(1.,.401,.104)+.364*vec3(0.,base.r,base.r);
            base=mix(base,plasma,uMode.w);
            base.g+=uMode.y*.112-uMode.z*.101;
            em*=1.+.168*uMode.w+.251*uMode.z;
        }else if(metal>.23&&metal<.52&&base.r>.582&&base.g>.56){
            // Brushed and worn edges collect a warm rim at grazing angles.
            float rim=pow(1.-sat(dot(N,normalize(cameraPosition-wPos))),3.);
            base=mix(base,vec3(.35,.37,.35),uMode.w*.423);
            base+=rim*vec3(.166,.129,.084);
            rough-=.032;
        }
        if(wet>.012&&em<.621){
            // Droplets cling to rigid panel coordinates. Small beads vanish
            // with distance, leaving the brighter reflection of the wet film.
            vec2 st=panelUV*vec2(26.,22.);
            vec2 cell=floor(st);
            vec3 bead=textureLod(uNoise,cell*.0689,0.).rgb;
            vec2 d=fract(st)-.5-.49*(bead.xy-.5);
            d.y*=.849+.131*grit.z;
            float spot=1.-smoothstep(.117,.226,length(d));
            spot*=wet*smoothstep(.431,.673,bead.x)*(1.-smoothstep(4.,11.,depth));
            float film=wet*(.847+.137*grit.z);
            base*=1.-film*(.22-.112*metal);
            rough=mix(rough,max(.096,rough*.365),film);
            N=normalize(N+spot*vec3(d.xy,-d.x+d.y)*1.561);
        }
        #endif
        em*=.65+.071*sin(uTime*3.1+local.z*2.7)+.64*uFlash;
        #ifdef WARDEN
          // A convex amber glass cover. Parallax separates the etched
          // perimeter on its front face from the luminous iris underneath.
          if(tex.x>21.99&&tex.x<25.01){
            bool major=tex.x>23.51;
            vec2 uv=(tex-vec2(major?24.5:22.5,.5))*2.;
            vec3 view=normalize((cameraPosition-wPos)*partFrame);
            float outer=length(uv);
            vec2 st=uv+vec2(view.x,-view.y)*.217*(1.-outer*outer);
            float radius=length(st);
            float a=atan(st.y,st.x+1.e-6);
            float aa=clamp(fwidth(radius),.002,.24);
            float burn=1.-uBurnout;
            float pupil=major?.376-.137*uCharge:.147;
            float width=1.-smoothstep(.041,.194,aa);
            float ring=1.-smoothstep(.014,.042+aa,abs(radius-pupil));
            float whorl=a*1.43239-.679*radius+.153*uCharge;
            float relief=.61+.28*smoothstep(.011,.827,fract(whorl));
            float fibre=.32*sin(57.*a+3.*cos(18.*radius))+.226*cos(33.*a-7.*radius);
            float ember=mix(.739,relief+.347*fibre,width);
            float filament=1.-smoothstep(.014,.048+aa,abs(radius-.694));
            float engraving=1.-smoothstep(.012,.028+aa,abs(outer-.923));
            float scale=1.-smoothstep(.009,.029+aa,abs(outer-.808));
            float stepper=.731+.269*smoothstep(-.43,.167,cos(64.*a));
            float iris=smoothstep(pupil-.02,pupil+.061+aa,radius)*(1.-smoothstep(.489,.663+aa,radius));
            float glow=.834*iris*ember+.617*ring+.281*filament+.116*engraving+.274*scale*stepper;
            if(major)glow+=.528*uCharge*exp(-72.*radius*radius);
            else glow+=.438*(1.-smoothstep(.138,.467,radius));
            vec3 glaze=mix(vec3(.058,.083,.107),vec3(.421,.123,.061),burn*ember);
            glaze=mix(glaze,vec3(.066,.081,.095),1.-smoothstep(pupil-.034,pupil,radius));
            vec3 brass=mix(vec3(.941,.196,.043),vec3(1.,.731,.297),sat(1.18*ring+.49*uCharge));
            base=mix(glaze,brass,sat(glow*1.921*burn));
            metal=.417+.255*engraving;
            rough=.118+.032*grit.x;
            em=glow*(2.36+3.49*uCharge);
          }else em*=.617+.816*uCharge;
          base*=1.-uBurnout*(em>.1?.92:.29);
          em*=1.-uBurnout;
          rough+=.16*uBurnout;
        #endif
    #endif
    #ifdef FOLIAGE
      vec3 foliageN=normalize(wNorm);
      translucency=.71;
      if(tex.x< -126.&&depth<25.){
        // Converging pairs of dry veins follow the actual fold. The
        // margin becomes brittle first, leaving irregular dark nicks.
        vec2 st=tex+vec2(128.,0.);
        float across=abs(st.x-.5)*2.;
        float seed=dot(color,vec3(.92,.48,.681));
        vec3 fox=texture(uNoise,st*vec2(.208,.395)+vec2(.732,.409)*seed).rgb;
        float margin=across+.133*fox.r+.057*sin(st.y*79.+seed*16.);
        float torn=smoothstep(.822,1.136,margin);
        float brittle=smoothstep(.671,.981,1.-fox.b+fox.r*.67);
        float spots=1.-smoothstep(.206,.368,fox.r+.13*(fox.b-.46));
        float fray=.78*torn+.326*brittle;
        float branch=7.68*st.y+.168*st.x-1.16*across*(1.16-.42*across)+.071*fox.r;
        float filterWidth=min(1.,max(fwidth(st.y),fwidth(st.x))*.932);
        float veins=1.-smoothstep(.009,.072+filterWidth*2.,abs(fract(branch)-.5));
        float mid=1.-smoothstep(.021,.044+filterWidth,across);
        vec3 stain=mix(vec3(.694,.526,.331),vec3(1.161,1.142,.901),fox.r);
        base*=stain*(1.-.55*spots-.551*fray);
        base=mix(base,vec3(.823,.643,.338)*(.649+.282*fox.r),(.623*mid+.296*veins)*(1.-smoothstep(.017,.143,filterWidth)));
        rough=.583+.272*fox.r;
        translucency=.239;
        if(margin+.086*brittle>1.102)discard;
      }else if(leafType>.02&&leafType<.791){
        float type=floor(leafType*16.-.5);
        vec2 gx=dFdx(tex),gy=dFdy(tex);
        vec3 px=dFdx(wPos),py=dFdy(wPos);
        vec4 leaf=leafCoverage(type,depth);
        vec3 relief=leaf.rgb/leaf.a;
        float pigment=clamp(relief.r*1.339,.133,1.256);
        base*=pigment*mix(vec3(.902,.951,1.07),vec3(1.062,1.022,.876),smoothstep(.46,1.09,pigment));
        // Account for both the orientation of each branch and the curl
        // of the individual leaf, including its transmission of sunlight.
        vec2 bend=relief.gb*2.-1.;
        float s=sign(gx.x*gy.y-gx.y*gy.x);
        vec3 ex=px*gy.y-py*gx.y,ey=py*gx.x-px*gy.x;
        vec3 side=ex*inversesqrt(max(dot(ex,ex),1.e-22));
        vec3 up=ey*inversesqrt(max(dot(ey,ey),1.e-22));
        vec3 tipped=(bend.x*side+bend.y*up)*s;
        foliageN=detailNormal(foliageN,tipped*1.236);
        float transmission=smoothstep(.314,1.,pigment);
        translucency=(type==1.?.48:.78)*(.647+.47*transmission);
        rough=.876-.251*transmission;
        if(type==6.||type==11.){
          // Fine grasses have a pale cuticle but no polished leaf lobe.
          rough=.896;
          translucency*=.618;
          base*=vec3(.879,.979,.953);
        }
      }
      N=normalize(mix(foliageN,vec3(0.,1.,0.),.211));
      #ifdef MEADOW
        if(leafType>.79&&leafType<.84){
          // The crease and long fine fibres of a grass blade.
          vec2 thread=vec2(tex.x*.237+.483*local.x,local.y*.101+local.z);
          float vein=texture(uNoise,thread).r;
          float mid=1.-smoothstep(.024,.081+min(.251,fwidth(tex.x)),abs(tex.x-.5));
          float axis=sin(tex.x*18.85+vein);
          float warmth=smoothstep(.426,.969,tex.y);
          base*=1.+.179*(vein-.51)+.071*mid+.034*axis;
          base*=mix(vec3(.916,.969,.903),vec3(1.071,1.02,1.117),warmth);
          N=normalize(N+vec3(axis,0.,mid-.5)*.136);
          rough=.631+.214*vein;
          translucency=.368+.264*warmth;
        }else if(leafType>.84&&leafType<.91){
          float silk=texture(uNoise,vec2(tex.x*.261,tex.y*.051+local.x)).r;
          float furrow=sin(tex.x*37.69+silk*3.)*smoothstep(.17,.91,tex.y);
          base*=1.+.2*(silk-.5)+.064*furrow;
          if(base.g<base.r*.602)base*=vec3(.947,.814,.819);
          N=normalize(foliageN+vec3(furrow,.074,silk-.41)*.136);
          rough=.824;
          translucency=1.13;
        }else if(leafType>.91)translucency=.526;
        else if(leafType<.79)N=normalize(mix(N,vec3(0.,1.,0.),.212));
      #endif
    #endif
    #ifdef RUIN
      vec3 inlay=vec3(0.);
      if(em>=12.){
        float night=uNight*(em-12.);
        float pulse=sin(uTime*1.52+wPos.x*.064+wPos.z*.063);
        vec3 tint=base.r>base.b?vec3(1.,.421,.116):vec3(.034,.552,1.);
        float mask=.87+.13*pulse;
        if(em<12.28){
          float row=smoothstep(.731,1.,tex.y);
          mask*=.042+row*.825;
        }
        inlay=tint*night*mask;
        em=0.;
      }
    #endif
    base=srgb(clamp(base,0.,1.25));
    vec3 c=lighting(wPos,N,base,metal,rough,ao,translucency,exposureToSun);
    c+=base*max(0.,em);
      #ifdef PRISM
      if(tex.x>165.){
        vec3 glass=lensLight(local,wPos,int(tex.x-159.5));
        c=mix(glass,vec3(4.691,2.539,.694),smoothstep(25.,84.,depth));
      }
      #endif
    #ifdef RUIN
      c+=inlay+behindGlass;
    #endif
    if(uPulse.w>.01){
        vec3 dp=wPos-uPulse.xyz;
        float d=abs(length(dp)-uPulse.w);
        float light=exp(-d*2.3)*sat(1.5-uPulse.w/22.);
        // The shock travels along the ground. Tint the lower branches and
        // allow leaf colour and normal variations to survive the flash.
        #if defined(FOLIAGE) || defined(BARK)
            light*=mix(.63,.08,smoothstep(1.1,6.3,abs(dp.y)));
            light*=(.27+base.g)*(.84+.16*dot(N,normalize(.0001-dp)));
        #endif
        c+=vec3(.18,1.66,2.25)*light;
    }
    float hit=length(wPos-uBlast.xyz);
    c+=vec3(2.8,.68,.147)*uBlast.w/(1.+hit*hit*.49);
    frag=vec4(fogged(c,wPos),1.);
    #ifdef GLAZING
      // The rib lattice is opaque. Its old green float glass is rendered
      // after the opaque pass, with just enough distortion to split a
      // fine outline, absorption through the edges and a reflected sky.
      vec3 V=normalize(cameraPosition-wPos);
      vec2 st=gl_FragCoord.xy/vec2(textureSize(uSceneColor,0));
      vec2 coord=wPos.xz+wPos.y*vec2(.23,.67);
      vec3 bubble=texture(uNoise,coord*.071).rgb;
      vec3 film=texture(uNoise,coord*.489).rgb;
      float edge=min(min(tex.x,tex.y),min(1.-tex.x,1.-tex.y));
      float soot=1.-smoothstep(.012,.078+.123*bubble.r,edge+.022*film.g);
      vec3 ng=normalize(N+.061*(bubble-.5)+.016*(film-.5));
      if(dot(ng,V)<0.)ng=-ng;
      float nv=sat(dot(ng,V));
      float fr=.062+.887*pow(1.-nv,4.37);
      vec3 eye=reflect(-V,ng);
      vec2 offset=vec2(viewMatrix*vec4(ng,0.))*.002+(.0034*bubble.rg-.0017);
      offset*=1.-smoothstep(19.,111.,depth);
      vec2 sampleAt=clamp(st+offset,vec2(.001),vec2(.999));
      if(texture(uSceneDepth,sampleAt).r<gl_FragCoord.z)sampleAt=st;
      vec3 through=texture(uSceneColor,sampleAt).rgb;
      float ray=1./max(.531,nv);
      vec3 pigment=mix(vec3(.322,.711,.59),vec3(.73,.89,.87),.61*bubble.r+color.g);
      vec3 transmission=pow(pigment,vec3(ray*(.731+.737*soot+.297*film.g)));
      vec3 env=skyLight(normalize(vec3(eye.x,abs(eye.y),eye.z)),1.4+soot*3.);
      env*=.23+.77*smoothstep(-.148,.21,eye.y);
      if(uLocalReflection>.1){
        vec3 correction=wPos-uPlayer-vec3(.0,1.94,0.);
        vec3 direction=normalize(eye+.426*correction/max(17.,length(correction)));
        vec3 valley=textureLod(uProbe,direction,.56+2.643*soot+.819*film.g).rgb;
        env=mix(env,valley,.926*(1.-smoothstep(26.,91.,depth)));
      }
      vec3 window=mix(through*transmission,fogged(env,wPos),fr);
      vec3 scatter=fogged(c,wPos);
      window+=.261*scatter+vec3(.007,.025,.027)*(1.-uNight);
      frag=vec4(mix(window,scatter,soot*.717),.864);
    #endif
    #ifdef RIG
      frag.a=previousPart;
    #elif defined(FOLIAGE) || defined(FLOCK)
      frag.a=2.;
    #endif
    #endif
}
