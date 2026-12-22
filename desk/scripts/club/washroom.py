"""Shared WC behind the backline. All heights use the dance floor datum (-27)."""
from math import cos, sin, pi
from random import Random


def build_washroom(geometry, box, tube, curve):
    rng = Random(606)
    nickel, rubber, rust = 0x92999b, 0x212327, 0x673735
    tile, wall, red = 0x747b73, 0x373a38, 0xff2411
    tube_light = 0xbfeae1

    def slab(x,y,z,w,h,d,c=nickel,m='Inox'):
        box(x,y,z,w,h,d,c,m)

    def rod(a,b,r,c=nickel,n=10,m='Inox'):
        tube(a,b,r,c,n,m)

    def roll(knots,r,c=nickel):
        curve(knots,r,c,9,'Inox')

    def lathe(x,z,rows,c,m='Inox',n=32):
        # Elliptical sections for deep-drawn bowls and their rolled lips.
        verts = [(x+rx*cos(i*2*pi/n), y, z+rz*sin(i*2*pi/n))
                 for y,rx,rz in rows for i in range(n)]
        faces = [(a+i,a+i+n,a+j+n,a+j) for a in range(0,len(verts)-n,n)
                 for i in range(n) for j in [(i+1)%n]]
        geometry(verts,faces,c,m)

    # Tile the trough wall straight up to the ceiling. No looking glass.
    slab(0,-27.56,144,99,1.12,49,0x35312e,'Enamel')
    slab(0,-4.32,144,99,.9,49,rubber,'Enamel')
    slab(0,-15.86,168.45,99,22.5,.9,tile,'Enamel')
    slab(0,-15.86,120,71.8,22.5,.24,tile,'Enamel')
    for s in (-1,1):
        slab(48.28*s,-15.86,144,1,22.5,49,wall,'Enamel')
        slab(s*38.65,-15.86,131.83,18.3,22.5,.83,wall,'Enamel')
        slab(s*29.57,-15.86,131.83,.24,22.4,1.04,rubber)
        for x in (35.9,45.84):
            slab(s*x,-17.1,119.43,.55,19.8,1.63,rubber)
        slab(s*40.85,-7,119.43,10.43,.52,1.63,rubber)
        # Recessed red light in the vestibule and a scratched push plate.
        slab(s*40.85,-8.47,130.97,6,.83,1.1,rubber)
        rod((s*38.36,-8.64,130.29),(s*43.46,-8.64,130.29),.23,red,9,'Fixture')
        # A low enamel sign suspended below the balcony, visible from
        # the aisle. Leave the openings on both sides of the stage clear.
        slab(s*40.85,-11.86,116.7,6.6,2.52,.46,rubber)
        for dx in (-2.67,2.67):
            rod((s*40.85+dx,-10.71,116.7),(s*40.85+dx,-9.6,116.7),.064)
        slab(s*40.85,-10.54,116.49,6.56,.12,.19,0xf43a18,'Fixture')
        for h in (-24.7,-9.6):
            slab(s*38.65,h,131.32,18.5,.19,.25,0x543529)
        for dx in (0,1.48):
            rod((s*(46.8-dx),-6.02,120),(s*(46.8-dx),-6.02,168),.46,rust)
            for z in range(121,168,5):
                rod((s*(46.8-dx),-6.02,z),(s*(46.8-dx),-6.02,z+.27),.57,rubber)
        # Exposed elbow valves, overflows and waste stack.
        rod((s*25.32,-26.91,166.56),(s*25.32,-5.1,166.56),.77,rust,12)
        for h in (-25.1,-19.8,-13.1,-7.2):
            rod((s*25.32,h,166.56),(s*25.32,h+.51,166.56),.97)
        for x in (14,22,32):
            rod((s*x,-5.81,120),(s*x,-5.81,168),.29,rust)
        # Industrial extractor with a circular cage.
        x,z=s*35.4,167.48
        slab(x,-10.51,z,8.35,8.35,.86,rubber)
        for i in range(4):
            loop=[(x+(1.12+.78*i)*cos(j*pi/15),-10.51+(1.12+.78*i)*sin(j*pi/15),166.91) for j in range(31)]
            roll(loop,.072,0x676863)
        for i in range(8):
            a=pi*i/4
            rod((x,-10.51,166.83),(x+3.68*cos(a),-10.51+3.68*sin(a),166.83),.071)
        rod((x,-10.51,166.63),(x,-10.51,167.08),.67)

    # Four privacy stalls, three standing open. Posts stand off the wet floor.
    for i in range(5):
        x=(i-2)*11
        slab(x,-17.25,160.51,.36,16.3,14.93,0x323937,'Partition')
        rod((x,-26.96,153.4),(x,-8.71,153.4),.214)
        slab(x,-25.03,153.4,.57,.4,.6)
        for h in (-24.3,-10.3):
            slab(x,h,153.11,.79,1.05,.53)
        if i==4:
            continue
        if i==2:
            slab(x+5.5,-17.41,153,10.65,15.77,.42,0x454947,'Partition')
            slab(x+9.84,-17.21,152.76,.93,1.7,.16)
            slab(x+9.84,-16.81,152.64,.52,.42,.13,red,'Fixture')
            continue
        slab(x+.61,-17.41,158,.41,15.77,9.79,0x454947,'Partition')
        rod((x+.71,-17.23,161.33),(x+1.31,-17.23,161.33),.23)
        slab(x+1.33,-17.23,160.72,.23,.26,1.46)
        # A stainless bowl has an exterior, a rolled seat and a concave
        # interior. The dark water sits well below the edge.
        cx,cz=x+5.8,163.96
        lathe(cx,cz,[(-26.99,1.33,1.62),(-26.68,1.24,1.56),(-26.49,1.09,1.47),
              (-25.14,1.07,1.56),(-24.6,1.39,1.83),(-24.12,1.55,2.14),
              (-23.62,1.62,2.28),(-23.43,1.63,2.29),(-23.31,1.53,2.21),
              (-23.28,1.27,1.86),(-23.39,1.19,1.79),(-23.82,1.24,1.82),
              (-24.49,1.02,1.42),(-25.08,.56,.67),(-25.56,.43,.48)],0xacb5b7)
        lathe(cx,cz,[(-23.58,1.64,2.3),(-23.5,1.65,2.31)],0xbfc4c2)
        rod((cx,-25.42,cz),(cx,-25.05,cz),.69,0x101b18,28)
        slab(cx,-25.02,166.19,2.81,3.79,2.75)
        rod((cx,-23.39,166.38),(cx,-18.96,166.38),.262)
        for h in (-22.98,-19.96,-19.01):
            rod((cx,h,166.38),(cx,h+.43,166.38),.43)
        rod((cx,-19.6,166.38),(cx+1.13,-19.6,166.38),.154)
        rod((cx,-18.82,166.33),(cx,-18.82,168),.28)
        rod((cx,-18.82,167.61),(cx,-18.82,168),.67)
        slab(x+10.74,-20.3,161,.41,1.8,1.7)
        rod((x+10.68,-20.32,161),(x+9.45,-20.32,161),.65,0xa69f8c,12,'Partition')
        slab(x+10,-20.93,160.41,1.09,.98,.05,0xcac4b2,'Partition')
    rod((-22.27,-8.92,153.1),(22.27,-8.92,153.1),.177)
    rod((-25.2,-16.13,167.49),(25.2,-16.13,167.49),.22,rust)
    for x in [-16,0,16]:
        slab(x,-6.46,157,8.13,.53,1.53,rubber)
        rod((x-3.63,-6.72,157),(x+3.63,-6.72,157),.218,0x8fb0af,10,'Fixture')

    # One long welded trough. Three individual pillar taps and three wastes.
    slab(0,-20.21,120.46,26.24,5.15,.42,0x707a7c)
    slab(0,-21.69,123,26.54,.31,5.4)
    slab(0,-20.71,125.58,26.51,1.98,.24)
    slab(0,-19.76,125.59,26.75,.15,.53,0xb5c2c3)
    slab(0,-19.88,121.07,26.7,.34,1.52)
    for x in (-13.19,13.19):
        slab(x,-20.69,123,.28,2.11,5.52)
        slab(x,-19.78,123,.5,.16,5.69)
        roll([(x,-25,120.32),(x,-21.95,125.14),(x,-21.95,120.21)],.143)
    for x in (-8.4,0,8.4):
        rod((x,-20.16,121.41),(x,-19.57,121.41),.47)
        rod((x,-19.63,121.41),(x,-18.05,121.41),.264,0xadadaf,16)
        arc = [(x,-18.06+.92*sin(i*pi/12),122.33-.92*cos(i*pi/12)) for i in range(13)]
        roll(arc,.182,0xb6b8bf)
        rod((x,-18.01,123.25),(x,-18.42,123.25),.219)
        if x < 0:
            # A narrow stream between the palms of the guest at the end tap.
            rod((x,-18.42,123.25),(x,-21.5,123.42),.047,0x88afba,7)
            for j in range(7):
                a = j*2*pi/7
                rod((x+.08*cos(a),-21.42,123.42+.08*sin(a)),
                    (x+.27*cos(a),-21.31,123.42+.27*sin(a)),.028,0xbbd8d6,5)
        rod((x+.16,-18.61,121.41),(x+.78,-18.61,121.41),.159)
        slab(x+.81,-18.61,121.59,.18,.23,.82)
        rod((x,-21.58,123.49),(x,-21.44,123.49),.49,0x444849,18)
        for j in range(7):
            a=j*pi*2/7
            rod((x+.28*sin(a),-21.47,123.49+.28*cos(a)),(x+.28*sin(a),-21.39,123.49+.28*cos(a)),.068,rubber,5)
        roll([(x,-21.78,123.49),(x,-24.29,123.49),(x,-24.64,123.1),
              (x,-24.64,122.4),(x,-23.57,122.11),(x,-23.55,120.11)],.239)
        rod((x,-22.54,123.49),(x,-22.16,123.49),.36)
    for x in (-8,8):
        slab(x,-9.83,120.97,11.67,1.35,1.2,rubber)
        rod((x-5.3,-9.82,121.61),(x+5.3,-9.82,121.61),.259,tube_light,10,'Fixture')
        for offset in (-4.86,-2.36,0,2.36,4.86):
            slab(x+offset,-9.83,121.88,.085,1.33,.16)
    for x in (-17.58,17.58):
        slab(x,-16.58,121.13,2.94,4.12,2.07,0x585956)
        slab(x,-16.37,122.18,1.1,1.56,.21,rubber)
        slab(x,-18.78,121.69,.55,.31,.51)

    # Empties with heavy feet, paper labels, shoulder, neck and open mouths.
    for i,(x,z) in enumerate([(-10.2,124.44),(-11.1,123.48),(-11.41,124.52),
                   (-6.3,122.9),(-5.4,124.3),(2.6,124.7),(3.3,123.64),(4.39,123.39),
                   (10.13,124.74),(11.23,124.86),(11.39,123.47),(-41.1,162.6)]):
        h = -27
        color = 0x753414 if i%3 else 0x204127
        lathe(x,z,[(h,.339,.339),(h+.12,.371,.371),(h+1.59,.37,.37),
                  (h+1.81,.31,.31),(h+1.99,.19,.19),(h+2.42,.146,.146),
                  (h+2.51,.176,.176),(h+2.56,.111,.111),(h+2.34,.1,.1)],color,'Bottle',12)
        lathe(x,z,[(h+.41,.382,.382),(h+1.36,.382,.382)],rng.choice([0xb4a58c,0x89382c,0xa29167]),'Partition',12)
        lathe(x,z,[(h+1.14,.391,.391),(h+1.26,.391,.391)],rubber,'Partition',12)
        lathe(x,z,[(h+2.32,.179,.179),(h+2.45,.179,.179)],0xaf8d50,'Inox',12)
    # Crumpled paper under the taps and around the edges of the cubicles.
    for i in range(63):
        x=rng.choice([-1,1])*rng.uniform(14,32)
        z=rng.uniform(151,166) if i%3 else rng.uniform(122,130)
        a=rng.uniform(0,2*pi)
        w=rng.uniform(.25,.81)
        verts=[]
        for j in range(4):
            for d in (-1,1):
                u,v=w*(j/1.5-1),d*w*rng.uniform(.36,.65)
                verts.append((x+u*cos(a)+v*sin(a),-26.97+rng.uniform(.02,.23),z-u*sin(a)+v*cos(a)))
        geometry(verts,[(j,j+1,j+3,j+2) for j in (0,2,4)],rng.choice([0xabb1a0,0x948679,0x776a5d]),'Partition')
    for x in (-28,0,28):
        slab(x,-26.984,141,3.66,.111,3.66,rubber)
        for i in range(12):
            slab(x-1.6+i*.29,-26.907,141,.13,.04,3.42)
