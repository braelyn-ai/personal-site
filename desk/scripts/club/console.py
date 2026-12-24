"""DJ-facing controls. The 336 × 390 mm Xone:96 panel is centred between the two tonearms."""
from math import sin, cos, pi


def console(box, tube, geometry):
    # Plugs add another 20 mm on the back of the mixer. The same scale is
    # used for the turntables, including their 12-inch records.
    scale = .0155
    level = -15.24
    graphite, bakelite, cap, alloy = 0x31343B, 0x181A20, 0x42464E, 0xB4B5B6
    white, amber, crimson, mint, blue = 0xF6F4E9, 0xFFAE14, 0xFF341E, 0x73FBA3, 0x3394FF

    def position(x, z, y):
        return ((x-168)*scale, level+y*scale, 100.3+(z-195)*scale)

    def bar(x, z, y, w, d, h, color, finish='Iron'):
        box(*position(x, z, y), w*scale, h*scale, d*scale, color, finish)

    def disc(x, z, y, r, h, color, finish='Iron', top=None, sides=10):
        tube(position(x, z, y), position(x, z, y+h), r*scale, color, sides, finish,
             end_radius=top*scale if top else None)

    def dial(x, z, angle=0, size=1, pointer=white):
        # Skirt, tapered rubber grip and inset stop mark.
        disc(x,z,.12,8.5*size,2.4,bakelite,top=7.6*size)
        disc(x,z,2.42,7.3*size,13*size,cap,top=6.25*size)
        y = 2.44+13*size
        end = position(x+6.37*size*sin(angle),z-6.37*size*cos(angle),y)
        tube(position(x,z,y),end,.014,pointer,5)
        tube(end,position(x+6.76*size*sin(angle),z-6.76*size*cos(angle),y-6*size),.014,pointer,5)

    def button(x, z, light=None, radius=8):
        disc(x,z,0,radius,1.3,bakelite if not light else light,'Ruby' if light else 'Iron',sides=14)
        disc(x,z,1.25,radius-1,2.6,bakelite,sides=12)
        disc(x,z,3.8,radius-2.2,1.2,graphite if not light else cap,top=radius-3,sides=12)

    def meter(x, z, n=10):
        for i in range(n):
            col = mint if i < n-3 else amber if i < n-1 else crimson
            disc(x,z-i*5.45,0,1.65,1.07,col,'Signal',sides=8)

    def sw(x, z, direction):
        disc(x,z,0,3.57,2.8,alloy,top=2.3,sides=6)
        tube(position(x,z,2.5),position(x+2.8*direction,z,8),.021,white,8)

    # Aluminium fascia wraps over a vented black enclosure.
    bar(168,195,-39,335,385,72,graphite)
    bar(168,195,-2,336,390,3.7,alloy)
    geometry([position(0,0,0),position(336,0,0),position(336,390,0),position(0,390,0)],
             [(0,3,2,1)],0xC5C6C8,'Console')
    for x,z in [(6,75),(330,75),(6,315),(330,315),(65,6),(271,6),(65,384),(271,384)]:
        disc(x,z,.1,3.15,.85,graphite)
        bar(x,z,.99,4,.86,.27,bakelite)
    for x in (94,104,121,128,134,144,157,184,199,211,240,247):
        tube(position(x,1,-17),position(x,-10,-17),.058,alloy,8)
        tube(position(x,-10,-17),position(x,-11,-17),.036,bakelite,8)
    for x in (30,65,136,171,206,241):
        # The return faders have long caps. The four stereo channels each
        # have a pair of send pots, a source selector, gain and four EQs.
        aux = x < 100
        k = x-3
        dial(x,26,-2.36 if x != 206 else -.8,.73)
        dial(x,50,-2.36 if x != 171 else -1.32,.73)
        dial(k,72,-1.2 if x in (136,241) else -.74,.8,crimson)
        dial(k,96,.31*cos(x),.8)
        for j,z in enumerate((117,142,167,192)):
            dial(k,z,.16*sin(x+j)-(.84 if x == 206 and j == 3 else 0),.78 if aux and j==1 else 1)
        sw(k,210,-1 if x in (30,136,171) else 1)
        if not aux:
            sw(k,221,-1 if x<=171 else 1)
        button(x-1,232 if aux else 243,crimson if x in (30,241) else None)
        z = {30:276,65:309,136:317,171:274,206:289,241:314}[x]
        if aux:
            bar(x,z,5,11,24,9,bakelite)
            bar(x,z,9.7,11,1.7,.73,white)
        else:
            bar(x,z,5,20,7.6,9,bakelite)
            bar(x,z,9.7,20,1.63,.73,white)
        meter(x-15,305 if aux else 315,9 if x==65 else 10)

    # Two cue circuits and a pair of symmetric VCF sections.
    for z in (30,101):
        button(96,z,mint if z==30 else None)
        dial(96,z+23,-.83,.75)
        button(97,z+47,crimson if z==30 else None)
    for x in (97,273):
        dial(x,182,-1.95 if x==97 else .66,.79)
        dial(x,208,.42)
        for i in range(3):
            button(x+1,237+i*23,amber if i == (0 if x == 97 else 2) else None)
        dial(x,314,-1.68 if x == 97 else 1.94)
        button(x+1,345,blue)
    for x in (262,282):
        button(x,43,mint,7)
        meter(x,146,12)
    for z in (30,54,112,130,148,171,208,281,308):
        dial(312,z,.3*sin(z) if z < 170 else -.84,.74)
    for z in (191,241,255):
        button(308,z,None,6)
    sw(309,225,0)
    disc(311,336,0,8,3,alloy,sides=6)
    disc(311,336,3,5.7,1.2,bakelite)
    disc(305,356,0,3,1,bakelite)
    for x in (24,46,69):
        dial(x,369,.48*sin(x),.75)
    # The cap travels independently along the 66 mm slot.
    return bar


def crossfader(bar):
    bar(186,365,5,7.5,21,9,0x181A20)
    bar(186,365,9.7,1.55,21,.73,0xF6F4E9)
