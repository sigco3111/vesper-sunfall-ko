in vec2 coord;
out vec4 result;
uniform sampler2D uVolume;
uniform vec3 uSun;
uniform float uSeed;

// Pairs of adjacent Z slices are packed in RG. Hardware interpolation supplies XY.
float noise3(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 uv=i.xy+vec2(37,17)*i.z+f.xy;
    vec2 n=textureLod(uVolume,(uv+.5)/256.,0.).rg;
    return mix(n.r,n.g,f.z);
}
float cloud(vec3 p,bool fine){
    float altitude=(p.y-.78)/.73;
    if(altitude<0.||altitude>1.)return 0.;
    vec3 q=(p+vec3(-.9,2.,uSeed))*vec3(1.38,1.8,1.38);
    float shape=noise3(q*.48)*.28+noise3(q)*.39+noise3(q*2.19)*.21+noise3(q*5.24)*.10;
    float layer=smoothstep(.0,.26,altitude)*(1.-smoothstep(.34,1.,altitude));
    float t=shape-.563+.099*layer;
    if(fine&&t>-.056){
        t+=.102*(noise3(q*10.6)-.5)+.061*(noise3(q*22.9)-.5)+.033*(noise3(q*49.6)-.5);
    }
    return clamp(t*7.8,0.,1.)*layer;
}
void main(){
    vec2 p=coord*2.-1.;
    vec3 dir=vec3(2.*p.x,1.-dot(p,p),2.*p.y)/(1.+dot(p,p));
    if(dir.y<.003){result=vec4(0.);return;}
    float start=.78/max(.052,dir.y),stop=1.51/max(.052,dir.y);
    float sun=clamp(dot(dir,uSun),0.,1.);
    float stepLen=(stop-start)/52.;
    float jitter=.195+.61*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 sum=vec3(0.);
    float trans=1.;
    for(int i=0;i<52;i++){
        vec3 q=dir*(start+(float(i)+jitter)*stepLen);
        float den=cloud(q,true);
        if(den<.002)continue;
        float light=cloud(q+uSun*.065,false)*.50+cloud(q+uSun*.15,false)*.48
                   +cloud(q+uSun*.30,false)*.38+cloud(q+uSun*.53,false)*.17;
        float intensity=exp(-3.8*light);
        float powder=(1.-exp(-den*6.));
        vec3 color=mix(vec3(.208,.354,.492),vec3(.672,.851,.979),smoothstep(.76,1.44,q.y));
        color+=vec3(1.81,1.52,1.126)*intensity*(.55+pow(sun,8.)*1.1+pow(sun,45.)*2.)*(.64+.36*powder);
        float a=1.-exp(-den*stepLen*37.);
        sum+=trans*a*color;
        trans*=1.-a;
        if(trans<.006)break;
    }
    result=vec4(sum,1.-trans)*smoothstep(.017,.22,dir.y);
}
