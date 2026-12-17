// Two aligned texture arrays. Each lookup returns visible colour and
// displacement, plus a signed normal gradient, roughness and local occlusion.
precision highp sampler2DArray;
uniform sampler2DArray uBaseMaps;
uniform sampler2DArray uReliefMaps;
struct SurfaceData {
    vec3 albedo;
    float height;
    vec3 slope;
    float rough;
    float ao;
};
SurfaceData blendSurface(SurfaceData a,SurfaceData b,float f){
    return SurfaceData(mix(a.albedo,b.albedo,f),mix(a.height,b.height,f),mix(a.slope,b.slope,f),
        mix(a.rough,b.rough,f),mix(a.ao,b.ao,f));
}
vec3 detailNormal(vec3 N,vec3 slope){
    // Project the slope into the tangent plane before adding detail. This
    // keeps a flat normal map flat even at corners where three charts meet.
    return normalize(N+slope-N*dot(N,slope));
}
SurfaceData planeData(float layer,vec2 uv,vec2 dx,vec2 dy){
    vec4 col=textureGrad(uBaseMaps,vec3(uv,layer),dx,dy);
    vec4 mat=textureGrad(uReliefMaps,vec3(uv,layer),dx,dy);
    return SurfaceData(col.rgb,col.a,vec3(mat.rg*2.-1.,0.),mat.b,mat.a);
}
SurfaceData groundData(float layer,vec2 uv,vec2 dx,vec2 dy){
    SurfaceData data=planeData(layer,uv,dx,dy);
    data.slope=data.slope.xzy;
    return data;
}
// World-aligned projection. Explicit gradients allow a face to skip all
// projections whose contribution to its final normal is negligible.
SurfaceData strata(float layer,vec3 st,vec3 dx,vec3 dy,vec3 weights){
    vec4 colour=vec4(0.);
    vec2 aux=vec2(0.);
    vec3 slope=vec3(0.);
    if(weights.x>.002){
        SurfaceData s=planeData(layer,st.zy,dx.zy,dy.zy);
        colour+=vec4(s.albedo,s.height)*weights.x;
        aux+=vec2(s.rough,s.ao)*weights.x;
        slope+=s.slope.zyx*weights.x;
    }
    if(weights.y>.002){
        SurfaceData s=planeData(layer,st.xz,dx.xz,dy.xz);
        colour+=vec4(s.albedo,s.height)*weights.y;
        aux+=vec2(s.rough,s.ao)*weights.y;
        slope+=s.slope.xzy*weights.y;
    }
    if(weights.z>.002){
        SurfaceData s=planeData(layer,st.xy,dx.xy,dy.xy);
        colour+=vec4(s.albedo,s.height)*weights.z;
        aux+=vec2(s.rough,s.ao)*weights.z;
        slope+=s.slope*weights.z;
    }
    return SurfaceData(colour.rgb,colour.a,slope,aux.x,aux.y);
}
vec3 weightsAt(vec3 n){
    vec3 w=n*n;
    w=w*w*w;
    return w/max(.0001,dot(w,vec3(1.)));
}
vec3 temper(vec3 c,float amount){return mix(vec3(lum(c)),c,amount);}

