varying vec2 vUv;
uniform sampler2D depthMap;
uniform mat4 unproject;
uniform vec3 eye,spill;
uniform vec3 direction[5],beamColor[5];
uniform float time,door,kick,clubTime,showClub;
uniform vec3 cue;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float cone(vec3 q,vec3 axis,float width){
  float t=dot(q,axis);
  float r2=max(.0,dot(q,q)-t*t);
  float w=.20+width*max(0.,t);
  float f=max(0.,1.-r2/(w*w));
  return f*f*step(0.,t);
}
// Analytically integrate the narrow moving shafts at their closest approach
// to this ray. Sparse march samples alone look like dotted lines on phones.
vec3 beams(vec3 dir,float depth){
  float light=0.;
  for(int i=0;i<3;i++){
    float row=float(i);
    float swing=sin(clubTime*.59+row*2.35);
    float tilt=cos(clubTime*.44+row*.88);
    for(int k=-2;k<=2;k++){
      float lamp=float(k);
      vec2 bend=vec2(.34*swing-lamp*(.23+.085*tilt),.31*tilt-.18);
      vec2 q=eye.xz-vec2(lamp*12.,49.+row*24.)-bend*(13.3-eye.y);
      vec2 axis=dir.xz+bend*dir.y;
      float den=max(.001,dot(axis,axis));
      float t=-dot(q,axis)/den;
      vec2 delta=q+axis*t;
      float h=13.3-eye.y-dir.y*t;
      float w=.63+max(h,0.)*.055;
      float r=dot(delta,delta)/(w*w);
      float profile=max(0.,1.-r);
      float clip=smoothstep(-w,w,min(depth-t,t))*smoothstep(-.4,.4,min(h,40.-h));
      float air=.87+.13*sin(1.33*h+clubTime*.74+lamp);
      light+=profile*profile*clip*air*min(2.,inversesqrt(den))/(1.+max(h,0.)*.085);
    }
  }
  return light*(.33+.21*kick)*cue;
}
void main(){
  float z=texture2D(depthMap,vUv).r;
  vec4 point=unproject*vec4(vUv*2.-1.,z*2.-1.,1.);
  vec3 ray=point.xyz/point.w-eye;
  vec3 dir=normalize(ray);
  float ds=min(length(ray),108.)/float(STEPS);
  float jitter=hash(gl_FragCoord.xy);
  vec3 fog=vec3(0.);
  for(int j=0;j<STEPS;j++){
    float t=(float(j)+jitter)*ds;
    vec3 p=eye+dir*t;
    vec3 source=vec3(0.);
    if(p.z< -4.){
      float smoke=.8+.14*sin(p.x*1.6+p.z*.8+time*.38)+.12*sin(p.y*2.1-p.x+time*.47);
      source=spill*.00045;
      for(int k=0;k<5;k++){
        vec3 q=p-vec3((float(k)-2.)*15.,-9.,-20.);
        source+=beamColor[k]*cone(q,direction[k],.20)*.046;
      }
      source*=smoke;
    }
    if(door>0. && p.z>11.){
      vec3 q=p-vec3(0.,7.55,14.4);
      source+=vec3(.83,.90,1.)*.016*cone(q,normalize(vec3(0.,-1.,-.51)),.52);
      source+=spill*.009*exp(-abs(p.z-12.)*1.8-abs(abs(p.x)-4.33)*2.);
    }
    if(showClub>.5 && p.z>19.){
      float t0=clubTime;
      float air=.87+.17*sin(p.x*.62+p.z*.41+t0*.5)+.12*sin(p.y*.51+p.x*.18-t0*.7);
      float side=abs(p.x);
      float window=abs(mod(p.z-7.+12.,24.)-12.);
      source+=vec3(.17,.33,.68)*.004*exp(-window*.29-abs(side-43.+(12.-p.y)*.45)*.15);
      source+=cue*.00013;
      float wheel=length(vec2(p.x,p.y+1.));
      source+=vec3(1.,.017,.008)*.026*exp(-abs(wheel-14.8)*.48-abs(p.z-111.)*.35);
      source*=air;
    }
    fog+=source*ds;
  }
  if(showClub>.5 && max(eye.z,eye.z+ray.z)>25.) {
    // At the decks, the final row of moving heads can cross the lens.
    // Keep the labels and fine controls visible through the shaft.
    float proximity=smoothstep(82.,94.,eye.z)*smoothstep(.2,.6,-dir.y);
    fog+=beams(dir,length(ray))*(1.-.91*proximity);
  }
  gl_FragColor=vec4(fog,1.);
}
