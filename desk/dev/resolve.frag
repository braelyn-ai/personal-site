varying vec2 vUv;
uniform sampler2D hdr,depthMap,haze;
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
 c*=1.-occ*.061;
 vec4 air=atmosphere(z);
 gl_FragColor=vec4(c*air.a+roomOn*air.rgb,1.);
}
