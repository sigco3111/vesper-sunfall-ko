uniform vec3 uSun;
uniform vec3 uSunlight;
uniform float uTime;
uniform float uDawn;
uniform float uNight;
uniform sampler2D uCloud;
uniform sampler2D uDaylight;
uniform sampler2D uNoise;
uniform sampler2D uRock;
uniform vec3 uPlayer;
uniform vec3 uSpeed;
uniform vec4 uPulse;
uniform vec4 uBlast;

float sat(float x){return clamp(x,0.,1.);}
float pow2(float x){return x*x;}
vec3 srgb(vec3 x){return x*x;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}

vec3 daylight(vec3 dir,float lod,float cosine){
    // Log encoding preserves the bright parts of the source dome in a
    // small texture. Align its direct disk with the shadow projection.
    float yaw=atan(dir.x,-dir.z)+.36837946;
    float elevation=atan(max(.0001,dir.y)*.85373868,max(.00001,length(dir.xz)));
    vec2 uv=vec2(.637329102+.159154943*yaw,1.-.636619772*elevation);
    vec2 flow=vec2(.0113,.00186)*sin(.01526*uTime+.23*sin(uv.x*12.566));
    uv+=flow*(1.-smoothstep(.822,.999,cosine))*(1.-uv.y);
    vec3 encoded=textureLod(uDaylight,uv,max(.0,lod-.67)).rgb;
    vec3 sunlit=(exp2(encoded*6.265)-1.)/4.28;
    sunlit*=vec3(1.044,.978,.917);
    return sunlit;
}
vec3 skyLight(vec3 dir,float sharpness) {
    float y=max(0.,dir.y);
    float look=sat(dot(dir,uSun));
    float depth=pow(1.-y,4.);
    vec3 blue=daylight(dir,sharpness,look);
    vec3 glow=vec3(1.,.643,.299)*(.181*pow(look,7.)+.47*pow(look,83.));
    vec2 pos=dir.xz/(y+1.)*.5+.5;
    vec4 cl=textureLod(uCloud,pos+vec2(uTime*.00018,0.)*y,sharpness);
    float bank=.279*smoothstep(.018,.097,y)*(1.-smoothstep(.39,.973,y));
    blue=mix(blue,blue*(1.-cl.a)+cl.rgb+glow*.34*cl.a,bank);
    blue+=glow;
    blue=mix(blue,vec3(.637,.758,.821)+glow,smoothstep(.73,.991,depth)*.916);
    blue+=vec3(23.,18.,10.5)*smoothstep(.99979,.99991,look)*(1.-cl.a*.51);
    if(uNight>0.){
        vec3 night=mix(vec3(.002,.004,.021),vec3(.048,.106,.227),pow(1.-y,3.37));
        vec3 halo=vec3(.27,.49,.93)*(.061*pow(look,14.)+.127*pow(look,89.)+.419*pow(look,469.));
        float coverage=cl.a*smoothstep(.012,.272,y);
        night=night*(1.-.677*coverage)+vec3(.029,.057,.12)*min(vec3(2.),cl.rgb)*.541*coverage;
        blue=mix(blue,night+halo,uNight);
    }
    return blue;
}
vec3 hazeColor(vec3 dir) {
    float look=sat(dot(dir,uSun));
    vec3 day=mix(vec3(.133,.249,.354),vec3(.346,.553,.762),sat(dir.y+.342))
           +vec3(1.,.749,.429)*(.116*pow(look,4.)+.852*pow(look,51.));
    vec3 night=mix(vec3(.009,.042,.086),vec3(.052,.121,.242),sat(dir.y+.47))
           +vec3(.084,.164,.288)*(.163*pow(look,4.)+.641*pow(look,52.));
    return mix(day,night,uNight);
}
vec3 fogged(vec3 c,vec3 world){
    vec3 delta=world-cameraPosition;
    float d=length(delta);
    vec3 ray=delta/max(d,.01);
    // Analytic optical depth for the distant air column. The shadowed
    // aerosol layer nearer the eye is integrated along the actual ray.
    float dy=delta.y*.0085;
    float integral=abs(dy)<.003?1.-.5*dy:(1.-exp(-dy))/dy;
    float lower=clamp(exp((31.-cameraPosition.y)*.0085)*integral,.06,1.396);
    float halfspace=max(d-7.,0.);
    float optical=halfspace*(.000244+.000301*lower)
          +max(0.,halfspace-162.)*(.000904+.00123*lower);
    vec3 tr=exp(-vec3(.784,1.,1.241)*optical);
    vec3 f=hazeColor(ray);
    return c*tr+f*(1.-tr);
}
