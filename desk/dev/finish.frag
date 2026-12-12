varying vec2 st;
uniform sampler2D frame,haze,glow,grain;
uniform vec2 pixel;
uniform float time,fade;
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
 vec3 hdr=scene*fog.a+fog.rgb+texture2D(glow,st).rgb*.32;
 float edge=1.-smoothstep(.06,.59,dot(q,q))*.85;
 vec3 color=pow(film(hdr*edge*1.06),vec3(.4545));
 color+=.024*(texture2D(grain,gl_FragCoord.xy/512.+fract(time)).r-.5);
 gl_FragColor=vec4(color*fade,1.);
}