// Break up long runs of identical materials using a wider ground survey.
vec3 minerals(vec3 pos){
    vec2 p=vec2(pos.x+.53*pos.z,pos.z*.847-pos.y);
    return texture(uNoise,p*.004947).rgb;
}
vec3 seam(vec3 pos){
    vec2 p=vec2(pos.x+.793*pos.z-pos.y*.074,pos.z*.448+pos.y);
    return texture(uNoise,p*.0396).rgb;
}
#ifdef TERRAIN
uniform sampler2D uGrout;
void turf(inout SurfaceData rock,vec3 p,vec3 dx,vec3 dy,vec3 n,vec3 seed,vec3 tint,float dist){
    float up=smoothstep(.541,.904,n.y+.237*(seed.r-.48)+.231*(rock.height-.57));
    if(up<.002)return;
    // The footpath and silty bank are painted into the continuous terrain.
    float path=smoothstep(-.028,.089,tint.r-tint.g+.051*(seed.r-.503));
    path=max(path,1.-smoothstep(.45,2.933,p.y));
    vec2 a=p.xz+seed.rb*.81;
    SurfaceData ground=groundData(4.,a*.057,dx.xz*.057,dy.xz*.057);
    float green=clamp(.092+(ground.albedo.g-ground.albedo.b)*1.84,.02,1.);
    vec3 grass=mix(vec3(.394,.339,.244),tint*vec3(.852,.872,1.08),green);
    ground.albedo=mix(grass,ground.albedo*vec3(.843,1.063,1.286),.452);
    ground.ao=mix(.813,1.,ground.ao);
    float close=1.-smoothstep(22.,77.,dist);
    ground.albedo=mix(ground.albedo,tint,.517*path*(1.-close));
    if(close>.01){
        SurfaceData dirt=groundData(5.,p.xz*.293,dx.xz*.293,dy.xz*.293);
        SurfaceData gravel=groundData(6.,p.xz*.217,dx.xz*.217,dy.xz*.217);
        float stones=smoothstep(.319,.878,.207+path*.374+.213*seed.b+.51*(gravel.height-.56));
        SurfaceData trail=blendSurface(dirt,gravel,stones);
        trail.albedo*=vec3(1.039,1.024,.976);
        float reveal=sat((.711-green)*.579+path+.122*(1.-trail.ao));
        ground.albedo=mix(ground.albedo*(.72+trail.height*.438),trail.albedo,reveal*close);
        ground.slope+=trail.slope*(.64+.259*path)*close;
        ground.ao*=mix(1.,.139+trail.ao*.861,close);
        ground.rough=mix(ground.rough,trail.rough,reveal*close);
    }
    // In the middle distance break up the hard cut from short grass to
    // bare earth. Dense shade stays cooler, with bright dry seed heads.
    vec4 growth=texture(uNoise,p.xz*.019+seed.rb*.093);
    float patchy=smoothstep(.355,.651,growth.r*.711+ground.height*.16+.153*seed.r);
    float topsoil=smoothstep(.16,.467,tint.g);
    float distanceMix=smoothstep(39.,126.,dist)*(1.-.754*path);
    vec3 dew=mix(vec3(.681,.738,.669),vec3(1.033,1.073,.916),patchy);
    dew*=mix(vec3(.629,.759,.642),vec3(1.031,1.02,.996),topsoil);
    ground.albedo*=mix(vec3(1.),dew,distanceMix);
    ground.ao*=1.-.139*distanceMix*(1.-growth.b);
    ground.slope*=.889;
    // Damp soil sits between the flagstones. The distance field comes
    // from the actual paving, including split corners and missing slabs.
    vec2 metres=vec2(.05,.00625);
    vec2 address=(p.xz+vec2(9.,114.))*metres;
    if(dist<124.&&abs(address.x-.5)<.5&&abs(address.y-.5)<.5){
      float joint=textureGrad(uGrout,address,dx.xz*metres,dy.xz*metres).r;
      float bank=smoothstep(.013,.727,joint);
      if(bank>.001){
        vec3 micro=textureGrad(uNoise,p.xz*.175,dx.xz*.175,dy.xz*.175).rgb;
        float damp=sat(.599*growth.r+.234*micro.r+.756*joint+.122*seed.z-.368);
        float shadow=smoothstep(.71,1.,joint+.107*(micro.r-.5));
        SurfaceData bankSoil=groundData(5.,p.xz*.643,dx.xz*.643,dy.xz*.643);
        float moss=smoothstep(.714,.982,damp+.295*(micro.b-.76)+.27*(growth.b-.716)-.166*shadow);
        vec3 film=mix(bankSoil.albedo*vec3(.642,.586,.523),vec3(.183,.236,.124)*(.662+.541*micro.b),moss);
        float cover=bank*(1.-smoothstep(58.,124.,dist));
        ground.albedo=mix(ground.albedo,film,cover*(.435+.514*damp));
        ground.ao*=1.-cover*(.211+.549*shadow);
        ground.slope+=cover*bankSoil.slope*.829;
        ground.rough=mix(ground.rough,.447,cover*damp);
      }
    }
    rock=blendSurface(rock,ground,up);
}
#endif
#if defined(TERRAIN) || defined(CRAG)
uniform vec4 uFalls[8];
void geology(vec3 pos,vec3 N,float dist,inout vec3 base,inout vec3 normal,inout float rough,inout float ao){
    vec3 width=weightsAt(N);
    vec3 seed=minerals(pos),grain=seam(pos);
    vec3 dx=dFdx(pos),dy=dFdy(pos);
    // The bedding planes dip across the valley. Sand and limestone collect
    // above harder, almost blue seams of rock in the shade of the river.
    vec2 bedChart=vec2(.526*pos.x+pos.z*.948,pos.y+.187*pos.x-.076*pos.z);
    vec3 bed=texture(uNoise,bedChart*vec2(.0042,.0231)+seed.xz*.09).rgb;
    vec3 aspect=vec3(.0287,.0414,.0287);
    vec3 at=pos*aspect+seed.zxy*.172;
    SurfaceData rock=strata(0.,at,dx*aspect,dy*aspect,width);
    float shale=smoothstep(.377,.671,seed.g*.446+.723*bed.r+.231*(grain.z-.6));
    vec3 minerals=mix(vec3(.876,.924,.981),vec3(1.081,1.011,.893),shale);
    float colour=lum(rock.albedo);
    float plant=smoothstep(.052,.235,rock.albedo.g-rock.albedo.b);
    vec3 stone=mix(rock.albedo,vec3(.277+colour*.393),.57)*minerals;
    rock.albedo=mix(stone,rock.albedo*vec3(.736,1.154,1.183),plant*.72);
    rock.slope*=.794;
    float close=1.-smoothstep(65.,201.,dist);
    float bank=1.-smoothstep(.52,6.48,pos.y);
    float spray=0.;
    for(int i=0;i<8;i++){
        vec4 f=uFalls[i];
        vec2 gap=vec2(max(0.,abs(pos.x-f.x)-.39*f.w),pos.z-f.z+2.7);
        float distance2=dot(gap,gap)+4.*max(0.,pos.y-f.y);
        spray=max(spray,1.-smoothstep(6.,152.,distance2));
    }
    float damp=max(bank,spray);
    float organic=.59*seed.r+.393*grain.r+.387*(bed.r-.5)+.16*damp;
    float growth=smoothstep(.584,.764,organic+.226*N.y+.139*(.63-rock.height)+.241*(1.-ao));
    vec3 lichen=mix(vec3(.142,.217,.092),vec3(.314,.377,.146),bed.r);
    rock.albedo=mix(rock.albedo,lichen*(.481+colour*1.03),.719*growth);
    if(close>.01){
        // A second, tighter projection follows the crest. A constant small
        // warp prevents a repeated fissure from continuing up a sheer face.
        vec3 chart=pos*.128+seed.yxz*.321+bed*.044;
        SurfaceData grit=strata(2.,chart,dx*.128,dy*.128,width);
        vec3 patina=grit.albedo*vec3(.864,1.016,1.17)*minerals;
        growth=smoothstep(.573,.713,organic+.246*N.y+.251*(.543-grit.height)+.24*(1.-ao));
        if(growth>.01||organic>.397){
            SurfaceData moss=strata(3.,pos*.237+seed.yzx*.179,dx*.237,dy*.237,width);
            float spore=smoothstep(.064,.213,moss.albedo.g-moss.albedo.b);
            float cover=sat(.894*growth+.658*spore*smoothstep(.393,.621,organic));
            vec3 patinaMoss=mix(moss.albedo,lichen*(.549+1.697*lum(moss.albedo)),.731);
            patina=mix(patina,patinaMoss,cover);
            grit=blendSurface(grit,moss,.281+.63*cover);
        }
        rock.albedo=mix(rock.albedo,patina*clamp(.612+colour*1.088,.61,1.442),.723*close);
        rock.slope+=grit.slope*close*1.253;
        rock.ao*=mix(1.,grit.ao,close);
        if(dist<23.&&uQuality>.48){
            float near=1.-smoothstep(6.,23.,dist);
            SurfaceData grainy=strata(2.,pos*.816,dx*.816,dy*.816,width);
            rock.slope+=grainy.slope*.789*near;
            rock.albedo*=1.+(grainy.albedo.g-.342)*.781*near;
            rock.ao*=mix(1.,grainy.ao,.594*near);
        }
    }
    #ifdef TERRAIN
      turf(rock,pos,dx,dy,N,seed,base,dist);
    #else
      rock.albedo*=mix(vec3(1.),base*2.18,.358);
    #endif
    float waterLine=smoothstep(.086,1.043,pos.y+.473*(grain.r-.46));
    float wet=max(1.-waterLine,spray*smoothstep(.126,.681,grain.g)*.897);
    float fissure=mix(.674,1.,smoothstep(.128,.542,rock.height));
    base=rock.albedo*(.879+seed.r*.147+bed.r*.157)*fissure*mix(1.,.481,wet);
    rough=mix(rock.rough,.187,wet);
    ao*=mix(.271,1.,rock.ao);
    normal=detailNormal(N,rock.slope);
}
#endif

