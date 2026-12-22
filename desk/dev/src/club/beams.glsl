// Source xyz is the lens, w is the beam spread. Shared by the steel,
// the floor, suspended particles and the people moving through the light.
uniform vec4 source[4],optics[4];
uniform vec3 aim[4],radiance[4];
uniform vec3 stage;
uniform sampler2D blockers;

// Diffuse bounce from the upstage drape, fading down the room.
vec3 backlight(vec3 world){
    vec3 q=world-vec3(0.,-9.,109.);
    return .16*stage/(1.+dot(q*q,vec3(.003,.007,.006)));
}

float visibility(int i,vec3 ray,float h){
    if(h<15.) return 1.;
    vec3 u=normalize(vec3(-aim[i].y,aim[i].x,0.));
    vec3 v=cross(aim[i],u);
    vec2 sampleAt=.5+vec2(dot(ray,u),dot(ray,v))/(.32*h);
    if(any(greaterThan(abs(sampleAt-.5),vec2(.495)))) return 1.;
    float z=textureLod(blockers,sampleAt,0.)[i]*85.;
    return 1.-.91*smoothstep(.75,2.1,h-z);
}

// Lens coordinates shared by the projected gobo and its image in smoke.
// The y component is compressed optically by the rotating shutter.
mat2x3 lensPlane(int i){
    vec3 u=normalize(vec3(-aim[i].y,aim[i].x,0.));
    vec3 v=cross(aim[i],u);
    vec4 iris=optics[i];
    return mat2x3(iris.x*u+iris.y*v,(iris.x*v-iris.y*u)/iris.z);
}

vec3 lightAt(vec3 p, vec3 n){
    vec3 sum = vec3(0.);
    for(int i=0;i<4;i++){
        vec3 q = p-source[i].xyz;
        float h = max(0.,dot(q,aim[i]));
        float w = .56+h*source[i].w;
        if(h<=0. || dot(q,q)-h*h>6.25*w*w) continue;
        vec2 uv = (q*lensPlane(i))/w;
        float prism=optics[i].w;
        float wide=1.+3.8*prism;
        float px=min(abs(uv.x),abs(abs(uv.x)-.72)+(1.-prism));
        float d=dot(vec2(px*wide,uv.y),vec2(px*wide,uv.y));
        float beam = (1.-smoothstep(.28,1.,d))+.14/(1.+d);
        float slope = .2+.8*max(0.,-dot(n,aim[i]));
        float exposed = d < 2. ? visibility(i,q,h) : 1.;
        sum += radiance[i]*beam*exposed*slope/(1.+h*.032);
    }
    return sum;
}
