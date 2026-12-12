precision highp sampler3D;
uniform sampler3D indirect;
uniform sampler2D ink,grain,shadow;
uniform mat4 lampMatrix;
uniform float time,pulse,mode,show,flash;
varying vec3 P,N,base,params;
varying vec2 st;
const vec3 lamp=vec3(1.28,1.14,.22);
vec3 light(vec3 p,vec3 power,vec3 n,vec3 v,vec3 c,float rough,float metal){
 vec3 l=normalize(p-P),h=normalize(v+l);
 float nl=max(dot(n,l),0.),nv=max(dot(n,v),.001),nh=max(dot(n,h),0.);
 float a=rough*rough,k=(rough+1.)*(rough+1.)*.125;
 float den=nh*nh*(a*a-1.)+1.;
 float D=a*a/(3.14159*den*den);
 float G=nl*nv/(mix(nl,1.,k)*mix(nv,1.,k));
 vec3 f0=mix(vec3(.04),c,metal);
 vec3 F=f0+(1.-f0)*pow(1.-clamp(dot(h,v),0.,1.),5.);
 vec3 brdf=(1.-F)*(1.-metal)*c*.31831+D*G*F/(4.*nl*nv+.001);
 return brdf*power*nl/(.075+dot(p-P,p-P));
}
float visibility(){
 vec4 clip=lampMatrix*vec4(P,1.);
 vec3 uvz=clip.xyz/clip.w*.5+.5;
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
  s+=step(uvz.z-.00065,texture2D(shadow,uvz.xy+vec2(float(i),float(j))/1024.).r);
 return s/9.;
}
float contact(vec2 p,vec2 halfSize){return .28+.72*smoothstep(-.02,.105,length(max(abs(P.xz-p)-halfSize,0.)));}
void main(){
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-P);
 vec2 coord=abs(n.y)>.65?P.xz:(abs(n.x)>.65?P.zy:P.xy);
 float gr=texture2D(grain,coord*.73).r;
 float coarse=texture2D(grain,coord*.12).g;
 float rough=params.x,m=params.y,e=params.z;
 vec3 c=base;
 if(mode>0.){
   vec2 q=st-.5;
   if(mode==2.)q*=1.+.085*dot(q,q);
   vec4 tex=texture2D(ink,q+.5);
   if(tex.a<.45||max(abs(q.x),abs(q.y))>.5)discard;
   c*=tex.rgb;
   if(mode==2.)c*=(.92+.08*sin(st.y*710.))*(1.-dot(q,q));
 }
 if(e>0.){
   gl_FragColor=vec4((e>5.&&show==1.?vec3(.02,.4,1.):c)*e*(e>5.?pulse:1.),1.);return;
 }
 float wear=rough>.85?.86:.22;
 if(mode==0.){
  c*=max(.15,1.+wear*(gr+coarse-1.));
  n=normalize(n+wear*(texture2D(grain,coord*2.).rgb-.5)*.24);
  rough=clamp(rough+.12*(gr-.5),.17,.98);
 }
 vec3 uvw=(P+n*.125+vec3(4.,1.6,4.))/vec3(8.,4.4,6.4);
 vec3 gi=texture(indirect,clamp(uvw,.001,.999)).rgb;
 gi*=gi*float(all(equal(uvw,clamp(uvw,0.,1.))));
 float cone=smoothstep(.72,.93,dot(normalize(P-lamp),normalize(vec3(-.14,-1.,.08))));
 vec3 lit=c*(gi*1.85+vec3(.014,.022,.042)*(.75+.25*n.y));
 if(cone>0.&&P.y>-.38)lit+=light(lamp,vec3(6.,3.35,1.55)*cone*visibility(),n,v,c,rough,m);
 lit+=light(vec3(-1.,.64,.32),vec3(.12,1.,.58),n,v,c,rough,m);
 lit+=light(vec3(-2.2,2.,1.),vec3(.95,1.95,4.),n,v,c,rough,m);
 lit+=light(vec3(0.,1.6,-2.),(show==1.?vec3(.12,1.3,8.):vec3(9.,.13,.08))*pulse,n,v,c,rough,m);
 lit+=light(vec3(0.,1.,-9.),(show==1.?vec3(.4,5.,40.):vec3(46.,.48,.21))*pulse,n,v,c,rough,m);
 lit+=light(vec3(3.,4.,-5.),(1.+flash*12.)*vec3(6.,12.,25.),n,v,c,rough,m);
 float rim=pow(1.-max(0.,dot(n,v)),4.);
 lit+=rim*vec3(.04,.065,.09)*(.5+m);
 if(abs(P.y)<.001){
  lit*=contact(vec2(-.99,-.24),vec2(.68,.425))*contact(vec2(.21,-.39),vec2(.46,.31))*contact(vec2(1.11,-.56),vec2(.2,.177))*contact(vec2(-1.,.576),vec2(.79,.24))*contact(vec2(.53,.493),vec2(.135,.212))*contact(vec2(1.275,.296),vec2(.31,.41));
  lit*=.32+.68*smoothstep(.12,.25,length(P.xz-vec2(2.,.44)));
 }
 if(P.y<-.2)lit*=.28;
 gl_FragColor=vec4(lit,1.);
}
