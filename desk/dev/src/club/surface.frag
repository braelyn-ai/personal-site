// Vertex colour carries the paint and Blender contact bake. All moving
// fixtures share a few analytical light fields rather than WebGL lights.
uniform sampler2D grain;
uniform float time, kick;
uniform vec3 cue;
uniform int finish;
varying vec3 world, face, paint;
const vec3 sodium = vec3(1.,.32,.08);
const vec3 cold = vec3(.32,.54,1.);
const vec3 red = vec3(1.,.022,.008);

float falloff(vec2 d, float radius) { return 1./(1.+dot(d,d)/(radius*radius)); }
float band(float x, float center, float width) { return exp(-abs(x-center)/width); }
float hash(vec2 p) { return texture2D(grain,p/256.).r; }

void main(){
    vec3 n = normalize(face);
    vec3 v = normalize(cameraPosition-world);
    vec3 p = vec3(abs(world.x),world.y,world.z);
    float distanceToEye = length(world-cameraPosition);
    float fog = 1.-exp(-.000092*distanceToEye*distanceToEye);
    float mainHall = smoothstep(13.,52.,p.z);
    float r = p.x;
    float bay = abs(mod(p.z-36.,24.)-12.);
    vec2 uv = abs(n.y)>.65 ? world.xz : (abs(n.x)>.65 ? world.zy : world.xy);
    float grit = hash(uv*21.);
    float stain = hash(uv*.54)*.35 + hash(uv*1.6)*.25 + hash(uv*6.)*.14 + grit*.26;
    float edge = pow(1.-clamp(dot(n,v),0.,1.),3.);
    vec3 c = paint;
    vec3 haze = mix(vec3(.005,.006,.014), vec3(.009,.009,.019)+cue*.015,mainHall);
    if(finish <= 2){
        vec3 base = paint * (.53+stain*.84);
        vec3 sky = cold * (.043 + .18*max(0.,n.y) + .09*max(0.,n.z));
        // Cool spill from the tall sealed windows and pools under the balconies.
        float side = smoothstep(12.,50.,r);
        sky += cold*side*.46*falloff(vec2(bay-11.,p.y-9.),12.);
        vec3 lamps = sodium*1.32*falloff(vec2(r-37.,p.z-8.),7.);
        lamps += red*2.7*falloff(vec2(r-31.,bay),5.)*band(p.y,-16.,13.)*mainHall;
        lamps += sodium*1.95*falloff(vec2(r-41.,abs(mod(p.z-44.,24.)-12.)),4.)*band(p.y,-11.,13.)*mainHall;
        lamps += sodium*1.6*band(p.z,24.,5.)*band(p.y,-12.,6.);
        lamps += red*1.75*band(p.z,-25.,5.)*band(r,31.,9.);
        float wheel = length(vec2(world.x,p.y+1.));
        lamps += red*2.3*band(p.z,112.,5.)*band(wheel,14.8,5.);
        float stage = smoothstep(57.,101.,p.z);
        vec3 wash = cue*(.10+.42*stage)*(.28+.7*max(0.,n.y)+.4*max(0.,-n.z));
        wash += (vec3(.23,.092,.032)+cue*.12)*stage*band(p.y,-14.,4.);
        vec3 key = normalize(vec3(-.35,.8,-.4));
        float diffuse = .48 + .52 * dot(n,key);
        float spec = pow(max(dot(n,normalize(v+key)),0.),18.);
        c = base*(sky+lamps*diffuse+wash*mainHall);
        if(finish == 0){
            c += (.003+.12*spec+.025*edge)*(.3+stain)*(.49*cold+cue*mainHall);
            // Turntable grooves and the rotating cue sticker on each label.
            if (p.z>97. && p.z<103. && abs(p.y+15.)<.08 && n.y>.93) {
                vec2 platter = vec2(p.x-6.6,p.z-100.);
                float radius = length(platter);
                if (radius > .88 && radius < 2.43) {
                    float groove = .5+.5*cos(radius*175.);
                    float sheen = pow(abs(dot(normalize(platter),normalize(vec2(.6,1.)))),12.);
                    c += cold*(.035+.16*sheen)*(.75+.25*groove);
                }
                if(radius<.88 && radius>.16) {
                    float angle = time*3.49;
                    float label = dot(platter,vec2(cos(angle),sin(angle)));
                    c += label > .56 ? vec3(1.,.79,.61) : (world.x<0. ? red : cold)*.43;
                }
            }
            c += base*sodium*1.2*band(p.y,-15.,3.)*stage*max(0.,n.y);
        } else if (finish == 1) {
            // Concrete forms, run-off, bolt recesses and expansion joints.
            vec2 tile = fract((uv+vec2(.17,0.))/vec2(8.,4.));
            vec2 seam = min(tile,1.-tile);
            float joint = smoothstep(.001,.012,min(seam.x,seam.y));
            float tie = smoothstep(.008,.023,length((seam-.12)*vec2(1.,.5)));
            float runoff = hash(uv*vec2(3.2,.18));
            c *= (.6+.4*joint)*(.4+.6*tie)*(.68+.5*runoff+grit*.13);
            c *= mix(vec3(.42,.36,.33),vec3(1.),smoothstep(.2,.48,stain));
        } else {
            // Trowel streaks, expansion joints and broken planar reflections.
            vec2 tile = abs(fract(uv/8.)-.5);
            float seam = 1.-smoothstep(.493,.5,max(tile.x,tile.y));
            float streak = hash(uv*vec2(2.4,35.));
            float wet = smoothstep(.29,.64,stain*.45+.32*hash(uv*.38)+.23*streak);
            vec2 ripple = vec2(streak-.5,grit-.5)*mix(.09,.023,wet);
            vec3 reflected = reflect(-v, normalize(vec3(ripple.x,1.,ripple.y)));
            vec2 mirror = world.xy + reflected.xy * (112.-p.z)/max(.04,reflected.z);
            float halo = length(mirror+vec2(0.,1.));
            float glow = band(halo,14.8,2.4-wet*1.6)*smoothstep(.12,.6,reflected.z);
            vec3 reflection = red * glow * .89;
            reflection += (cue+.13*cold)*band(abs(mirror.x),22.,3.)*band(mirror.y,4.,19.)*.7;

            // Intersect the reflected ray with the pillar strips, fluorescents
            // and moving heads. The reflections follow the eye on both stairs.
            vec2 slope = reflected.xz / max(.05,reflected.y);
            vec2 bars = uv+slope*10.5;
            vec2 ceiling = uv+slope*40.3;
            vec2 neon = uv+slope*15.5;
            float strip = band(abs(bars.x),31.1,.88)*band(abs(mod(bars.y+12.,24.)-12.),0.,3.4);
            reflection += red*(1.46*strip+.16*band(r,31.,2.))*mainHall;
            reflection += sodium*band(abs(neon.x),41.,3.6)*band(abs(mod(neon.y+4.,24.)-12.),0.,.9);
            vec2 lamp = abs(mod(ceiling-vec2(-6.,37.),vec2(12.,24.))-vec2(6.,12.));
            reflection += cue*.76*falloff(lamp,1.14)*(1.-smoothstep(24.,30.,abs(ceiling.x)))
                *smoothstep(35.,49.,ceiling.y)*(1.-smoothstep(99.,107.,ceiling.y));

            // The same swing and pan as the visible shafts in volume.frag.
            float spots = 0.;
            for(int i=0;i<3;i++){
                float row = float(i);
                float pan = cos(time*.44+row*.88);
                float gap = max(.001,12.-40.3*(.23+.085*pan));
                float sx = world.x-13.702*sin(time*.59+row*2.35);
                float delta = sx-clamp(floor(sx/gap+.5),-2.,2.)*gap;
                vec2 pool = vec2(delta,p.z-49.-row*24.-40.3*(.31*pan-.18));
                spots += 1.-smoothstep(.0,12.,dot(pool,pool));
            }
            c *= .115;
            c += (reflection+.016*cold)*(.1+.98*wet)*(.18+edge*1.64);
            c += cue*.15*spots*(.33+.67*wet);
            c += cue*.026*falloff(vec2(r-13.-8.*sin(time),p.z-68.),9.);
            // Scuffed lane tape around the columns and along the stage lip.
            float line = 1.-smoothstep(.07,.17,abs(r-28.75));
            line *= step(1.,mod(p.z,5.));
            line += (1.-smoothstep(.3,.4,abs(p.z-94.7)))*step(.45,fract((world.x+p.z)*.61))*step(r,28.75);
            c += line*vec3(.31,.17,.035)*smoothstep(.34,.62,stain)*mainHall;
            c *= .54+.46*seam;
            c *= .23+.77*smoothstep(1.7,6.,length(vec2(r-33.,bay)));
            c *= 1.-.74*band(p.z,96.,1.8);
            c *= 1.-.46*band(p.z,23.,2.2);
        }
        c = mix(c,haze,fog);
    } else if(finish == 3) {
        float pane = hash(floor(uv/vec2(2.,2.5))*13.);
        float gradient = smoothstep(-3.,25.,p.y);
        c *= (.095+.73*gradient)*(.15+pane*.88)*(.54+stain)*vec3(.58,.68,1.);
        c = mix(c,haze,.56*fog);
    } else {
        if(finish == 4) c *= p.z>95. ? .62 : 3.2;
        if(finish == 5) c *= (p.z>110. ? 5. : 2.) + .62*kick;
        if(finish == 6) c = cue*(4.+4.8*kick) + red*.18;
        if(finish == 7) {
            if(p.x<2.9 && p.x>2.6 && p.y> -15.5){
                float meter = .48 + .42*kick + .08*sin(7.*time+world.x);
                c *= .035 + 1.65*step((p.z-98.)/4.5,meter);
            } else c *= .13+.95*step(.18,sin(world.x*3.+world.y+time*12.)+kick*.61);
        }
        c *= 1.-.56*fog;
    }
    gl_FragColor = vec4(c,1.);
}
