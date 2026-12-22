// Diffusion and directional light trails in the club and the CRT.
// Only the blurred exposure enters history. The haze stays out of the loop.
varying vec2 vUv;
uniform sampler2D room, previous;
uniform vec2 pixel, shutter;
uniform float trail, count, lid, pulse, live, time;
void main(){
    vec2 p=vUv-.5;
    float rim=smoothstep(.04,.31,dot(p,p));
    if(live<.5){
        // The expanding rings carry old light outwards. Preserve sharp
        // new points, including the fingers of the figure in the centre.
        float rings=smoothstep(3.63,5.3,time)*(1.-smoothstep(17.,19.,time));
        float fade=1.-trail;
        vec2 turn=vec2(-p.y,p.x)*.038*sin(time*.95);
        vec2 flow=rings*fade*(p*(.035+.05*rim)+turn);
        vec3 fresh=texture2D(room,vUv).rgb;
        vec3 last=texture2D(previous,vUv-flow).rgb;
        vec3 wake=max(last,vec3(0.))*trail;
        gl_FragColor=vec4(mix(max(fresh,wake),mix(fresh,last,trail),.46),1.);
        return;
    }
    float path=.5+.5*sin(count*1.14);
    float radius=(4.8+3.*path+8.*rim+15.*lid)*min(1.42,.00165/pixel.y);
    vec3 clear=texture2D(room,vUv).rgb;
    vec2 slip=vec2(sin(count*.58),.43*cos(count*2.7))*vec2(.012,.017);
    vec2 drag=shutter+slip+p*(.034*rim+.038*lid);
    vec3 fog=vec3(0.);
    for(int i=0;i<12;i++){
        float age=(float(i)+.5)/12.;
        float a=float(i)*2.399963;
        vec2 delta=vec2(cos(a),sin(a))*sqrt(age);
        fog+=texture2D(room,vUv+pixel*delta*radius-drag*age).rgb;
    }
    fog/=12.;
    vec3 diffuse=mix(clear,fog,.46+.32*rim+.18*lid)+fog*(.42+.13*pulse);
    vec3 last=texture2D(previous,vUv+slip+.24*shutter).rgb;
    float bright=max(last.r,max(last.g,last.b));
    float keep=mix(.47,1.,smoothstep(.056,.63,bright))*trail;
    vec3 c=mix(diffuse,min(last,diffuse+vec3(.92)),keep);
    gl_FragColor=vec4(c,1.);
}
