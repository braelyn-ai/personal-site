varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float time,vignetteStrength,reading;
float noise(vec2 p){vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
void main(){
  vec2 q=vUv-.5;
  vec2 uv=.5+q*(1.+.2*pow(length(q),2.5));
  if(any(notEqual(uv,clamp(uv,0.,1.)))){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec2 shift=vec2(mix(min(.00165,2.1/resolution.x),.00013,reading),0.);
  vec3 c=vec3(texture2D(tDiffuse,uv+shift).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-shift).b);
  float edge=1.-smoothstep(.306,.612,length(uv-.5));
  c*=mix(1.,edge,vignetteStrength*(1.-.82*reading));
  // Gentle toe and a luminance-preserving shoulder for the red and white cues.
  c=pow(max(c,vec3(0.)),vec3(1.12))*1.22;
  float peak=max(c.r,max(c.g,c.b));
  vec3 film=mix(c/(1.+c),c/(1.+peak),.24);
  film*=(1.-(.035-.027*reading)*(1.-sin(uv.y*800.+time*2.)));
  float grain=noise(gl_FragCoord.xy+fract(time)*273.)-.5;
  film+=mix(1.,edge,vignetteStrength*(1.-.82*reading))*(.006+grain*.005)*(1.-reading*.76);
  gl_FragColor=vec4(max(film,vec3(0.)),1.);
  #include <colorspace_fragment>
}
