varying vec2 st;
uniform sampler2D frame,haze,glow,grain,depth;
uniform vec2 pixel;
uniform float time,fade,focalDistance;
vec3 film(vec3 x){
 // Shoulder and toe applied in display-linear space.
 return clamp(x*(2.12*x+.035)/(x*(2.03*x+.54)+.16),0.,1.);
}
void main(){
 vec2 q=st-.5;
 vec4 fog=texture2D(haze,st);
 vec3 scene=texture2D(frame,st).rgb;
 scene.r=mix(scene.r,texture2D(frame,st+pixel*q*2.).r,.45);
 scene.b=mix(scene.b,texture2D(frame,st-pixel*q*2.).b,.45);
 // Thin-lens defocus. Recover the linear distance from the perspective
 // depth buffer with the same near and far planes as the room camera.
 float d=texture2D(depth,st).r;
 float z=1./mix(1./.04,1./45.,d);
 float radius=min(3.,max(0.,abs(1./z-1./focalDistance)-.067)*8.);
 if(radius>.25){
   vec3 ring=vec3(0.);
   for(int i=0;i<8;i++){
     float a=float(i)*.785398;
     vec2 offset=vec2(cos(a),sin(a))*pixel*radius;
     ring+=texture2D(frame,st+offset).rgb;
   }
   scene=mix(scene,ring*.125,.85*smoothstep(.25,1.3,radius));
 }
 vec3 hdr=scene*fog.a+fog.rgb+texture2D(glow,st).rgb*.32;
 float edge=1.-smoothstep(.06,.59,dot(q,q))*.85;
 vec3 color=pow(film(hdr*edge*1.06),vec3(.4545));
 color+=.024*(texture2D(grain,gl_FragCoord.xy/512.+fract(time)).r-.5);
 gl_FragColor=vec4(color*fade,1.);
}
