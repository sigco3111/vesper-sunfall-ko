precision highp sampler3D;
uniform sampler3D uVapour;
uniform vec4 uFalls[8];
uniform float uSlipActive;
uniform sampler2D uSlipMap;
uniform vec2 uPixel;
uniform vec2 uJitter;
uniform mat4 uInvProj;
uniform mat4 uWorld;
uniform mat4 uSun1;
uniform mat4 uSun2;
uniform sampler2D uSceneDepth;
uniform sampler2D uSceneColor;
uniform vec3 uFocus;
uniform float uQuality;
flat in int outlet;
in vec3 exitPoint;
out vec4 frag;

float incident(vec3 at){
    vec3 q=(uSun1*vec4(at,1.)).xyz;
    float light=1.;
    if(max(abs(q.x-.5),abs(q.y-.5))<.494)light=step(q.z,rayDepth(uCaster1,q.xy));
    else {
        q=(uSun2*vec4(at,1.)).xyz;
        if(max(abs(q.x-.5),abs(q.y-.5))<.5)light=step(q.z,rayDepth(uCaster2,q.xy));
    }
    return light;
}
void main(){
    vec4 src=uFalls[outlet];
    vec3 delta=exitPoint-cameraPosition;
    float lengthToExit=length(delta);
    vec3 ray=delta/lengthToExit;
    float width=(src.w-1.69)/.729;
    vec3 centre=vec3(src.x,.5*src.y,src.z-1.35);
    vec3 extent=vec3(.845*width+4.,centre.y,9.26);
    vec3 relative=cameraPosition-centre;
    vec3 entry=(-sign(ray)*extent-relative)/(ray+vec3(.0000001));
    float first=max(0.,max(entry.x,max(entry.y,entry.z)));
    if(first>385.)discard;
    vec2 uv=gl_FragCoord.xy*uPixel;
    float d=textureLod(uSceneDepth,uv,0.).x;
    vec4 world=uInvProj*vec4(uv*2.-1.,d*2.-1.,1.);
    float span=min(lengthToExit,length(world.xyz/world.w))-first;
    if(span<.004)discard;

    // The sheet carries the fast specular bands. A second, genuinely 3D
    // population of entrained droplets fills the curl on either side.
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))+uJitter.y/uPixel.y);
    float rate=sqrt(4.905/src.y);
    float temporal=rate*uTime;
    float timeScale=sqrt(19.62*src.y);
    vec3 toSaddle=mix(uPlayer+vec3(0.,1.78,0.),uFocus,.72)-cameraPosition;
    float along=dot(toSaddle,ray);
    float separation=length(along*ray-toSaddle);
    float protect=1.-smoothstep(1.421,4.284,separation);
    bool machine=textureLod(uSceneColor,uv,0.).a>2.5&&length(world.xyz/world.w)<18.;
    if(machine)protect=max(protect,.84);
    int samples=int(clamp(span*1.29+4.,8.,uQuality>1.03?32.:22.));
    float dt=span/float(samples);
    vec3 firstPoint=cameraPosition+ray*(first+dt*jitter);
    float back=pow(sat(dot(ray,uSun)),6.);
    float pass=1.,scatter=0.,diffuse=0.;
    for(int i=0;i<samples;i++){
        vec3 p=firstPoint+ray*(float(i)*dt);
        float f=sqrt(sat((src.y-2.759-p.y)/src.y));
        float x=p.x-src.x;
        float c=1.-min(1.,f/.29);
        float contact=-10.55+5.818*(1.-c*c)+4.73*f;
        float offset=p.z-src.z-contact;
        float reach=.5*width*(1.+.224*f);
        float dist=length(vec2(max(0.,abs(x)-reach*.786),offset-.689*f));
        float fraction=abs(x)/reach;
        if(f>.047&&dist<2.36+5.63*f){
            float flow=f-temporal;
            vec3 st=vec3(p.x*.059,flow*timeScale*.04,(p.z-uTime*.27)*.062);
            float plume=textureLod(uVapour,st,0.).x;
            float wisps=textureLod(uVapour,st.zxy*2.823+plume*.167,0.).x;
            float filament=textureLod(uVapour,st.yzx*7.15+wisps*.16,0.).x;
            float aerosol=.531*plume+.319*wisps+.15*filament;
            float depth=smoothstep(.294,.759,aerosol);
            float spread=.567+3.79*f*f+.376*reach+.812*plume;
            float stripe=1.-smoothstep(.05,2.59+2.*f+plume,abs(offset-.241*f));
            float shape=1.-smoothstep(.136,spread,dist);
            shape*=1.-smoothstep(.418,1.31+.48*f,fraction+.446*(.46-aerosol));
            shape*=smoothstep(.0,.36,f)*smoothstep(.0,1.5,p.y);
            float density=shape*(.017+.181*depth)*(.213+.63*f+.369*stripe);
            density*=1.-protect*(1.-smoothstep(along+.45,along+3.1,first+float(i)*dt))*.932;
            if(uSlipActive>.5&&density>.0008){
                vec2 at=vec2((float(outlet)+clamp(.5+.5*x/reach,.007,.993))*.125,flow);
                float gap=textureLod(uSlipMap,at,0.).r;
                density*=1.-.86*smoothstep(.036,.71,gap);
            }
            float opacity=1.-exp(-density*dt);
            float w=pass*opacity;
            scatter+=w*incident(p)*(.767+.396*filament);
            diffuse+=w*(.594+.713*aerosol);
            pass*=1.-opacity;
        }
    }
    float alpha=1.-pass;
    if(alpha<.002)discard;
    vec3 light=vec3(.379,.504,.562)*diffuse;
    light+=vec3(.707,.59,.44)*scatter*(.73+back*1.37);
    light/=alpha;
    light*=mix(vec3(1.),vec3(.056,.173,.321),uNight);
    frag=vec4(fogged(light,cameraPosition+ray*(first+.39*span)),alpha*(1.-smoothstep(209.,385.,first)));
}