#ifdef RUIN
uniform vec3 uTuned;
// One circuit per spire. The outer dials count the old civic measures
// while their index lines pass from the socket into the cable trenches.
vec3 almanac(vec2 address,vec3 p,inout vec3 base,inout float metal,inout float rough){
    float site=floor((address.x-224.)/64.);
    vec2 st=address-vec2(256.+64.*site,0.);
    float reach=site<.5?11.:site<1.5?14.:15.;
    float awake=site<.5?uTuned.x:site<1.5?uTuned.y:uTuned.z;
    float d=length(st);
    float t=atan(st.x,st.y);
    float f=clamp(fwidth(d),.001,.086);
    float outer=reach-d;
    float R=reach-3.017;
    float primary=abs(fract(t*1.27323954+.5)-.5)*.785398;
    float phi=primary*d;
    float fine=abs(fract(t*15.278874+.5)-.5)*.06544985*d;
    float minor=abs(fract(t*3.81971863+.5)-.5)*.26179939*d;
    float border=min(abs(d-R)-.024,abs(d-R+.644)-.014);
    float scale=min(max(fine-.013,abs(d-R+.122)-.187),max(minor-.02,abs(d-R+.288)-.342));
    float needle=max(min(phi-.023,abs(phi-.169)-.012),d-R+.741);
    float diamond=abs(abs(d-R+.339)*.837+phi-.648)-.037;
    float rim=max(outer-1.416,abs(phi-.268)-.021);
    float line=min(min(border,scale),min(needle,diamond));
    line=min(line,rim);
    float ink=(1.-smoothstep(-f,f,line))*min(1.,.073/f);
    float cut=1.-smoothstep(.017-f,.022+f,line);
    vec3 worn=texture(uNoise,p.xz*.169).rgb;
    float alloy=.346+.597*smoothstep(.196,.741,worn.r);
    vec3 colour=mix(vec3(.148,.288,.242),vec3(.894,.617,.252),alloy);
    base*=1.-cut*.729;
    base=mix(base,colour*(.716+.386*worn.g),ink);
    metal=mix(metal,.724,ink);
    rough=mix(rough,.369,ink*alloy);
    float lit=smoothstep(.0,.159,awake-(d-3.98)/(reach-3.98)*.794);
    float flare=lit*(1.-smoothstep(.11,.39,awake-(d-3.98)/(reach-3.98)*.781));
    vec3 dawn=site>1.5?vec3(.116,.873,1.21):vec3(1.431,.746,.216);
    return dawn*ink*alloy*(lit*(.51+.13*sin(d-.621*uTime))+.369*uNight+flare*3.436);
}
// A shallow glazed opening and a deep, unlit room share the same entrance
// coordinates. Intersect the view ray with all five inside faces, keeping
// the reflected mountain light on the outer surface of the window.
vec3 glazing(vec3 p,vec2 st,float dist,bool lamp,inout vec3 base,inout vec3 n,
             inout float metal,inout float rough,inout float ao){
    vec3 V=(cameraPosition-p)/max(.0001,dist);
    vec3 T=normalize(vec3(n.z,0.,-n.x));
    vec3 B=cross(n,T);
    float nv=max(.002,dot(V,n));
    float up=dot(T,p);
    vec2 edge=min(st,1.-st);
    float border=min(edge.x,edge.y);
    float clear=smoothstep(.0,.081,border);
    float lod=max(.0,log2(dist*.043));
    vec3 fleck=textureLod(uNoise,vec2(up,p.y)*.144,lod).rgb;
    vec3 drip=textureLod(uNoise,vec2(up*.467,p.y*.0136)+fleck.rb*.026,lod).rgb;
    vec4 grain=textureLod(uNoise,vec2(up,p.y)*1.676,lod+.39);
    float scale=drip.x*.513+.389*fleck.r+.132*(1.-clear)+.086*(1.-st.y)+.088*grain.r;
    float dirt=smoothstep(.521,.782,scale);
    n=normalize(n+(.0096+.017*dirt)*((drip.r-.511)*T+(fleck.r-.467)*B));
    vec3 R=reflect(-V,n);
    float ridge=textureLod(uNoise,R.xz*.178,lod).r;
    float sky=smoothstep(.371*ridge-.021,.403*ridge+.037,R.y);
    vec3 valley=mix(vec3(.046,.069,.034),vec3(.113,.139,.147),ridge);
    vec3 horizon=mix(valley,valley*vec3(.131,.177,.418),uNight);
    horizon=mix(horizon,skyLight(R,rough*4.+dirt*3.),sky);
    if(uLocalReflection>.5&&dist<107.){
        // Project into a finite volume centred on the capture point so
        // passing storefronts and branches slide across individual panes.
        vec3 delta=p-uPlayer-vec3(0.,1.94,0.);
        float hit=max(dot(delta,-R),.0)+mix(8.4,24.,smoothstep(6.,28.,dist));
        vec3 dir=normalize(delta+R*hit);
        vec3 glass=textureLod(uProbe,dir,clamp(.396+1.836*dirt+lod*.446,.26,4.87)).rgb;
        float influence=1.-smoothstep(24.,89.,length(delta));
        horizon=mix(horizon,1.61*min(vec3(6.),glass),.931*influence);
    }
    vec3 spec=horizon*(.119+.529*pow(1.-nv,4.))*(.623+1.956*base);
    float depth=.6;
    float band=.0;
    float room=1.;
    if(dist<146.||lamp){
        vec3 ray=vec3(-1.349*dot(T,V),-dot(B,V),nv*.62);
        vec3 origin=vec3(st,0.);
        vec3 inv=sign(ray)/max(abs(ray),.0001);
        vec3 hit=(step(vec3(0.),ray)-origin)*inv;
        hit=mix(vec3(1e4),hit,step(vec3(.0001),abs(ray)));
        float at=min(hit.x,min(hit.y,hit.z));
        vec3 wall=clamp(origin+at*ray,vec3(0.),vec3(1.));
        depth=wall.z;
        float silo=wall.x+wall.y*wall.z;
        float ceiling=smoothstep(.983,.999,wall.y);
        float recess=1.-smoothstep(.0,.047,min(abs(wall.y-.18),abs(wall.y-.813)));
        float bar=smoothstep(.412,.498,abs(fract(silo*4.+.13)-.5));
        room=mix(.283,1.17,1.-.432*bar-.512*recess-.28*ceiling);
        float floorLine=.221+.83*pow(1.-depth,2.);
        room*=floorLine;
        band=1.-smoothstep(.009,.045,abs(wall.z-.307));
        band*=ceiling*step(.13,wall.x)*step(wall.x,.869);
        room=mix(room,.571,smoothstep(61.,142.,dist));
    }
    vec3 lit=vec3(0.);
    if(lamp){
        float intensity=uNight*(.034+.269*room+band*.714);
        lit=mix(vec3(1.,.562,.179),vec3(.165,.712,1.),step(.081,base.b-base.r))*intensity;
    }
    float clearCoat=1.-dirt*.748;
    vec3 through=srgb(base)*room*mix(.49,.058,uNight);
    float breakage=smoothstep(.402,.714,drip.r+.096*grain.x);
    float scratch=breakage*(1.-fleck.g)*(.263+.361*grain.a);
    base=mix(.216*base,vec3(.408,.376,.326)*(.526+fleck.r*.38+.21*grain.a),dirt);
    base+=scratch*vec3(.327,.389,.367);
    metal=.063;
    rough=.153+.097*rough+dirt*.417;
    ao*=.254+.641*clear;
    return (spec+lit+through)*clearCoat*(.39+.61*clear);
}
// Most of the old bronze diagram has been lost with the paving. Preserve
// the alignment across fractured stones while omitting holes and soil.
void flagstone(vec3 p,vec2 st,float d,inout vec3 base,inout vec3 normal,inout float rough,inout float ao,float up){
    vec2 dx=dFdx(p.xz),dy=dFdy(p.xz);
    vec2 uv=p.xz*.716+vec2(.317,.23)*(st.x-127.);
    SurfaceData fine=groundData(7.,uv,dx*.716,dy*.716);
    float edge=1.-smoothstep(-.013,.396,st.y);
    float contact=smoothstep(-.12,.9,normal.y);
    vec3 grain=textureGrad(uNoise,p.xz*.244,dx*.244,dy*.244).rgb;
    vec3 dust=textureGrad(uNoise,p.xz*.051+.023,dx*.051,dy*.051).rgb;
    float page=st.x-127.;
    float seed=.396*grain.b+.419*dust.r+.207*grain.r-.276*page-.128;
    float film=seed+.233*edge+.783*(.354-fine.height);
    float carpet=smoothstep(.733,.926,film+.096*(grain.r-.544));
    float damp=smoothstep(.522,.954,film+.074*grain.r);
    float cavity=smoothstep(.231,.536,.414-fine.height+.364*edge+.234*(grain.b-.42));
    vec3 moss=mix(vec3(.092,.128,.056),vec3(.344,.382,.219),sat(1.134*grain.r+.59*dust.b-.46));
    vec3 stone=base*(.648+.632*lum(fine.albedo)+.247*grain.r);
    stone*=mix(vec3(.984,1.,1.041),vec3(.579,.598,.566),damp);
    float top=smoothstep(.191,.821,up);
    base*=mix(vec3(.632,.629,.56),vec3(1.),top);
    ao*=.692+.308*top;
    float weight=(1.-smoothstep(33.,84.,d))*top;
    base=mix(base,mix(stone,moss,carpet),weight);
    rough=mix(rough,mix(.738,.469,damp)+.271*carpet,weight*.813);
    ao*=mix(1.,fine.ao*(1.-.577*cavity)*(.796+.204*contact),weight);
    normal=detailNormal(normal,fine.slope*weight*(.524+.496*edge));
}
void sundial(vec3 p,vec3 N,inout vec3 base,inout float metal,inout float rough,inout float em){
    vec2 at=p.xz;
    float d=length(at);
    float aa=clamp(fwidth(d),.001,.042);
    float a=atan(at.x,at.y);
    float arc=fract(a*10.185916+.5)-.5;
    float needle=abs(arc)*d*.09817;
    float direction=abs(fract(a*1.2732395+.5)-.5);
    vec2 facet=vec2(cos(direction*.7854),sin(direction*.7854))*d;
    float key=smoothstep(.017,.079,direction);
    float dash=max(needle-.009,abs(d-2.513)-mix(.116,.057,key));
    float spokes=abs(facet.y+.233*abs(facet.x-1.576)-.173)-.0085;
    float ring=min(abs(d-2.697)-.018,abs(d-2.344)-.022);
    float dial=min(min(ring,dash),min(abs(d-2.227)-.009,spokes));
    float inner=min(abs(d-.873)-.036,abs(d-.537)-.017);
    float line=min(dial,inner);
    float joint=1.-smoothstep(.019,.031+aa,line);
    float brass=1.-smoothstep(-aa,aa,line);
    vec3 wear=texture(uNoise,p.xz*.334).rgb;
    float intact=smoothstep(.269,.539,wear.r+.216*(base.r-.424));
    float faded=mix(.337,.916,intact);
    vec3 alloy=mix(vec3(.152,.261,.226),vec3(.862,.641,.278),faded);
    base*=1.-joint*.536;
    base=mix(base,alloy*(.718+.391*wear.g),brass*.934);
    metal=mix(metal,.714,brass*intact);
    rough=mix(rough,.313,brass*intact);
    em+=uNight*.937*brass*intact;
}
// A fired porcelain skin over bronze castings. Water leaves long traces
// beneath a breach in the glaze. Moss favours joints and level shoulders.
void marine(vec3 p,vec3 n,vec2 chart,float dist,inout vec3 base,inout vec3 normal,inout float metal,inout float rough,inout float ao){
    vec3 dx=dFdx(p),dy=dFdy(p),w=weightsAt(n);
    float white=smoothstep(.439,.747,min(base.r,base.g))*(1.-smoothstep(.37,.608,metal));
    float cuprous=smoothstep(.025,.263,base.r-base.b)*(1.-white);
    float verdigris=smoothstep(.042,.195,base.g-base.r);
    bool sheltered=chart.x>184.5&&chart.x<185.5;
    float brasswork=sheltered?.342+.579*smoothstep(.01,2.83,chart.y)+.168*metal:
        chart.x>183.5&&chart.x<184.5?smoothstep(.19,.817,n.y):0.;
    float side=1.-abs(n.y);
    float surface=1.-smoothstep(.1,1.82,p.y);
    float nearDetail=1.-smoothstep(27.,111.,dist);
    vec3 old=minerals(p);
    vec3 faults=seam(p);
    vec2 uv=vec2(p.x*.88+.674*p.z,p.y+.29*p.z);
    vec3 bleed=texture(uNoise,vec2(uv.x*.216,p.y*.0097)+.018*faults.rb).rgb;
    vec3 scales=texture(uNoise,uv*.523+.0093*bleed.gr).rgb;
    SurfaceData casting=strata(10.,p*.111,dx*.111,dy*.111,w);
    vec3 scale=vec3(.337,.219,.337);
    SurfaceData decay=strata(11.,p*scale,dx*scale,dy*scale,w);
    float grit=smoothstep(.053,.227,decay.albedo.r-decay.albedo.b);
    float salt=bleed.r*side+(1.-side)*faults.r;
    float rivulet=smoothstep(.395,.653,salt+.152*(old.r-.41)+.133*(scales.r-.49));
    float etch=.207*old.r+.193*faults.r+.127*salt+.18*scales.r+.33*grit;
    etch+=.068*(1.-casting.ao)+.062*surface-.092*brasswork;
    float flake=smoothstep(.612,.662,etch-.006*white);
    float through=smoothstep(.624,.784,etch);
    float flint=smoothstep(.604,.691,etch+.103*(1.-scales.g))*(1.-flake);
    vec3 steel=mix(vec3(.347,.356,.329),vec3(.381,.311,.18),cuprous);
    steel*=.672+1.152*casting.albedo.r;
    vec3 orange=decay.albedo*vec3(.871,.821,.71);
    vec3 oxide=mix(orange,vec3(.21,.374,.314)*(.562+.853*decay.height),.824*cuprous+.364*verdigris);
    // Water-borne minerals leave a matte halo around exposed metal.
    vec3 coat=base*clamp(.577+1.184*lum(casting.albedo)+.161*faults.r,.577,1.21);
    coat*=vec3(1.,.997,.993)-vec3(.227,.279,.272)*rivulet;
    coat+=vec3(.029,.026,.021)*.83*old.b;
    base=mix(coat,mix(steel,oxide,through),flake);
    base=mix(base,steel*1.28,.49*flint);
    float wet=1.-smoothstep(.093,2.446,p.y-.412*scales.r-.367*bleed.b);
    if(sheltered){
        // The cabin is stained from broken windows towards the centre aisle.
        float mould=smoothstep(.489,.76,etch+.063*salt+.043*scales.g+.052*n.y-.079*brasswork);
        base*=1.-mould*vec3(.428,.369,.458);
        rough=mix(rough,.902,mould);
        float deck=1.-smoothstep(11.43,11.86,p.y+.472*old.x+.271*scales.y);
        wet=max(wet,mould*deck*(1.-.846*metal));
    }
    float tide=smoothstep(.056,.39,p.y-.266*faults.r)*(1.-smoothstep(.326,.892,p.y-.29*bleed.r));
    base=mix(base,vec3(.214,.193,.083),tide*.342);
    rough=mix(rough,casting.rough,.229);
    rough=mix(rough,.32+.582*decay.rough,through);
    metal=mix(metal,.647-.594*through,flake);
    vec3 perturb=casting.slope*.753+decay.slope*(.167+.522*through+1.06*flint);
    ao*=mix(casting.ao,decay.ao,through);
    ao*=1.-.127*flint;
    float chlorophyll=smoothstep(.592,.798,.324*faults.r+.27*old.r+.28*salt+.139*scales.r+
            .197*max(.0,n.y)+.041*verdigris+.118*wet-.08*cuprous);
    chlorophyll*=1.-.928*brasswork;
    if(chlorophyll>.01){
        SurfaceData moss=strata(8.,p*.283,dx*.283,dy*.283,w);
        vec3 lichen=moss.albedo*vec3(.693,.837,.769)*(.611+.723*faults.b);
        float green=chlorophyll*smoothstep(.13,.654,moss.height+.114*old.r);
        base=mix(base,lichen,green);
        perturb=mix(perturb,1.941*moss.slope,green);
        metal*=1.-green;
        rough=mix(rough,.896,green);
        ao*=mix(1.,moss.ao,green);
    }
    if(nearDetail>.01){
        SurfaceData micro=strata(7.,p*1.515,dx*1.515,dy*1.515,w);
        float flintScale=nearDetail*(.224+.44*white+.309*through);
        base*=1.+.743*(lum(micro.albedo)-.286)*flintScale;
        perturb+=micro.slope*flintScale*.73;
    }
    if(chart.x>186.){
        vec2 wire=chart-vec2(188.,0.);
        float phase=atan(wire.y,wire.x)*6.;
        float twist=.5+.5*cos(phase);
        float groove=1.-smoothstep(.012,.27,twist);
        base*=.886+.272*twist-.173*groove;
        ao*=1.-.358*groove;
        rough+=.144*groove-.105*twist;
        vec2 rise=vec2(dFdx(twist),dFdy(twist));
        perturb+=.27*(dx*rise.x+dy*rise.y)/max(.00001,dot(dx,dx)+dot(dy,dy))*.061;
    }
    base*=1.-.246*wet+.181*brasswork;
    metal*=1.-.328*wet;
    rough=clamp(mix(rough,.181,.947*wet),.12,.98);
    normal=detailNormal(n,perturb);
}
void masonry(vec3 p,vec3 n,float dist,inout vec3 base,inout vec3 normal,inout float metal,inout float rough,inout float ao){
    vec3 dx=dFdx(p),dy=dFdy(p);
    vec3 weights=weightsAt(n);
    float upright=1.-abs(n.y);
    vec3 age=minerals(p),erosion=seam(p);
    // Waterborne stains align with gravity. Vary length by avoiding the
    // strongly vertical chart on coping stones and horizontal terraces.
    vec2 rain=vec2((p.x*.927+.68*p.z)*.194,p.y*.011);
    vec3 salt=texture(uNoise,rain+.11*age.rb).rgb;
    float stain=mix(.664*erosion.r+.371*age.z,salt.r,upright);
    if(metal>.548){
            SurfaceData alloy=strata(10.,p*.183,dx*.183,dy*.183,weights);
            float corrosion=smoothstep(.51,.69,erosion.r*.542+.171*age.r+.362*stain);
            vec3 oxide=vec3(.307,.172,.081);
            if(corrosion>.01){
                SurfaceData rust=strata(11.,p*.231,dx*.231,dy*.231,weights);
                corrosion*=smoothstep(.08,.18,rust.albedo.r-rust.albedo.b);
                oxide=rust.albedo;
                alloy=blendSurface(alloy,rust,corrosion);
            }
            base*=clamp(.421+1.349*lum(alloy.albedo)+.399*stain,.463,1.193);
            base=mix(base,oxide,corrosion*.83);
            rough=mix(rough,alloy.rough,.296+corrosion*.563);
            metal*=1.-.87*corrosion;
            normal=detailNormal(n,alloy.slope*1.226);
            ao*=alloy.ao;
    }else{
        // A layer of mineral bloom under the moss. Favor deep pores and
        // sheltered upward-facing stone. Large intact panels keep their tint.
        SurfaceData slab=strata(7.,p*.201,dx*.201,dy*.201,weights);
        float damp=1.-smoothstep(.236,.64,stain);
        float growth=smoothstep(.534,.718,.423*erosion.r+age.x*.403+stain*.16+
          damp*.137+.108*n.y+.535*(.354-slab.height)+.12*(.38-base.g));
        growth=max(growth,smoothstep(.039,.12,base.g-base.r)*.858);
        growth*=sat(.386+.611*base.g/.428);
        float pore=slab.height-.353;
        float stains=(.748+.434*stain)*(.867+.214*age.z);
        float weather=clamp(.659+.91*lum(slab.albedo)+.352*pore,.413,1.42)*stains;
        base=base*weather;
        base*=mix(vec3(1.),vec3(.811,.868,.803),damp*.812);
        base+=.032*vec3(1.,.97,.814)*smoothstep(.813,.999,salt.b)*erosion.b;
        if(growth>.02){
            SurfaceData lichen=strata(8.,p*.267,dx*.267,dy*.267,weights);
            vec3 bloom=lichen.albedo*vec3(.719,.916,.852);
            bloom*=.596+erosion.g*.346+.46*erosion.r;
            base=mix(base,bloom,growth*.931);
            slab=blendSurface(slab,lichen,.71*growth);
        }
        float cracked=1.-smoothstep(.041,.181,slab.height);
        ao*=slab.ao*(1.-.541*cracked);
        rough=mix(rough,slab.rough,.649)-damp*.108;
        vec3 slope=slab.slope*1.74;
        if(dist<58.){
            SurfaceData fine=strata(7.,p*.968,dx*.968,dy*.968,weights);
            float detail=1.-smoothstep(18.,56.,dist);
            slope+=fine.slope*.562*detail;
            base*=1.+(fine.albedo.g-.331)*.642*detail;
        }
        normal=detailNormal(n,slope);
        float slip=1.-smoothstep(.15,2.44,p.y+.42*salt.x);
        base*=mix(1.,.641,slip);
        rough=mix(rough,.246,slip);
    }
}
#endif
#ifdef BARK
void timber(vec2 chart,vec3 p,vec3 N,inout vec3 base,inout vec3 normal,inout float rough,inout float ao){
    vec2 uv=chart*vec2(1.,.516);
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    SurfaceData bark=planeData(9.,uv,dx,dy);
    vec3 stains=texture(uNoise,vec2(p.z+.762*p.x,p.y)*.124).rgb;
    float lichen=smoothstep(.517,.791,stains.r+.17*(bark.height-.637)+.093*N.y+.159*(1.481-p.y));
    vec3 wood=bark.albedo*mix(vec3(.476),base*1.969,.674);
    wood*=.715+.443*stains.z;
    base=mix(wood,vec3(.186,.234,.108)*(.51+1.119*bark.height),lichen*.761);
    vec3 tangent=normalize(cross(vec3(.001,1.,.001),N));
    vec3 bitangent=cross(N,tangent);
    normal=normalize(N+.742*(tangent*bark.slope.x+bitangent*bark.slope.y));
    rough=mix(bark.rough,.973,lichen);
    ao*=.436+.564*bark.ao;
}
#endif
#ifdef HARD
#if defined(MOUNT) || defined(WARDEN)
// Cast panels, brushed fittings and flexible returns all live in their
// joint's own space. Give the two machining passes different projections
// and scales, then carry their gradients out to the lighting frame.
void coat(vec3 pos,vec3 face,mat3 frame,vec2 tag,float id,float distanceToEye,
          inout vec3 base,inout vec3 N,inout float metal,inout float rough,inout float ao){
    vec3 offset=fract(id*vec3(.3113,.7447,.0991))*.891;
    vec3 w=weightsAt(face);
    vec3 dx=dFdx(pos),dy=dFdy(pos);
    vec3 q=pos*.878+offset;
    SurfaceData metalwork=strata(10.,q,.878*dx,.878*dy,w);
    vec3 grain=vec3(1.079,2.552,1.345);
    SurfaceData etch=strata(11.,pos*grain+offset.zxy,dx*grain,dy*grain,w);
    float close=1.-smoothstep(5.41,19.56,distanceToEye);
    float raised=tag.x>=2.&&tag.x<3.4?tag.x-2.:tag.x>=6.&&tag.x<7.?tag.x-6.:.0;
    float rubber=1.-smoothstep(.147,.229,metal);
    float paint=smoothstep(.497,.847,base.r)*(1.-smoothstep(.571,.726,metal));
    float polished=1.-smoothstep(.24,.672,rough);
    vec2 chart=vec2(q.z+q.x*.71,q.y-q.x*.56);
    vec3 brush=texture(uNoise,chart*vec2(.733,12.72)).rgb;
    vec3 flow=texture(uNoise,chart*vec2(1.75,2.729)).rgb;
    vec3 pit=texture(uNoise,chart*6.71+brush.rr*.03).rgb;
    float grainHeight=(.579*metalwork.height+.421*etch.height);
    float ironDust=smoothstep(.098,.261,etch.albedo.r-etch.albedo.b);
    float soil=sat(1.23*(.87-metalwork.ao)+1.14*(.41-etch.albedo.g)+.34*ironDust);
    float nick=smoothstep(.637,.746,.48*pit.x+.224*flow.r+.132*ironDust+
        .29*raised+.151*(1.-metalwork.ao));
    float scratch=(1.-smoothstep(.064,.447,brush.g))*smoothstep(.443,.726,flow.r);
    float scuff=sat(.633*scratch+nick+.287*raised);
    float oxidise=sat(1.21*soil+.597*(.482-flow.r));
    float polish=mix(.71,1.,polished)*(.528+.472*close);
    base*=clamp(.871+.216*flow.r+.124*(brush.r-.419)+.324*(metalwork.albedo.g-.314),.812,1.142);
    base*=1.-polish*(.284*soil+.085*ironDust+.086*oxidise);
    vec3 exposed=mix(vec3(.344,.361,.364),vec3(.642,.662,.642),raised);
    base=mix(base,exposed,paint*scuff*.914);
    vec3 oxide=mix(vec3(.138,.172,.167),vec3(.184,.121,.081),ironDust);
    base=mix(base,oxide,.079*oxidise*(1.-rubber));
    float bright=smoothstep(.463,.79,base.r-base.b+.27*metal);
    float stain=bright*.271*smoothstep(.516,.741,flow.x+.366*soil);
    base=mix(base,vec3(.13,.217,.178),stain);
    float valley=smoothstep(.237,.611,grainHeight);
    float relief=metalwork.ao*etch.ao;
    ao*=mix(1.,relief,.772)*(.924+.076*valley);
    metal=mix(metal,max(.824,metal),scuff*(1.-rubber));
    rough=clamp(rough+.174*(metalwork.rough-.692)+.119*(brush.r-.438)+
       .132*soil-.111*raised-.062*scuff+.083*ironDust,.143,.95);
    vec3 gradient=(metalwork.slope*.296+etch.slope*.198)*polish;
    if(tag.x==5.){
        // Woven protective hose. The pitched wrap becomes a rough dark
        // band once each turn of the helix is smaller than a pixel.
        float pitch=tag.y*141.8;
        float sampleWidth=max(.0001,fwidth(pitch));
        float twist=.5+.5*cos(6.283185*pitch);
        float ridge=(twist-.5)*(1.-smoothstep(.26,.739,sampleWidth));
        base*=.916+.773*ridge;
        rough+=.092*ridge;
    }
    vec3 micro=vec3(brush.r-.49,pit.r-.493,flow.b-.734);
    gradient+=micro*(.066+close*.057);
    N=normalize(N+frame*(gradient-face*dot(face,gradient)));
}
#endif
void finishMetal(vec2 uv,vec3 n,float dist,inout vec3 base,inout vec3 normal,inout float metal,inout float rough,inout float ao){
    // Stamp the wear pattern in each rigid panel's own coordinates.
    vec2 q=uv*vec2(.602,.641)+vec2(.71,.134);
    vec2 dx=dFdx(q),dy=dFdy(q);
    SurfaceData machining=planeData(10.,q,dx,dy);
    SurfaceData scratches=planeData(11.,q*2.061,dx*2.061,dy*2.061);
    float polish=1.-smoothstep(.214,.734,rough);
    float weather=smoothstep(.089,.318,scratches.albedo.r-scratches.albedo.b);
    float score=1.-smoothstep(.015,.196,abs(machining.rough-.416));
    float grime=sat(.734*(.81-machining.ao)+1.73*(.326-machining.albedo.r));
    float mask=(.369+.631*polish)*(.5+.5*(1.-smoothstep(16.,61.,dist)));
    base*=1.-mask*(.447*grime+.089*weather);
    base*=1.+mask*(machining.albedo.g-.287)*.723;
    rough=clamp(rough+mask*(.137*weather+.221*(machining.rough-.64)-.079*score),.112,.94);
    ao*=mix(1.,machining.ao*scratches.ao,.671);
    vec2 slope=(.417*machining.slope.xy+.239*scratches.slope.xy)*mask;
    vec3 along=normalize(cross(vec3(.116,.876,.286),n));
    normal=normalize(normal+slope.x*along+slope.y*cross(n,along));
}
#endif
