// The service corridor is an analytic room. Solve ray/plane intersections
// for the four repeating walls, then composite a silhouette at the far end.
varying vec2 st;
uniform vec2 pixel;
uniform sampler2D grain;
uniform float seconds;
void main(){
 vec2 uv=(st-.5)*vec2(pixel.y/pixel.x,1.);
 float stepTime=min(seconds,10.);
 vec3 eye=vec3(.11*sin(stepTime*1.6),1.46+.03*sin(stepTime*5.),stepTime*.72);
 vec3 ray=normalize(vec3(uv, .71));
 vec3 dist=(vec3(sign(ray.x)*1.62,ray.y>0.?2.86:0.,18.)-eye)/ray;
 float d=min(dist.x,min(dist.y,dist.z));
 vec3 p=eye+ray*d;
 float tile=abs(fract(p.z*.33)-.5);
 float speck=texture2D(grain,vec2(p.x+p.y,p.z)*.36).r;
 float light=(.25+.75*exp(-tile*tile*12.))*(.96+.04*sin(seconds*34.));
 vec3 color=vec3(.94,.77,.39);
 if(dist.y==d){
  if(ray.y<0.)color=vec3(.34,.26,.12)*(.6+speck);
  else{
   color=vec3(.44,.43,.33)*step(.018,fract(p.z))*step(.02,fract(p.x+.5));
   if(abs(p.x)<.38&&tile<.23)color=vec3(3.2,3.2,2.4);
  }
 }else{
  color*=.9+.08*cos(p.z*68.);
  if(p.y<.14||p.y>2.76)color*=.18;
  if(tile<.16&&p.y<2.32)color*=.08;
 }
 color*=(.88+.18*speck)*light*exp(-.132*d);
 float rush=smoothstep(6.,7.6,seconds);
 vec2 q=uv*mix(10.,.79,rush)+vec2(.09*sin(stepTime*1.55),-.03);
 float head=length(q*vec2(1.05,.84));
 if(head<.18||length((q+vec2(0.,.61))*vec2(1.,.51))<.28)color*=.013;
 if(length(vec2(abs(q.x)-.064,q.y-.019))<.013||abs(length(q)-.105)<.005&&q.y<-.05)color=vec3(.94,.9,.72);
 gl_FragColor=vec4((color+.04*(speck-.5))*smoothstep(.15,1.3,seconds)*(1.-smoothstep(7.5,7.7,seconds)),1.);
}
