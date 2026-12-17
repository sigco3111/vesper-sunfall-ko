in vec2 coord;
layout(location=0) out vec4 frag;
layout(location=1) out vec4 energy;
uniform sampler2D uFrame;
uniform sampler2D uDepth;
precision highp sampler3D;
uniform sampler3D uVapour;
uniform float uTime;
uniform mat4 uInvProj;
uniform mat4 uWorld;
uniform mat4 uSun0;
uniform mat4 uSun1;
uniform mat4 uSun2;
uniform vec3 uSun;
uniform vec2 uPixel;
uniform float uQuality;
uniform float uFloat;
uniform vec2 uJitter;
vec3 eye(vec2 uv) {
    float z=textureLod(uDepth,uv,0.).x;
    vec4 p=uInvProj*vec4(uv*2.-1.,z*2.-1.,1.);
    return p.xyz/p.w;
}
float mathNoise(vec2 p){ return fract(52.982*fract(dot(p,vec2(.06711,.005837)))); }
// NEAR FIELD
float ambient(vec3 p,float noise) {
    vec3 dx=eye(coord+vec2(uPixel.x,0.))-p;
    vec3 dy=eye(coord+vec2(0.,uPixel.y))-p;
    vec3 dx1=p-eye(coord-vec2(uPixel.x,0.));
    vec3 dy1=p-eye(coord-vec2(0.,uPixel.y));
    vec3 n=normalize(cross(abs(dx.z)<abs(dx1.z)?dx:dx1,abs(dy.z)<abs(dy1.z)?dy:dy1));
    if(dot(n,n)<.95)return 1.;
    float radius=clamp(-p.z*.131,.18,4.);
    vec2 toUV=-.5/(p.z*vec2(uInvProj[0][0],uInvProj[1][1]));
    float ang=noise*6.2832;
    vec2 axis=vec2(cos(ang),sin(ang));
    float occlusion=0.;
    int samples=uQuality<.5?7:uQuality<.9?11:16;
    for(int i=0;i<samples;i++){
        float r=(float(i)+.7)/float(samples);
        vec2 delta=axis*radius*toUV*(.045+.955*r*r);
        vec3 v=eye(coord+delta)-p;
        float d=sqrt(dot(v,v)+.000001);
        occlusion+=max(0.,dot(n,v)/d-.061)*(1.-smoothstep(radius*.32,radius,d));
        axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
    }
    return clamp(1.-occlusion*(2.5/float(samples)),.22,1.);
}
float lightAlong(mat3 base,mat3 slope,float along){
    vec3 xy=base[0]+slope[0]*along;
    float light=1.;
    if(max(abs(xy.x-.5),abs(xy.y-.5))<.497)light=step(xy.z,rayDepth(uCaster0,xy.xy));
    else{
        xy=base[1]+slope[1]*along;
        if(max(abs(xy.x-.5),abs(xy.y-.5))<.497)light=step(xy.z,rayDepth(uCaster1,xy.xy));
        else{
            xy=base[2]+slope[2]*along;
            float edge=max(abs(xy.x-.5),abs(xy.y-.5));
            if(edge<.5)light=mix(step(xy.z,rayDepth(uCaster2,xy.xy)),1.,smoothstep(.45,.5,edge));
        }
    }
    return light;
}
// Integrate extinction and the sunlit contribution separately. Their
// angular response is evaluated after bilateral reconstruction, at full
// resolution. Jitter is stratified within each nonlinear ray segment.
vec2 scatter(vec3 origin,vec3 ray,float d,float noise){
    float travel=min(d,357.);
    if(uQuality<.5){
      float optical=travel*.00138*clamp(exp(.019*(33.-origin.y-.5*travel*ray.y)),.151,2.1);
      float a=1.-exp(-optical);
      return vec2(a*.63,a);
    }
    if(min(origin.y,origin.y+ray.y*travel)>347.)return vec2(0.);
    mat3 base=mat3((uSun0*vec4(origin,1.)).xyz,(uSun1*vec4(origin,1.)).xyz,
        (uSun2*vec4(origin,1.)).xyz);
    mat3 slope=mat3(mat3(uSun0)*ray,mat3(uSun1)*ray,mat3(uSun2)*ray);
    float sum=0.,pass=1.;
    int count=uQuality>1.04?42:uQuality>.9?29:17;
    float dt=1./float(count);
    vec3 wind=vec3(-.981,.039,.26)*uTime;
    vec3 scale=vec3(.00426,.0122,.00426);
    float begin=0.;
    for(int i=0;i<count;i++){
        float k=float(i+1)*dt;
        float end=travel*k*(.47+.53*k);
        float along=mix(begin,end,noise);
        vec3 p=origin+ray*along;
        float height=max(.0,p.y);
        float density=exp((31.-height)*.0181);
        float water=0.;
        if(height<93.){
            vec3 at=(p+wind)*scale;
            float f=textureLod(uVapour,at,0.).r;
            float g=textureLod(uVapour,at.zxy*1.918+vec3(.177,.0037*uTime,.073),0.).r;
            float vapour=.694*f+.306*g;
            // Mist settles over the flooded streets and curls away from
            // the open water. The higher veil drifts past the escarpment.
            float low=smoothstep(.337,.751,vapour);
            float shelf=smoothstep(.491,.79,vapour)*exp(-abs(26.-height)*.065);
            water=(.00072+.0216*low)*exp(-height*.0873)+.0062*shelf;
            density*=1.+(vapour-.5)*1.28;
        }
        float light=lightAlong(base,slope,along);
        float thickness=(.00128*density+water)*(end-begin);
        float opacity=1.-exp(-thickness);
        sum+=pass*opacity*light;
        pass*=1.-opacity;
        begin=end;
    }
    return vec2(sum,1.-pass);
}
// A broken bank of orographic cloud collects above the tree line. Clip
// the ray to its height interval before sampling, then integrate it behind
// the lower, shadowed mist. No cloud plane to intersect at flight height.
vec2 stratus(vec3 origin,vec3 ray,float d,float noise){
    vec2 start=origin.xz+vec2(0.,160.);
    float norm=length(start);
    float begin=max(0.,390.-norm);
    float end=min(d,1210.);
    if(end<=begin)return vec2(0.);
    vec2 plane=(vec2(62.,224.)-origin.y)/(abs(ray.y)<.00001?.00001:ray.y);
    begin=max(begin,min(plane.x,plane.y));
    end=min(end,max(plane.x,plane.y));
    if(end<=begin)return vec2(0.);
    int count=uQuality>1.05?29:(uQuality>.86?19:11);
    float ds=(end-begin)/float(count);
    vec3 p=origin+ray*(begin+noise*ds);
    float light=0.,pass=1.;
    float view=clamp(dot(uSun,ray),0.,1.);
    float angular=.431+.521*pow(view,5.)+.628*pow(view,26.)+1.367*pow(view,133.);
    vec3 drift=uTime*vec3(-1.47,.013,.364);
    for(int i=0;i<count;i++,p+=ray*ds){
        float r=length(p.xz+vec2(0.,160.));
        if(r<390.)continue;
        vec3 q=(p+drift)*vec3(.00187,.00663,.00204);
        float soft=textureLod(uVapour,q*vec3(.771,.411,.717),0.).r-.5;
        float thermal=textureLod(uVapour,q*1.937+vec3(.39,uTime*.00147,.731),0.).r;
        float band=p.y-112.+soft*107.-.081*(r-568.)+21.*(.5-thermal);
        float vertical=exp2(-.00133*band*band);
        float f=.643*soft+.724*thermal+vertical*.482;
        if(f<.567)continue;
        float curl=textureLod(uVapour,q.zxy*5.418+vec3(.662,.434,uTime*.0071),0.).r;
        float vapour=smoothstep(.758,1.149,f+.381*(curl-.493));
        float den=vapour*smoothstep(390.,562.,r);
        float opacity=1.-exp(-den*ds*.01174);
        float above=textureLod(uVapour,q+(uSun*vec3(.033,.1,.033)),0.).r;
        float shade=clamp(.83+.383*(soft+.5-above)+band*.0127-.194*den,.423,1.21);
        light+=pass*opacity*shade;
        pass*=1.-opacity;
    }
    return vec2(light*(.454+.759/angular),1.-pass);
}
void main() {
    vec3 p=eye(coord);
    vec3 delta=mat3(uWorld)*p;
    vec3 origin=uWorld[3].xyz;
    float d=length(delta);
    float n=fract(mathNoise(gl_FragCoord.xy)+uJitter.x/uPixel.x);
    float ao=1.;
    energy=vec4(0.);
    if(d<155.&&uQuality>.15){
      float influence=1.-smoothstep(60.,155.,d);
      if(uQuality>.91){
        ao=nearField(n,energy);
        energy*=influence;
      }else ao=ambient(p,n);
      ao=mix(1.,ao,influence);
    }
    vec3 ray=delta/d;
    vec2 fog=scatter(origin,ray,d,n);
    if(uQuality>.55&&d>74.){
      vec2 bank=stratus(origin,ray,d,fract(.653+n));
      fog+=bank*(1.-fog.y);
    }
    frag=vec4(ao,fog.x,uFloat>.5?min(d,2048.):log2(1.+d)/12.,fog.y);
}
