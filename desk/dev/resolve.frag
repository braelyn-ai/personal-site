varying vec2 vUv;
uniform sampler2D hdr,depthMap,haze;
uniform vec2 pixel;
uniform float roomOn;
float linearZ(vec2 uv){return .1/(1.0001-texture2D(depthMap,uv).r);}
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
 gl_FragColor=vec4(c+roomOn*texture2D(haze,vUv).rgb,1.);
}
