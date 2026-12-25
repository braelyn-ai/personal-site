varying vec2 vUv;
uniform sampler2D hdr,depthMap,haze,grain;
uniform mat4 unproject,viewProjection;
uniform vec2 pixel;
uniform float roomOn, showClub;
uniform vec3 eye;
float linearZ(vec2 uv){return .1/(1.0001-texture2D(depthMap,uv).r);}
// Near a dancer the half- or quarter-width scatter can otherwise leak a
// bright block over a shoulder. Reject neighbours behind the silhouette.
vec4 atmosphere(float depth){
 if(showClub<.5 || eye.z<18.) return texture2D(haze,vUv);
 vec2 size=vec2(textureSize(haze,0));
 vec2 p=vUv*size-.5;
 vec2 f=fract(p);
 float total=0.;
 vec4 sum=vec4(0.);
 for(int i=0;i<4;i++){
    vec2 corner=vec2(i&1,i>>1);
    vec2 uv=(floor(p)+.5+corner)/size;
    vec2 w=mix(1.-f,f,corner);
    float delta=(linearZ(uv)-depth)/depth;
    float k=(w.x*w.y+.003)/(1.+delta*delta*92.);
    sum+=texture2D(haze,uv)*k;
    total+=k;
 }
 return sum/total;
}
// The broad ceiling and lamp reflections are already on the concrete.
// Trace only the first few metres above the wet floor for moving objects
// that break up those highlights. Reuse the scene depth and colour.
vec3 floorReflection(vec3 floorColor, float depth){
 if(showClub<.5 || eye.y> -8. || eye.x< -49. || eye.z<20. || depth>46.) return floorColor;
 vec4 farPoint=unproject*vec4(vUv*2.-1.,1.,1.);
 vec3 ray=farPoint.xyz-eye*farPoint.w;
 vec3 p=eye+depth*ray;
 if(abs(p.y+27.)>.024 || abs(p.x)>46. || p.z<23. || p.z>97.)return floorColor;
 vec3 v=normalize(ray);
 float angle=1.-smoothstep(.41,.94,-v.y);
 if(angle<.01)return floorColor;
 // Distort along the same trowel marks as the analytic reflections.
 float streak=texture2D(grain,p.xz*vec2(2.4,35.)/256.).r;
 float grit=texture2D(grain,p.xz*21./256.).r;
 float gloss=smoothstep(.22,.74,.57*texture2D(grain,p.xz*.38/256.).r+.43*streak);
 vec2 slope=(vec2(streak,grit)-.5)*mix(.091,.023,gloss);
 vec3 dir=reflect(v,normalize(vec3(slope.x,1.,slope.y)));
 vec4 stepClip=viewProjection*vec4(dir,0.);
 vec3 start=vec3(vUv,1.)*depth;
 vec3 stepUV=vec3(.5*(stepClip.xy+stepClip.w),stepClip.w);
 float shine=angle*(.26+.54*gloss)*(1.-smoothstep(27.,46.,depth));
 for(int i=1;i<=FLOOR_STEPS;i++){
    float s=(float(i)+.29*(grit-.5))/float(FLOOR_STEPS);
    float span=s*(1.9+8.6*s);
    vec3 check=start+stepUV*span;
    vec2 uv=check.xy/check.z;
    vec2 edge=min(uv,1.-uv);
    if(check.z<.1 || min(edge.x,edge.y)<=0.)break;
    float dz=check.z-linearZ(uv);
    if(dz<.02)continue;
    // Reject nearer silhouettes crossing the ray and fade to the
    // environment highlight near a screen edge or a worn patch.
    float hit=1.-smoothstep(.52,1.18+2.1*s,dz);
    hit*=smoothstep(0.,.052,min(edge.x,edge.y))*(1.-smoothstep(.28,1.,s));
    vec3 bounce=texture2D(hdr,uv).rgb;
    return mix(floorColor,.23*min(bounce,vec3(.77,.69,.66)),shine*hit);
 }
 return floorColor;
}

void main(){
 vec3 c=texture2D(hdr,vUv).rgb;
 float z=linearZ(vUv);
 float occ=0.;
 for(int i=0;i<8;i++){
   float angle=float(i)*2.399963;
   vec2 offset=vec2(cos(angle),sin(angle))*(1.+float(i)*.83)*pixel;
   float dz=(z-linearZ(vUv+offset))/z;
   occ+=smoothstep(.005,.02,dz)*(1.-smoothstep(.04,.18,dz));
 }
 c=floorReflection(c,z)*(1.-occ*.061);
 vec4 air=atmosphere(z);
 gl_FragColor=vec4(c*air.a+roomOn*air.rgb,1.);
}
