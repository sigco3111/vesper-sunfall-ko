precision highp sampler2DShadow;
uniform sampler2DShadow uShadow0;
uniform sampler2DShadow uShadow1;
uniform sampler2DShadow uShadow2;
uniform mat4 uSun0;
uniform mat4 uSun1;
uniform mat4 uSun2;
uniform vec3 uTexel;
uniform vec3 uBias;
uniform vec4 uLights[8];
uniform vec3 uLightColor[8];
uniform highp sampler2D uLampGrid;
uniform vec3 uLampCells;
uniform vec3 uLampBase;
vec4 lampsAt(int index){
    return texelFetch(uLampGrid,ivec2(index&511,index>>9),0);
}
uniform float uFlash;
uniform float uQuality;
uniform float uDiscAngle;
#if defined(MOUNT) || defined(RUIN) || defined(GLAZING) || defined(WARDEN)
  uniform samplerCube uProbe;
  uniform float uLocalReflection;
#endif

float shadowPCF(sampler2DShadow s,vec3 p,float texel,float bias){
    p.z-=bias;
    vec2 t=texel*vec2(.891,.454);
    float tap=texture(s,p);
    tap+=texture(s,p+vec3(t.xy,0.));
    tap+=texture(s,p-vec3(t.xy,0.));
    tap+=texture(s,p+vec3(-t.y,t.x,0.));
    tap+=texture(s,p+vec3(t.y,-t.x,0.));
    return tap*.2;
}
vec3 onPlane(vec2 offset,vec2 slope){
    return vec3(offset,dot(offset,slope));
}
// Search for nearby shadow casters and soften in proportion to their
// distance from the receiver. The plane correction moves all the Poisson
// samples along the actual surface rather than in a flat light-space disc.
float softShadow(sampler2DShadow map,sampler2D caster,vec3 p,vec2 slope,float span,float texel,float bias){
    float scale=span*texel;
    float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))+uDiscAngle;
    vec2 axis=vec2(cos(angle),sin(angle));
    mat2 rot=mat2(axis,vec2(-axis.y,axis.x));
    vec2 plane=slope*(span/1319.9);
    p.z-=bias;
    float gap=0.;
    float weight=.001;
    const vec2 taps[5]=vec2[5](vec2(0.),vec2(-.8,.54),vec2(.19,-.951),vec2(.816,.49),vec2(-.219,-.296));
    float reach=span<60.?5.6:3.14;
    // Limit the influence of a distant blocker when a closer one overlaps it.
    for(int i=0;i<5;i++){
      vec3 probe=p+onPlane(rot*taps[i]*(texel*reach),plane);
      float height=(probe.z-rayDepth(caster,probe.xy))*1319.9;
      float w=step(scale*.71,height)/(1.+max(.0,height)*.086);
      w*=i==0?2.2:1.;
      gap+=min(height,40.)*w;weight+=w;
    }
    float radius=clamp(.451+.00866*gap/(scale*weight),.46,span<60.?9.34:5.13)*texel;
    const vec2 points[9]=vec2[9](vec2(.078,.206),vec2(-.353,-.232),vec2(.376,-.309),
        vec2(-.428,.384),vec2(.586,.302),vec2(.089,-.776),vec2(.037,.881),
        vec2(-.899,-.108),vec2(.871,-.476));
    float sum=0.;
    for(int i=0;i<9;i++){
        vec3 sampleAt=p+onPlane(rot*points[i]*radius,plane);
        sum+=textureLod(map,sampleAt,0.);
    }
    return sum/9.;
}
float daylightShadow(sampler2DShadow map,sampler2D caster,vec3 p,vec2 slope,float span,float texel,float bias){
    float light=1.;
    if(uQuality<.83)light=shadowPCF(map,p,texel,bias);
    else light=softShadow(map,caster,p,slope,span,texel,bias);
    return light;
}
float shadowAt(vec3 world,vec3 n){
    float look=dot(n,uSun);
    if(look<0.)n=-n;
    float v=1.-abs(look);
    vec2 slope=(mat3(uSun0)*n).xy*33./max(.243,abs(look));
    slope*=.873;
    vec3 offset=n*(.33+.949*v);
    vec3 a=(uSun0*vec4(world+offset*(33.*uTexel.x),1.)).xyz;
    vec3 b=(uSun1*vec4(world+offset*(166.*uTexel.y),1.)).xyz;
    vec3 c=(uSun2*vec4(world+offset*(720.*uTexel.z),1.)).xyz;
    float edge=max(abs(a.x-.5),abs(a.y-.5));
    float middle=max(abs(b.x-.5),abs(b.y-.5));
    float distant=max(abs(c.x-.5),abs(c.y-.5));
    float visible=1.;
    float self=.457+.412*v;
    if(edge<.492)visible=daylightShadow(uShadow0,uCaster0,a,slope,33.,uTexel.x,uBias.x*self);
    if(edge>.433&&middle<.493){
        float t=daylightShadow(uShadow1,uCaster1,b,slope,166.,uTexel.y,uBias.y*self);
        visible=mix(visible,t,smoothstep(.433,.492,edge));
    }
    if(middle>.442&&distant<.5){
        float t=shadowPCF(uShadow2,c,uTexel.z,uBias.z*(.71+.76*v));
        visible=mix(visible,mix(t,1.,smoothstep(.43,.5,distant)),smoothstep(.442,.493,middle));
    }
    return visible;
}

