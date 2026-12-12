varying vec2 vUv;
uniform sampler2D depthMap;
uniform mat4 unproject;
uniform vec3 eye,spill;
uniform vec3 direction[5],beamColor[5];
uniform float time,door;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float cone(vec3 q,vec3 axis,float width){
  float t=dot(q,axis);
  float r2=max(.0,dot(q,q)-t*t);
  float w=.20+width*max(0.,t);
  float f=max(0.,1.-r2/(w*w));
  return f*f*step(0.,t);
}
void main(){
  float z=texture2D(depthMap,vUv).r;
  vec4 point=unproject*vec4(vUv*2.-1.,z*2.-1.,1.);
  vec3 ray=point.xyz/point.w-eye;
  vec3 dir=normalize(ray);
  float ds=min(length(ray),60.)/20.;
  float jitter=hash(gl_FragCoord.xy);
  vec3 fog=vec3(0.);
  for(int j=0;j<20;j++){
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
    fog+=source*ds;
  }
  gl_FragColor=vec4(fog,1.);
}
