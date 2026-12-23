varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float time,vignetteStrength,reading,daylight,lid,openView,curve;
uniform vec2 clubLens;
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
// Diffuse fine edges before the film curve, keeping bright point sources.
// The footprint follows the real buffer size on high-DPI screens.
vec3 lens(vec2 p){
  vec2 size=vec2(textureSize(tDiffuse,0));
  vec2 q=p-.5;
  float radius=clamp(min(size.x,size.y)*.00113,.78,1.53);
  vec2 d=(radius*(.87+.96*dot(q,q))*(1.-.62*reading))/size;
  vec2 x=vec2(d.x,0.),y=vec2(0.,d.y);
  vec3 c=.17*texture2D(tDiffuse,p).rgb;
  c+=.142*(texture2D(tDiffuse,p+x).rgb+texture2D(tDiffuse,p-x).rgb+
       texture2D(tDiffuse,p+y).rgb+texture2D(tDiffuse,p-y).rgb);
  vec2 a=(x+y)*1.39,b=(x-y)*1.39;
  return c+.0655*(texture2D(tDiffuse,p+a).rgb+texture2D(tDiffuse,p-a).rgb+
       texture2D(tDiffuse,p+b).rgb+texture2D(tDiffuse,p-b).rgb);
}
void main(){
  vec2 q=vUv-.5;
  vec2 uv=.5+q*(1.+curve*pow(length(q),2.5));
  if(any(notEqual(uv,clamp(uv,0.,1.)))){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  float grade=clubLens.x, diffusion=clubLens.y;
  vec3 c=vec3(0.);
  if(diffusion<1.){
    vec2 shift=vec2(mix(min(.00165,2.1/resolution.x),.00013,max(openView,reading)),0.);
    c=vec3(texture2D(tDiffuse,uv+shift).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-shift).b);
    if(daylight>.6 || openView>.6) c=smoothEdges(uv,c);
  }
  if(diffusion>0.) c=mix(c,lens(uv),diffusion);
  float edge=1.-smoothstep(.306,.612,length(uv-.5));
  float vignette=mix(1.,edge,vignetteStrength*(1.-.82*reading)*(1.-.74*openView));
  vignette*=1.-grade*(.29-.23*reading)*smoothstep(.26,.705,length(q));
  c*=vignette;
  if(grade>0.){
    float y=dot(c,vec3(.26,.65,.09));
    // Keep some of the red in the lamps but mute the spill on the crowd.
    float red=smoothstep(.04,.31,c.r-max(c.b,c.g));
    float chroma=.41+.095*smoothstep(.04,.28,y)+.22*red;
    vec3 muted=mix(vec3(y),c,chroma);
    float exposure=.655+.285*smoothstep(.035,.38,y)+.073*reading;
    c=mix(c,muted*exposure,grade);
  }
  vec3 negative=max(vec3(0.),c*1.41-.0028);
  // Gentle toe and a luminance-preserving shoulder for the red and white cues.
  c=pow(max(c,vec3(0.)),vec3(1.12))*1.22;
  float peak=max(c.r,max(c.g,c.b));
  vec3 film=mix(c/(1.+c),c/(1.+peak),.24);
  vec3 day=max(vec3(.0),c*.79-.004);
  vec3 stock=day*(day*2.35+.22)/(day*(day*2.38+1.)+.265);
  film=mix(film,mix(stock,film,.19),daylight);
  // Roll the cores of the moving heads gently into white.
  vec3 printLight=negative*(negative*1.92+.137)/(negative*(negative*1.88+.77)+.226);
  film=mix(film,mix(printLight,film,.23),openView);
  film*=(1.-(.035-.027*reading)*(1.-daylight)*(1.-openView)*(1.-sin(uv.y*800.+time*2.)));
  float grain=noise(gl_FragCoord.xy+fract(time)*273.)-.5;
  film+=vignette*mix(.006+grain*.005,.0013+grain*.0041,openView)*(1.-reading*.76)*(1.-grade);
  if(grade>0.){
    float y=dot(film,vec3(.26,.65,.09));
    // Cool blacks, a warmer shoulder and fine monochrome grain.
    vec3 tint=mix(vec3(.845,.945,.97),vec3(1.,.992,.94),smoothstep(.012,.29,y));
    vec3 silver=film*tint*mix(.846,1.025,smoothstep(.008,.22,y));
    silver+=vec3(.0011,.00114,.00118)+(.0012+.021*sqrt(max(y,.0)))*grain;
    film=mix(film,silver,grade);
  }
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
