in vec2 coord;
out vec4 result;
uniform int uLayer;
uniform sampler2D uBase;

vec2 hash22(vec2 p) {
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.xx+a.yz)*a.zy);
}
float vn(vec2 st, float n) {
    vec2 p=floor(st*n),f=fract(st*n);
    vec2 u=f*f*(3.-2.*f);
    return mix(mix(hash22(mod(p,n)).x,hash22(mod(p+vec2(1,0),n)).x,u.x),
               mix(hash22(mod(p+vec2(0,1),n)).x,hash22(mod(p+1.,n)).x,u.x),u.y);
}
vec2 voronoi(vec2 st,float scale) {
    vec2 p=floor(st*scale),f=fract(st*scale);
    vec2 dist=vec2(9.);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        vec2 g=vec2(i,j);
        vec2 delta=g+hash22(mod(p+g,scale))-f;
        float d=dot(delta,delta);
        dist=vec2(min(dist.x,d),min(dist.y,max(dist.x,d)));
    }
    return sqrt(dist);
}
float fbm(vec2 p,float s) {
    float a=.5,h=0.;
    for(int i=0;i<7;i++){
        h+=vn(p,s)*a;
        s*=2.; a*=.52;p+=vec2(.1489,.54321);
    }
    return h;
}
float stone(vec2 uv) {
    vec4 p=textureLod(uBase,uv,0.);
    vec4 d=textureLod(uBase,uv*3.+vec2(.27,.55),0.);
    vec4 k=textureLod(uBase,uv*9.,0.);
    return .53*p.x+.11*p.z-.075*(1.-p.y)+.19*d.x+.09*d.z-.024*(1.-d.y)+.07*k.x+.02*k.z+.012*p.w;
}
void main(){
    vec2 p=coord;
    if(uLayer==0){
        float f=fbm(p,8.);
        float d=fbm(p.yx+.315,8.);
        vec2 v=voronoi(p+.065*vec2(f,d),9.);
        float crack=smoothstep(.002,.045,v.y-v.x);
        float grain=hash22(floor(gl_FragCoord.xy)).x;
        result=vec4(f,crack,1.-abs(d*2.-1.),grain);
    }else{
        vec2 d=vec2(1./float(textureSize(uBase,0).x),0.);
        float h=stone(p);
        vec2 grad=vec2(stone(p+d.xy)-stone(p-d.xy),stone(p+d.yx)-stone(p-d.yx));
        result=vec4(.5-grad*4.5,h,texture(uBase,p).y);
    }
}
