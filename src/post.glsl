in vec2 coord;
out vec4 frag;
uniform sampler2D uFrame;
uniform sampler2D uAmbient;
uniform sampler2D uBounce;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform sampler2D uDepth;
uniform vec2 uPixel;
uniform float uExposure;
uniform mat4 uInvProj;
uniform mat4 uWorld;
uniform vec3 uSun;
uniform float uQuality;
uniform float uRush;
uniform float uDamage;
uniform float uFlash;
uniform float uDawn;
uniform float uNight;
uniform float uFade;
uniform float uSeed;
uniform float uAspect;
uniform float uFloat;
uniform float uTAA;

vec3 tonemap(vec3 v){
    // Blend into a wider working gamut before the shoulder. Saturated
    // lamps then fade toward warm white, even if one channel is dark.
    v*=uExposure*vec3(1.089,1.053,1.012);
    const vec3 sensitivity=vec3(.224,.677,.099);
    vec3 working=mix(v,vec3(dot(v,sensitivity)),.166);
    vec3 stops=clamp(log2(max(vec3(.000025),working)/.184),-12.,9.);
    vec3 slope=clamp(.721+.026*stops,.551,.821);
    vec3 c=1./(1.+exp(-stops*slope));
    float y=dot(c,sensitivity);
    c=mix(vec3(y),c,1.074-.113*smoothstep(.56,.94,y));
    // A low black pedestal, with a trace of skylight in the shadows.
    vec3 toe=vec3(.014,.023,.027);
    vec3 white=vec3(1.031,1.008,.977);
    return clamp(toe+c*(white-toe),0.,1.);
}
float eyeDistance(vec2 uv){
    vec4 p=uInvProj*vec4(uv*2.-1.,texture(uDepth,uv).x*2.-1.,1.);
    return length(p.xyz/p.w);
}
vec3 sampleAO(float d,out vec4 indirect){
    ivec2 size=textureSize(uAmbient,0);
    vec2 ab=coord*vec2(size);
    ivec2 center=ivec2(floor(ab));
    float radius=max(.021,d*.0214);
    float sum=0.;
    vec3 acc=vec3(0.);
    indirect=vec4(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       ivec2 pixel=clamp(center+ivec2(i,j),ivec2(0),size-1);
       vec4 v=texelFetch(uAmbient,pixel,0);
       if(uFloat<.5)v.z=exp2(12.*v.z)-1.;
       float dz=(v.z-min(d,2048.))/radius;
       vec2 delta=ab-vec2(pixel)-.5;
       float w=exp2(-dot(delta,delta)*.73)/(1.+dz*dz);
       acc+=v.xyw*w;sum+=w;
       if(uQuality>.91&&d<155.)indirect+=texelFetch(uBounce,pixel,0)*w;
    }
    float match=smoothstep(.003,.231,sum);
    vec3 value=acc/max(.000001,sum);
    indirect*=match/max(.000001,sum);
    // Retain low-frequency extinction for thin aerial silhouettes which
    // have no matching depth sample in the reduced-resolution buffer.
    float remap=smoothstep(12.,183.,d);
    float depth=min(d,220.);
    float extinction=(1.-exp(-depth*.00109))*remap;
    vec3 fallback=vec3(.961,.62*extinction,extinction);
    return mix(fallback,value,match);
}
#ifdef PHOTO
uniform vec2 uLens;
float axialDistance(vec2 uv){
    float d=textureLod(uDepth,uv,0.).r;
    return 1./max(.00027,uInvProj[2].w*(2.*d-1.)+uInvProj[3].w);
}
// Signed thin-lens circle of confusion. Preserve sharp silhouettes against a
// bright distant background rather than bleeding unfocused sky onto the rider.
vec3 photograph(vec3 center){
    float z=axialDistance(coord);
    float radius=min(.018,abs(1.-uLens.x/z)*uLens.y);
    if(radius<.34*uPixel.y)return center;
    vec3 col=center;
    float sum=1.;
    vec2 dir=vec2(1.,0.);
    mat2 turn=mat2(-.7373689,.6754903,-.6754903,-.7373689);
    for(int i=1;i<=56;i++){
        dir=turn*dir;
        float span=radius*sqrt(float(i)/56.);
        vec2 at=coord+dir*vec2(1./uAspect,1.)*span;
        float dst=axialDistance(at);
        float coc=abs(1.-uLens.x/dst)*uLens.y;
        float visible=smoothstep(span*.63,span+uPixel.y*.79,coc);
        if(dst<z-.133)visible*=smoothstep(.0,.91,coc/radius);
        else if(dst>z+.133)visible=mix(visible,1.,smoothstep(.2,.97,span/radius));
        vec3 val=textureLod(uFrame,at,0.).rgb;
        float weight=visible*(1.+.14*min(3.,max(max(val.x,val.y),val.z)));
        col+=val*weight;
        sum+=weight;
    }
    return mix(center,col/sum,smoothstep(.34,1.314,radius/uPixel.y));
}
#endif
void main(){
    vec2 xy=coord-.5;
    float edge=dot(xy,xy);
    vec4 scene=texture(uFrame,coord);
    vec3 source=scene.rgb;
    vec2 shift=xy*edge*(.00057+.0053*uRush+.012*uDamage);
    source.r=texture(uFrame,coord+shift).r;
    source.b=texture(uFrame,coord-shift).b;
    #ifdef PHOTO
    source=photograph(source);
    #endif
    if(uRush>.035){
        vec3 sum=source;
        for(int i=1;i<7;i++)sum+=texture(uFrame,coord-xy*float(i)*edge*.014*uRush).rgb;
        source=mix(source,sum/7.,min(.78,edge*2.4*uRush));
    }
    vec3 blur=texture(uBloom0,coord).rgb*.275+texture(uBloom1,coord).rgb*.233
            +texture(uBloom2,coord).rgb*.235+texture(uBloom3,coord).rgb*.257;
    float d=eyeDistance(coord);
    vec4 indirect;
    vec3 volume=sampleAO(d,indirect);
    // Occlusion belongs to the opaque subject behind a transparent waterfall or spray.
    float solid=1.-clamp(scene.a,0.,1.);
    if(uQuality>.91){
      // Preserve highlights and lamp emission. The local light returned
      // by surrounding surfaces replaces a fraction of the hidden sky.
      float energy=dot(source,vec3(.2126,.7152,.0722));
      float cavity=pow(volume.x,1.491);
      vec3 filterRGB=clamp(source/(energy+.131),.051,1.314);
      float luminous=1.-.832*smoothstep(.41,1.396,energy);
      float amount=solid*luminous;
      source*=mix(1.,cavity*(1.-.462*indirect.w),amount);
      source+=indirect.rgb*filterRGB*amount*.493;
    }else source*=mix(1.,volume.x,.9*solid);
    vec3 ray=normalize(mat3(uWorld)*(uInvProj*vec4(coord*2.-1.,1.,1.)).xyz);
    float look=max(0.,dot(uSun,ray));
    float phase=.163+.267*pow(look,5.)+1.04*pow(look,26.)+1.73*pow(look,133.);
    vec3 sun=mix(vec3(1.14,.861,.563),vec3(.119,.241,.476),uNight);
    vec3 skylight=mix(vec3(.089,.175,.246),vec3(.012,.039,.099),uNight);
    vec3 light=skylight*volume.z+sun*volume.y*phase;
    float cover=1.-.47*clamp(scene.a,0.,1.);
    source=source*(1.-cover*volume.z)+cover*light;
    source+=blur*vec3(.172,.141,.128)*(.91+.572*uNight);
    source+=vec3(.2,.58,.68)*uFlash*.083;
    source+=vec3(.8,.54,.23)*uDawn*.25;
    source*=1.-smoothstep(.065,.54,edge)*.279;
    vec3 hdr=tonemap(max(vec3(0.),source));
    hdr+=vec3(.38,-.09,-.14)*uDamage*smoothstep(.03,.39,edge);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy+uSeed,vec2(.06711056,.00583715))))-.5;
    hdr+=grain*.0098*(1.-uTAA);
    frag=vec4(hdr*uFade,1.);
}