vec3 specularGGX(float NdotV,float NdotL,float NdotH,float VdotH,float r,vec3 F0){
    float a=pow2(r);
    float a2=a*a;
    float D=a2/max(.00002,pow2(1.-NdotH*NdotH*(1.-a2)));
    float Vis=.5/max(.001,NdotL*mix(NdotV,1.,a)+NdotV*mix(NdotL,1.,a));
    vec3 F=F0+(1.-F0)*pow(1.-VdotH,5.);
    return F*Vis*D;
}
vec3 envBRDF(vec3 spec,float rough,float NoV){
    vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
    float a=min(r.x*r.x,exp2(-9.28*NoV))*r.x+r.y;
    vec2 AB=vec2(-1.04,1.04)*a+r.zw;
    return spec*AB.x+AB.y;
}
vec3 lighting(vec3 world,vec3 N,vec3 albedo,float metal,float rough,float occlusion,float translucency,float exposureToSun){
    vec3 V=normalize(cameraPosition-world);
    float nv=max(.002,dot(N,V));
    vec3 H=normalize(V+uSun);
    float nh=sat(dot(N,H)),vh=sat(dot(V,H)),nl=sat(dot(N,uSun));
    vec3 F0=mix(vec3(.041),albedo,metal);
    // The relief normal affects the light lobe but must not move the shadow.
    vec3 plane=normalize(cross(dFdx(world),dFdy(world)));
    float shadow=shadowAt(world,dot(plane,plane)>.5?plane:N);
    float cloud=texture(uNoise,(world.xz-uSun.xz*world.y/uSun.y)*.00081+vec2(uTime*.00077,.45)).r;
    shadow*=exposureToSun*mix(.61,1.,smoothstep(.24,.53,cloud));
    vec3 radiance=vec3(0.);
    vec3 diffuse=albedo*(1.-metal);
    float sky=sat(N.y*.53+.53);
    vec3 nocturnal=mix(vec3(.016,.019,.023),vec3(.037,.072,.163),sky);
    vec3 bounce=skyIrradiance(N)*vec3(.817,.838,.871);
    bounce+=vec3(.093,.079,.046)*max(dot(N,normalize(vec3(.51,.244,.729))),0.);
    bounce=mix(bounce,nocturnal,uNight);
    radiance=diffuse*bounce*occlusion;
    #ifdef RIG
      radiance*=.931+.31*uNight;
      #ifdef MOUNT
        // Warm bounce off the saddle and a cool grazing fill on the plating.
        radiance+=uNight*(diffuse+.521*F0)*(.062*vec3(1.,.721,.487)+
          vec3(.112,.227,.296)*pow(1.-nv,2.));
      #endif
    #endif
    vec3 spec=specularGGX(nv,nl,nh,vh,rough,F0);
    radiance+=(diffuse+spec)*nl*uSunlight*shadow;
    if(translucency>0.){
        float back=pow(sat(dot(-V,uSun)),3.);
        vec3 scattering=mix(vec3(1.72,1.55,.68),vec3(.096,.193,.298),uNight);
        radiance+=shadow*translucency*diffuse*scattering*(.32+back)*(.65+.35*max(dot(N,-uSun),0.));
    }
    vec3 R=reflect(-V,N);
    vec3 ambient=mix(vec3(.105,.13,.078),vec3(.65,.83,.98),smoothstep(-.32,.34,R.y));
    ambient*=mix(vec3(1.),vec3(.084,.146,.308),uNight);
    #ifdef RUIN
      if(uLocalReflection>.5&&rough<.629&&metal>.276){
          float weight=1.-smoothstep(17.,84.,distance(world,uPlayer));
          if(weight>.01){
              vec3 from=world-uPlayer-vec3(.0,1.94,0.);
              vec3 direction=normalize(R+.546*from/max(11.,length(from)));
              vec3 reflection=textureLod(uProbe,direction,clamp(1.+(rough-.193)*7.16,.77,4.82)).rgb;
              ambient=mix(ambient,1.278*min(vec3(6.),reflection),.772*weight);
          }
      }
    #endif
    #if defined(RIG) || defined(HARD)
        if(rough<.68||metal>.25){
            vec3 environment=skyLight(normalize(vec3(R.x,abs(R.y)*.69+.023,R.z)),1.+rough*5.);
            float stripe=smoothstep(.012,.32,abs(R.y-.06));
            environment*=mix(.23,1.,stripe);
            vec3 lower=mix(vec3(.075,.066,.045),vec3(.36,.30,.21),smoothstep(-.86,-.18,R.y));
            lower*=mix(vec3(1.),vec3(.137,.167,.339),uNight);
            ambient=mix(lower,environment,smoothstep(-.09,.18,R.y));
            vec3 horizon=ambient;
            ambient+=vec3(.384,.672,.92)*pow(sat(dot(R,normalize(vec3(.8,.23,.34)))),19.);
            ambient+=vec3(.64,.77,.9)*pow(sat(dot(R,normalize(vec3(-.61,.77,.65)))),9.);
            ambient+=vec3(1.02,.72,.37)*pow(sat(dot(R,normalize(vec3(-.76,.279,.37)))),35.);
            ambient=mix(ambient,horizon+(ambient-horizon)*vec3(.169,.321,.57),uNight);
            #if defined(MOUNT) || defined(WARDEN)
              if(uLocalReflection>.01){
                float lod=max(.64,log2(78.*rough*rough));
                vec3 reflected=textureLod(uProbe,R,lod).rgb;
                vec3 radio=min(vec3(5.),reflected)*1.38+vec3(.041,.039,.043);
                ambient=mix(ambient,radio,(.831-.525*rough)*uLocalReflection);
              }
            #endif
        }
    #endif
    radiance+=ambient*envBRDF(F0,rough,nv)*occlusion*mix(.75,1.1,shadow);
    #ifdef MOUNT
      float rim=pow(1.-nv,3.2);
      float wrap=pow(sat(dot(N,normalize(vec3(-.65,.88,-.462)))*.6+.4),3.);
      radiance+=mix(vec3(1.1,.782,.337),vec3(.154,.424,.687),uNight)*rim*wrap*(.248+.736*shadow);
    #endif
    float distToRig=length(world-uPlayer);
    if(distToRig<12.){
        float nearGlow=1.-smoothstep(0.,5.5,distToRig);
        radiance+=vec3(.02,.32,.43)*nearGlow*nearGlow*(.13+uFlash)*(albedo+F0);
    }
    #if !defined(MEADOW) && !defined(DISTANT)
    for(int i=0;i<8;i++){
        vec3 L=uLights[i].xyz-world;
        float d2=dot(L,L);
        float weight=uLights[i].w;
        if(weight>0.&&d2*weight<1.){
            L*=inversesqrt(max(d2,.00001));
            vec3 H2=normalize(L+V);
            float nl2=sat(dot(N,L));
            vec3 spec2=specularGGX(nv,nl2,sat(dot(N,H2)),sat(dot(V,H2)),max(.3,rough),F0);
            radiance+=uLightColor[i]*(diffuse+spec2)*nl2*pow2(1.-d2*weight)/(1.+.3*d2);
        }
    }
    #endif
    #if !defined(DISTANT) && !defined(WATER) && !defined(STREAM)
    // World-space light lists avoid popping when a different lamp
    // becomes the nearest one. Empty space costs just the span lookup.
    vec3 localCell=(world-uLampBase)/7.;
    if(all(greaterThanEqual(localCell,vec3(0.)))&&all(lessThan(localCell,uLampCells))){
      ivec3 id=ivec3(localCell);
      ivec2 stride=ivec2(uLampCells.xy);
      vec2 span=lampsAt(id.x+stride.x*(id.y+stride.y*id.z)).xy;
      int first=int(span.x);
      for(int j=0;j<int(span.y);j++){
        vec4 lamp=lampsAt(first++);
        float power=abs(lamp.w);
        bool windowSource=power>3.;
        int pane=first;
        if(windowSource){ first++; power-=4.; }
        float radius=5.021+4.13*power;
        vec3 L=lamp.xyz-world;
        float d2=dot(L,L);
        if(d2>=radius*radius)continue;
        float transmission=1.;
        if(windowSource){
          // Project a broad source inside the room through the window.
          // The penumbra grows and the dark muntin lines blur with distance.
          vec4 portal=lampsAt(pane);
          float z=dot(portal.xy,-L.xz);
          if(z<-.091||uNight<.001)continue;
          vec2 image=vec2(dot(vec2(-portal.y,portal.x),L.xz),-L.y)*(1.51/(1.51+z));
          float softness=.127+.035*z;
          vec2 edge=1.-smoothstep(portal.zw-softness,portal.zw+softness,abs(image));
          float crossbar=min(abs(image.x),abs(image.y-portal.w+.546));
          float light=.56+.44*smoothstep(.0,softness,crossbar);
          transmission=(.068+.932*edge.x*edge.y*light)*smoothstep(-.091,.521,z)*uNight;
        }
        L*=inversesqrt(max(d2,.00001));
        vec3 warm=vec3(6.81,2.92,.91);
        vec3 hue=lamp.w<0.?vec3(.367,1.818,3.23):warm;
        float flicker=.961+.026*sin(uTime*2.922+lamp.x)+.013*sin(uTime*5.14+lamp.y);
        float fall=pow2(1.-d2/(radius*radius))/(1.+d2*.254);
        float intensity=fall*flicker*power*(.209+uNight*.791)*transmission;
        float cosine=sat(dot(N,L));
        vec3 Hl=normalize(L+V);
        vec3 highlight=specularGGX(nv,cosine,sat(dot(N,Hl)),sat(dot(V,Hl)),max(.26,rough),F0);
        radiance+=hue*intensity*(diffuse*(.071+cosine)+highlight*cosine)*mix(.55,1.,occlusion);
      }
    }
    #endif
    return radiance;
}
