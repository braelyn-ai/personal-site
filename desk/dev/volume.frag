varying vec2 st;
uniform sampler2D depth,grain;
uniform mat4 unproject;
uniform vec3 eye;
uniform float time,pulse,flash,show;
float beam(vec3 q,vec3 axis,float width){
 float d=dot(q,axis);
 float r=length(q-d*axis)/(.026+max(0.,d)*width);
 return max(0.,1.-r*r)*step(0.,d)/(1.+d*.28);
}
// Both the bolt and its scattered light follow the same channel.
float bolt(float y){
 return .24*sin(5.*y)+.11*sin(13.*y)+.05*sin(31.*y)+.022*sin(73.*y);
}
float channel(vec2 p){
 float primary=abs(p.x-bolt(p.y));
 float fork=abs(p.x-bolt(p.y)*.65-.8*(.8-p.y));
 return min(primary,p.y<.8?fork*2.7:100.);
}
void main(){
 float z=texture2D(depth,st).r;
 vec4 farPoint=unproject*vec4(st*2.-1.,z*2.-1.,1.);
 vec3 ray=farPoint.xyz/farPoint.w-eye;
 float ds=min(length(ray),26.)/26.;
 vec3 dir=normalize(ray);
 float jitter=texture2D(grain,gl_FragCoord.xy/512.).r;
 vec3 fog=vec3(0.);
 float tr=1.;
 vec3 axis=normalize(vec3(.67+.32*sin(time*.45),-1.,.19));
 for(int i=0;i<26;i++){
  vec3 p=eye+dir*(float(i)+jitter)*ds;
  float club=smoothstep(1.,4.,-p.z);
  float density=.009+.07*club;
  float smoke=texture2D(grain,p.xy*.058+p.z*.039+vec2(time*.013,0.)).g;
  density*=.42+smoke*1.22;
  float red=exp(-.105*dot(p.xy-vec2(0.,-.7),p.xy-vec2(0.,-.7)));
  float rays=beam(p-vec3(-3.,5.,-6.),axis,.087)+beam(p-vec3(3.,5.,-7.),axis*vec3(-1.,1.,1.),.073);
  if(show==2.){
   vec2 offset=vec2(channel(p.xy),p.z+8.);
   rays+=flash*.12/(.033+dot(offset,offset));
  }
  vec3 source=vec3(.008,.014,.026)+club*((show==1.?vec3(.016,.24,.64):vec3(1.,.021,.009))*red*pulse*.55+vec3(.34,.51,.76)*(rays*5.+flash));
  if(p.y>0.)source+=vec3(1.,.63,.24)*beam(p-vec3(1.28,1.14,.22),vec3(0.,-1.,0.),.64)*5.;
  float t=exp(-density*ds);
  fog+=tr*(1.-t)*source;tr*=t;
 }
 // Resolve the narrow core analytically between integration samples.
 if(show==2.&&dir.z<-.01){
  float hit=(-8.-eye.z)/dir.z;
  if(hit>0.&&hit<length(ray)){
   vec2 pos=eye.xy+hit*dir.xy;
   float x=channel(pos);
   fog+=vec3(.57,.78,1.)*flash*tr*(4.*exp(-x*39.)+.6*exp(-x*8.));
  }
 }
 gl_FragColor=vec4(fog,tr);
}
