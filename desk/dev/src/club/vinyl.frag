uniform sampler2D label;
uniform vec4 labelUV;
uniform vec3 palms[2];
uniform vec3 cartridge;
varying vec3 local, world, radial, up;
void main() {
    vec3 n=gl_FrontFacing ? up : -up;
    vec3 eye=normalize(cameraPosition-world);
    vec3 light=normalize(vec3(10.14*sign(world.x),-13.46,101.15)-world);
    float r=length(radial);
    float mm=r/.0155;
    // The lamp stays fixed as the label rotates. Fade unresolved grooves
    // and keep the warm reflection at right angles to the cool one.
    vec3 h=light+eye;
    vec3 axis=normalize(h-dot(h,n)*n);
    vec3 ray=radial/r;
    float shine=pow(abs(dot(ray,axis)),16.);
    float amber=pow(abs(dot(ray,cross(n,axis))),23.);
    float lines=cos(mm*3.86)*(1.-smoothstep(.2,1.4,fwidth(mm)));
    float bands=.92+.085*cos(mm*.45)+.06*lines;
    vec3 c=(vec3(.01,.012,.017)+shine*vec3(.127,.175,.235)+amber*vec3(.09,.041,.018))*bands;
    c*=1.-.41*exp(-pow(abs(mm-66.)*.8,2.))-.28*exp(-pow(abs(mm-145.),2.));
    c+=vec3(.092,.112,.14)*smoothstep(148.,150.,mm);
    if (r<.765) {
        float key=.64+.24*abs(dot(n,light));
        c=texture2D(label,labelUV.xy+local.xz*labelUV.zw).rgb*key;
        c*=1.-.11*exp(-abs(r-.55)*174.);
    }
    vec3 shadow=world-cartridge;
    shadow.xz-=vec2(.81,-.59)*clamp(dot(shadow.xz,vec2(.81,-.59)),-.12,.46);
    c*=1.-.75*exp(-dot(shadow,shadow)*8.);
    for (int i=0;i<2;i++) {
        vec3 d=world-palms[i];
        c*=1.-.65*exp(-dot(d,d)*2.);
    }
    gl_FragColor=vec4(c,1.);
}
