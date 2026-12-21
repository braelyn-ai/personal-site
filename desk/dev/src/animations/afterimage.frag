varying vec2 vUv;
uniform sampler2D room, memory;
uniform float time, amount, portal, pulse, still;
uniform vec2 pixel;
void main(){
    vec2 p=vUv-.5;
    float t=time;
    float radius=dot(p,p);
    float wave=sin(p.y*10.+t*.73+sin(p.x*7.+t*.87));
    // The glass keeps the room's red and blue channels slightly behind
    // the green as the scan leaves the screen. No full-field flashes.
    float drift=(1.-still)*amount*(1.-portal);
    vec2 uv=.5+p*(1.-drift*.28*radius)+vec2(.011*wave,.012*sin(p.x*6.+t)) * drift;
    vec2 fringe=drift*(.026*p+vec2(.004*wave,0.));
    vec3 plate=vec3(0.);
    if(portal<1.){
        plate=vec3(texture2D(room,uv+fringe).r,texture2D(room,uv).g,texture2D(room,uv-fringe).b);
        vec3 smoke=vec3(0.);
        for(int i=1;i<=5;i++){
            smoke+=texture2D(room,uv-drift*p*.029*float(i)).rgb;
        }
        plate=mix(plate,smoke*.2,.36*drift);
        plate*=1.-.6*amount;
    }
    vec2 offset=(1.-still)*vec2(.00067+.00064*sin(t*.71),.00029)*portal;
    vec3 echo=vec3(texture2D(memory,vUv+offset).r,texture2D(memory,vUv).g,texture2D(memory,vUv-offset).b);
    // Pool phosphor light locally before the shared bloom and CRT passes.
    vec3 blur=vec3(0.);
    for(int i=0;i<6;i++) {
        float a=float(i)*2.399963;
        blur+=texture2D(memory,vUv+pixel*vec2(cos(a),sin(a))*(1.+float(i)*.67)).rgb;
    }
    echo=echo+blur*.12;
    echo*=.9+.09*pulse;
    echo+=.004*vec3(.23,.36,.78)*portal;
    vec3 c=plate*(1.-portal)+echo*amount;
    gl_FragColor=vec4(c,1.);
}
