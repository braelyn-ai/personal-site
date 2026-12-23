// Supplement the original glTF materials in linear space. The cool overhead
// strip and the club reflection share a GGX lobe with Schlick Fresnel.
uniform highp sampler3D bounceField;
uniform vec3 spill;
uniform float roomOn;
vec3 stripReflection(vec3 n,vec3 v,vec3 l,vec3 f0,float roughness){
  vec3 h=normalize(v+l);
  float nl=max(dot(n,l),0.), nv=max(dot(n,v),.001), nh=max(dot(n,h),0.);
  float a=roughness*roughness;
  float d=nh*nh*(a*a-1.)+1.;
  float distribution=a*a/(PI*d*d);
  float k=pow(roughness+1.,2.)*.125;
  float visibility=.25/(mix(nl,1.,k)*mix(nv,1.,k));
  vec3 fresnel=f0+(1.-f0)*pow(1.-clamp(dot(h,v),0.,1.),5.);
  return nl*distribution*visibility*fresnel;
}
vec3 reflectedRoom(vec3 p,vec3 n,vec3 v,vec3 c,float rough,float metal){
  vec3 light=vec3(0.);
  vec3 uvw=(p+n*.174+vec3(7.84,1.12,4.48))/vec3(15.68,6.72,8.96);
  if(all(equal(uvw,clamp(uvw,0.,1.)))){
    vec3 bounced=texture(bounceField,uvw).rgb;
    light+=c*bounced*bounced*2.6*(1.-metal*.75);
  }
  vec3 f0=mix(vec3(.045),c,metal);
  float r=clamp(rough*.65+.16,.32,.72);
  if(p.z<6. && p.z> -6.){
    vec3 up=normalize(vec3(-.25,.78,-.89));
    light+=stripReflection(n,v,up,f0,r)*vec3(.17,.27,.68);
    light+=stripReflection(n,v,normalize(vec3(.1,.34,-1.)),f0,r)*spill*.76;
    light+=c*max(dot(n,up),0.)*vec3(.018,.029,.08);
    // A broad return from the beige computer housing brings out the
    // painted sides of the miniatures even when they face away from the tube.
    vec3 fromCase=vec3(-4.2,1.58,.12)-p;
    float bounce=1./(1.+.69*dot(fromCase,fromCase));
    light+=c*vec3(.132,.124,.103)*bounce*(.72+.28*n.y);
    // Warm pool under the existing task light.
    vec3 toKey=vec3(3.,4.,1.45)-p;
    light+=c*max(dot(n,normalize(toKey)),0.)*vec3(.096,.065,.028)*exp(-.30*dot(toKey.xz,toKey.xz));
  }
  if(p.x>2.&&p.y>1.&&abs(p.z)<4.){
    // Cool grazing light separates the arm from a dark or red wall.
    float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
    light+=vec3(.05,.074,.15)*rim*smoothstep(1.,2.,p.y);
  }
  if(p.z>10.){
    float jamb=exp(-4.*abs(abs(p.x)-4.33));
    light+=spill*jamb*(.048+c*.28);
    light+=stripReflection(n,v,normalize(vec3(.34,.83,.44)),f0,r)*vec3(.48,.53,.63);
  }
  return light;
}
