// Vertex colour carries the paint and Blender contact bake. All moving
// fixtures share a few analytical light fields rather than WebGL lights.
uniform sampler2D grain;
uniform sampler2D signature;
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
    float mainHall = smoothstep(13.,52.,p.z);
    float r = p.x;
    float bay = abs(mod(p.z-36.,24.)-12.);
    vec2 uv = abs(n.y)>.65 ? world.xz : (abs(n.x)>.65 ? world.zy : world.xy);
    float grit = hash(uv*21.);
    float stain = hash(uv*.54)*.35 + hash(uv*1.6)*.25 + hash(uv*6.)*.14 + grit*.26;
    float edge = pow(1.-clamp(dot(n,v),0.,1.),3.);
    vec3 c = paint;
    if(world.x< -49. && p.z>73. && p.z<85. && p.y< -9.93 && finish==0) {
        float light=falloff(vec2(min(abs(p.x-56.4),abs(p.x-66.5)),p.y+11.),6.);
        float stripe=band(p.y,-25.8,1.3)+band(p.z,74.,1.4)+band(p.z,84.,1.4);
        float warm=smoothstep(56.,74.,p.x);
        vec3 hue=mix(vec3(.44,.49,.62),vec3(1.,.73,.42),warm);
        c*=hue*(.23+1.86*light)*(.62+.7*stain);
        c+=sodium*(.014+.025*stain)*stripe+vec3(.014,.02,.034)*edge;
        gl_FragColor=vec4(c,1.);
        return;
    }
    vec3 shafts = p.z>25. && p.y<13. ? lightAt(world,n) : vec3(0.);
    if(finish <= 2){
        vec3 base = paint * (.44+stain*.87);
        vec3 sky = cold * (.036 + .161*max(0.,n.y) + .078*max(0.,n.z));
        // Cool spill from the tall wired windows and pools under the balconies.
        float side = smoothstep(12.,50.,r);
        sky += cold*side*.46*falloff(vec2(bay-11.,p.y-9.),12.);
        vec3 lamps = sodium*1.32*falloff(vec2(r-37.,p.z-8.),7.);
        lamps += red*1.35*falloff(vec2(r-31.,bay),5.)*band(p.y,-16.,13.)*mainHall;
        lamps += sodium*.96*falloff(vec2(r-41.,abs(mod(p.z-44.,24.)-12.)),4.)*band(p.y,-11.,13.)*mainHall;
        lamps += sodium*1.3*band(p.z,24.,5.)*band(p.y,-12.,6.);
        lamps += red*1.75*band(p.z,-25.,5.)*band(r,31.,9.);
        float stage = smoothstep(57.,101.,p.z);
        vec3 wash = cue*(.08+.31*stage)*(.28+.7*max(0.,n.y)+.4*max(0.,-n.z));
        wash += (vec3(.17,.067,.028)+cue*.07)*stage*band(p.y,-14.,4.);
        // At the rear, the high balcony cuts out most of the skylight.
        sky *= 1.-.53*mainHall;
        lamps += red*.8*band(p.z,35.,3.)*band(p.y,-22.,2.);
        vec3 key = normalize(vec3(-.35,.8,-.4));
        float diffuse = .48 + .52 * dot(n,key);
        float spec = pow(max(dot(n,normalize(v+key)),0.),18.);
        c = base*(sky+lamps*diffuse+wash*mainHall+3.1*shafts);
        float threshold=falloff(vec2((world.x+49.)*.64,world.z-79.),4.6);
        c+=base*sodium*1.91*threshold*(1.-smoothstep(-23.,-7.,p.y));
        if(finish == 0){
            // Pitted steel with chipped enamel and oxidised fasteners.
            float chip = smoothstep(.62,.749,stain*.64+grit*.36);
            float scale = hash(uv*vec2(4.,.29));
            float rust = smoothstep(.64,.863,scale*.54+.46*stain);
            c *= mix(vec3(1.),vec3(.69,.255,.112),rust);
            c += chip*(.041*sky+.076*shafts+.012*edge);
            c += (.002+.069*spec+.022*edge)*(.3+stain)*(.49*cold+cue*mainHall);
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
            float streak=hash(uv*vec2(9.,.39));
            float drip=smoothstep(.57,.76,.53*runoff+.29*streak+.18*grit);
            float soot=1.-smoothstep(-26.,-19.,world.y-stain*2.);
            c *= (.49+.51*joint)*(.4+.6*tie)*(.62+.52*runoff+grit*.14);
            c *= mix(vec3(.39,.31,.265),vec3(1.),smoothstep(.23,.52,stain));
            c *= (1.-.48*drip)*(1.-.64*soot);
            // Front of the concrete pier at the foot of the east flight.
            if(abs(world.z-46.1)<.05 && n.z<-.9) {
                vec2 at = vec2(33.-world.x,world.y+14.3)/vec2(2.78,2.96);
                float ink = texture2D(signature,.5+at).a;
                c *= 1.-ink*(.77+.22*grit);
            }
        } else {
            // Trowel streaks, expansion joints and broken planar reflections.
            vec2 tile = abs(fract(uv/8.)-.5);
            float seam = 1.-smoothstep(.493,.5,max(tile.x,tile.y));
            float streak = hash(uv*vec2(2.4,35.));
            float wet = smoothstep(.29,.64,stain*.45+.32*hash(uv*.38)+.23*streak);
            vec2 ripple = vec2(streak-.5,grit-.5)*mix(.09,.023,wet);
            vec3 reflected = reflect(-v, normalize(vec3(ripple.x,1.,ripple.y)));
            vec3 reflection = vec3(0.);
            vec2 slope = reflected.xz / max(.05,reflected.y);
            vec2 bars = uv+slope*10.5;
            vec2 neon = uv+slope*15.5;
            float strip = band(abs(bars.x),31.1,.88)*band(abs(mod(bars.y+12.,24.)-12.),0.,3.4);
            reflection += red*(1.07*strip+.1*band(r,31.,2.))*mainHall;
            reflection += sodium*.39*band(abs(neon.x),41.,3.6)*band(abs(mod(neon.y+4.,24.)-12.),0.,.9);
            for(int i=0;i<4;i++){
                vec3 toLens=source[i].xyz-world;
                float alignment=max(dot(reflected,normalize(toLens)),0.);
                float shine=pow(alignment,75.+320.*wet);
                reflection+=radiance[i]*shine*(.19+.57*wet);
            }
            c *= .098;
            c += (reflection+.008*cold)*(.13+.83*wet)*(.18+edge*1.14);
            c += shafts*(.36+.44*wet);
            // Scuffed lane tape around the columns and along the stage lip.
            float line = 1.-smoothstep(.07,.17,abs(r-28.75));
            line *= step(1.,mod(p.z,5.));
            line += (1.-smoothstep(.3,.4,abs(p.z-94.7)))*step(.45,fract((world.x+p.z)*.61))*step(r,28.75);
            float wear = smoothstep(.4,.59,stain*.54+streak*.32+grit*.14);
            c += line*vec3(.31,.17,.035)*wear*mainHall;
            c *= .72+.43*stain+.16*streak;
            c *= .54+.46*seam;
            c *= .23+.77*smoothstep(1.7,6.,length(vec2(r-33.,bay)));
            c *= 1.-.74*band(p.z,96.,1.8);
            c *= 1.-.46*band(p.z,23.,2.2);
        }
    } else if (finish == 8) {
        // Pearlescent waveguides and purple cabinets. Shading follows the
        // folds of the flare, leaving the inside of the throat in shadow.
        float uplight = .24+.96*max(0.,dot(n,normalize(vec3(.41,-.88,-.49))));
        float lip = 1.-smoothstep(96.,102.,p.z);
        float high = smoothstep(-16.,2.,p.y);
        vec3 fill = vec3(.66,.79,1.)*(.46+.47*high) + cue*.36;
        vec3 toe = vec3(.31,.17,.52)*(.49+.94*band(p.y,-17.,7.));
        float returnLight=.27*max(0.,dot(n,normalize(vec3(-.25,.78,-.6))));
        float fleck=smoothstep(.57,.84,grit)*.14;
        c *= (.73+.47*stain+fleck)*(lip*lip*uplight*fill + toe*.38 + shafts*3.+returnLight*lip);
        c += (.003+.042*edge)*lip*(vec3(.37,.4,.7)+cue);
        float ridge=pow(max(0.,dot(n,normalize(v+vec3(.33,-.77,-.32)))),23.);
        c+=ridge*lip*(paint+.016)*vec3(.52,.46,.51);
        if (p.y < -12.8 && p.z>97.) {
            vec2 dots = fract(uv*5.);
            c *= .43+.57*smoothstep(.22,.38,length(dots-.5));
        }
    } else {
        if(finish == 4) c *= p.z>95. ? .41 : (p.z>26. ? 1.48 : 2.45);
        if(finish == 5) c *= .79 + .18*kick;
        if(finish == 6) {
            for(int i=0;i<4;i++){
                if (distance(world,source[i].xyz)<1.17) c = radiance[i]*(3.2+8.*max(dot(n,v),0.));
            }
        }
        if(finish == 7) {
            if(p.x<2.9 && p.x>2.6 && p.y> -15.5){
                float meter = .48 + .42*kick + .08*sin(7.*time+world.x);
                c *= .035 + 1.65*step((p.z-98.)/4.5,meter);
            } else c *= .06+.61*step(.18,sin(world.x*3.+world.y+time*12.)+kick*.61);
        }
        if(finish==4 || finish==5) c*=.81+.24*stain;
    }
    gl_FragColor = vec4(c,1.);
}
