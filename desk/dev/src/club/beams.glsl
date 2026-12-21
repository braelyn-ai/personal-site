// Source xyz is the lens, w is the beam spread. Shared by the steel,
// the floor, suspended particles and the people moving through the light.
uniform vec4 source[4];
uniform vec3 aim[4],radiance[4];
uniform sampler2D blockers;

float visibility(int i,vec3 ray,float h){
    if(h<15.) return 1.;
    vec3 u=normalize(vec3(-aim[i].y,aim[i].x,0.));
    vec3 v=cross(aim[i],u);
    vec2 sampleAt=.5+vec2(dot(ray,u),dot(ray,v))/(.32*h);
    if(any(greaterThan(abs(sampleAt-.5),vec2(.495)))) return 1.;
    float z=textureLod(blockers,sampleAt,0.)[i]*85.;
    return 1.-.91*smoothstep(.75,2.1,h-z);
}

vec3 lightAt(vec3 p, vec3 n){
    vec3 sum = vec3(0.);
    for(int i=0;i<4;i++){
        vec3 q = p-source[i].xyz;
        float h = max(0.,dot(q,aim[i]));
        float w = .78+h*source[i].w;
        float d = max(dot(q,q)-h*h,0.)/(w*w);
        float beam = (1.-smoothstep(.47,1.1,d))+.22/(1.+d);
        float slope = .2+.8*max(0.,-dot(n,aim[i]));
        float exposed = d < 2. ? visibility(i,q,h) : 1.;
        sum += radiance[i]*beam*exposed*slope*step(0.,h-.02)/(1.+h*.032);
    }
    return sum;
}
