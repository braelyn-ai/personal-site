varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float time,vignetteStrength,reading,daylight,lid,openView,curve;
float noise(vec2 p){vec3 h=fract(p.xyx*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
float lightness(vec3 c){
  float l=dot(c,vec3(.26,.65,.09));
  return sqrt(l/(1.+l));
}
// Follow diagonal edges along the catwalk, freestanding treads and chrome.
vec3 smoothEdges(vec2 p,vec3 centre){
  vec2 texel=1./vec2(textureSize(tDiffuse,0));
  float a=lightness(texture2D(tDiffuse,p+texel*vec2(-1.,1.)).rgb);
  float b=lightness(texture2D(tDiffuse,p+texel).rgb);
  float c=lightness(texture2D(tDiffuse,p-texel).rgb);
  float d=lightness(texture2D(tDiffuse,p+texel*vec2(1.,-1.)).rgb);
  float l=lightness(centre);
  float low=min(l,min(min(a,b),min(c,d))), high=max(l,max(max(a,b),max(c,d)));
  if(high-low<max(.037,.129*high))return centre;
  vec2 dir=vec2((c+d)-(a+b),(a+c)-(b+d));
  dir/=min(abs(dir.x),abs(dir.y))+.042*(a+b+c+d)+.007;
  dir=clamp(dir,-4.,4.)*texel;
  vec3 close=.5*(texture2D(tDiffuse,p-dir*.165).rgb+texture2D(tDiffuse,p+dir*.165).rgb);
  vec3 wide=close*.5+.25*(texture2D(tDiffuse,p-dir*.49).rgb+texture2D(tDiffuse,p+dir*.49).rgb);
  float y=lightness(wide);
  return mix(centre,(y<low||y>high)?close:wide,.63);
}
void main(){
  vec2 q=vUv-.5;
  vec2 uv=.5+q*(1.+curve*pow(length(q),2.5));
  if(any(notEqual(uv,clamp(uv,0.,1.)))){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec2 shift=vec2(mix(min(.00165,2.1/resolution.x),.00013,max(openView,reading)),0.);
  vec3 c=vec3(texture2D(tDiffuse,uv+shift).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-shift).b);
  if(daylight>.6 || openView>.6) c=smoothEdges(uv,c);
  float edge=1.-smoothstep(.306,.612,length(uv-.5));
  float vignette=mix(1.,edge,vignetteStrength*(1.-.82*reading)*(1.-.74*openView));
  c*=vignette;
  vec3 negative=max(vec3(0.),c*1.41-.0028);
  // Gentle toe and a luminance-preserving shoulder for the red and white cues.
  c=pow(max(c,vec3(0.)),vec3(1.12))*1.22;
  float peak=max(c.r,max(c.g,c.b));
  vec3 film=mix(c/(1.+c),c/(1.+peak),.24);
  vec3 day=max(vec3(.0),c*.79-.004);
  vec3 stock=day*(day*2.35+.22)/(day*(day*2.38+1.)+.265);
  film=mix(film,mix(stock,film,.19),daylight);
  // Keep the black level in the steel while rolling the beam cores
  // gradually into white. Preserve the saturated edges of the red lamps.
  vec3 printLight=negative*(negative*1.92+.137)/(negative*(negative*1.88+.77)+.226);
  film=mix(film,mix(printLight,film,.23),openView);
  film*=(1.-(.035-.027*reading)*(1.-daylight)*(1.-openView)*(1.-sin(uv.y*800.+time*2.)));
  float grain=noise(gl_FragCoord.xy+fract(time)*273.)-.5;
  film+=vignette*mix(.006+grain*.005,.0013+grain*.0041,openView)*(1.-reading*.76);
  // Occlude the bloomed frame. The upper lid sweeps most of the way
  // down while the lower lid only rises a little. Both meet on one arc.
  if(lid>0.){
    float x=2.*q.x;
    float seam=-.126+.037*x*x+.016*x;
    float gap=1.-lid;
    float upper=seam+gap*(.93-.29*x*x)-.052*lid;
    float lower=seam-gap*(.63-.23*x*x)+.046*lid;
    float d=min(upper-q.y,q.y-lower);
    float penumbra=mix(.036,.073,gap);
    float aperture=smoothstep(-penumbra,penumbra,d);
    vec3 warmth=vec3(.039,.006,.003)*exp(-23.*abs(d));
    film=(film*aperture+warmth*lid)*smoothstep(.0,.13,gap);
  }
  gl_FragColor=vec4(max(film,vec3(0.)),1.);
  #include <colorspace_fragment>
}
