in vec2 coord;
out vec4 frag;
uniform sampler2D uPresented;
uniform sampler2D uPrior;
uniform sampler2D uDepth;
uniform sampler2D uSceneDepth;
uniform sampler2D uSceneColor;
uniform highp sampler2D uPreviousPose;
uniform mat4 uFormer;
uniform mat4 uInvProj;
uniform mat4 uWorld;
uniform vec2 uPixel;
uniform vec2 uJitter;
uniform float uWeight;
uniform float uQuality;

vec3 opponent(vec3 c) {
    return vec3(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),.5*c.g-.25*(c.r+c.b));
}
vec3 colour(vec3 y){
    return y.x+vec3(y.y-y.z,y.z,-y.y-y.z);
}
float depthAt(float d) {
    return 1./max(.000297,uInvProj[2].w*(d*2.-1.)+uInvProj[3].w);
}
vec3 fromPrevious(vec2 uv){
    // Five-tap cubic reconstruction, omitting the four very small corner
    // weights. Reduces accumulated blur when panning through fine foliage.
    vec2 p=uv/uPixel,first=floor(p-.5)+.5,f=p-first;
    vec2 r=f*f;
    vec2 a=f*(-.5+f*(1.-.5*f));
    vec2 b=1.+r*(1.5*f-2.5);
    vec2 c=f*(.5+f*(2.-1.5*f));
    vec2 d=.5*r*(f-1.);
    vec2 mid=b+c;
    vec2 centre=uPixel*(first+c/mid);
    vec2 lo=uPixel*(first-1.),hi=uPixel*(first+2.);
    vec3 value=textureLod(uPrior,centre,0.).rgb*(mid.x*mid.y)
              +textureLod(uPrior,vec2(lo.x,centre.y),0.).rgb*(a.x*mid.y)
              +textureLod(uPrior,vec2(hi.x,centre.y),0.).rgb*(d.x*mid.y)
              +textureLod(uPrior,vec2(centre.x,lo.y),0.).rgb*(a.y*mid.x)
              +textureLod(uPrior,vec2(centre.x,hi.y),0.).rgb*(d.y*mid.x);
    return value/(mid.x+mid.y-mid.x*mid.y);
}
void main(){
    ivec2 pixel=ivec2(gl_FragCoord.xy);
    ivec2 edge=textureSize(uPresented,0)-1;
    vec3 current=texelFetch(uPresented,pixel,0).rgb;
    float raw=texelFetch(uDepth,pixel,0).r;
    float depth=depthAt(raw);
    frag=vec4(current,depth);
    if(uWeight<.001)return;

    // Use the nearest visible surface for boundary velocity. The current
    // pixel still contributes its own colour and its own depth to history.
    float closest=raw;
    ivec2 chosen=pixel;
    vec3 low=vec3(10.),high=vec3(-10.),sum=vec3(0.),sum2=vec3(0.);
    vec3 estimate=vec3(0.);
    float support=0.;
    vec2 jitter=uJitter/uPixel;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
       ivec2 key=clamp(pixel+ivec2(x,y),ivec2(0),edge);
       vec3 value=opponent(texelFetch(uPresented,key,0).rgb);
       sum+=value;
       sum2+=value*value;
       low=min(low,value);
       high=max(high,value);
       // Reconstruct the current estimate at the unjittered pixel centre.
       // Use this more heavily on newly visible edges and moving detail.
       vec2 d=vec2(x,y)-jitter;
       float tent=exp2(-dot(d,d)*3.679);
       estimate+=value*tent;
       support+=tent;
       if(x!=0||y!=0){
           float probe=texelFetch(uDepth,key,0).x;
           if(probe<closest){closest=probe;chosen=key;}
       }
    }
    if(depthAt(closest)>depth*.956){chosen=pixel;closest=raw;}
    vec2 at=(vec2(chosen)+.5)*uPixel;
    vec4 v=uInvProj*vec4(at*2.-1.,closest*2.-1.,1.);
    vec3 previous=(uWorld*vec4(v.xyz/v.w,1.)).xyz;
    float key=texelFetch(uSceneColor,chosen,0).a;
    bool solid=abs(closest-texelFetch(uSceneDepth,chosen,0).r)<.00000023;
    if(key>2.5&&solid){
      int id=int(key+.5)-3;
      mat4 shift=mat4(texelFetch(uPreviousPose,ivec2(0,id),0),texelFetch(uPreviousPose,ivec2(1,id),0),
                      texelFetch(uPreviousPose,ivec2(2,id),0),texelFetch(uPreviousPose,ivec2(3,id),0));
      previous=(shift*vec4(previous,1.)).xyz;
    }
    vec4 before=uFormer*vec4(previous,1.);
    vec2 velocity=before.xy/max(.001,before.w)*.5+.5+uJitter-at;
    vec2 old=coord+velocity;
    if(before.w<=.01||any(lessThan(old,vec2(.0)))||any(greaterThanEqual(old,vec2(1.))))return;
    vec4 nearest=texelFetch(uPrior,ivec2(old/uPixel),0);
    vec3 oldSample=uQuality>.92?fromPrevious(old):textureLod(uPrior,old,0.).rgb;
    vec3 prior=opponent(oldSample);
    float speed=length(velocity/uPixel);
    float motion=smoothstep(.25,8.,speed);
    float mismatch=abs(nearest.a-before.w)/max(.13,before.w);
    float reveal=smoothstep(.012,.106,mismatch)*smoothstep(.37,2.6,speed);
    vec3 mean=sum/9.;
    vec3 sigma=sqrt(max(vec3(.000001),sum2/9.-mean*mean));
    vec3 halfRange=sigma*(1.523-.365*motion-.34*reveal)+vec3(.006,.003,.003);
    low=max(low-.006,mean-halfRange);
    high=min(high+.006,mean+halfRange);
    // Clip along the colour vector so a red scarf stays red even against
    // a bright cloud. Variance clamping limits stale accents at occlusions.
    vec3 centre=(high+low)*.5;
    vec3 extent=(high-low)*.5+.0001;
    vec3 delta=prior-centre;
    vec3 off=abs(delta/extent);
    prior=centre+delta/max(1.,max(off.x,max(off.y,off.z)));
    float reconstruction=.277+.312*motion+.39*reveal;
    if(key>1.5&&key<2.5)reconstruction=max(reconstruction,.563+.282*motion);
    current=mix(current,colour(estimate/support),reconstruction);
    float drift=abs(prior.x-opponent(current).x);
    float k=min(uWeight,.937-.184*motion-.342*reveal);
    if(!solid)k=min(k,.74-.181*motion);
    if(key>1.5&&key<2.5)k=min(k,.892-.155*motion);
    k*=1.-smoothstep(.251,.693,drift)*(.112+.128*motion);
    frag.rgb=clamp(mix(current,colour(prior),k),.0,1.);
}
