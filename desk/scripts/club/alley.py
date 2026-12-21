"""Two service streets built in hall units. Local X runs away from the club."""
from math import sin, cos, pi
from random import Random


def build_alley(side, box, tube, curve):
    rng = Random(1025+side)
    steel, zinc, tar, rust = 0x313236, 0x92979e, 0x13151b, 0x893129
    apricot, ice, red = 0xffad59, 0xa2d7ff, 0xff260d

    def v(pt):
        x, y, z = pt
        return side*x, y, z

    def block(x,y,z,w,h,d,c=steel,material='Street'):
        box(side*x, y, z, w, h, d, c, material)

    def pipe(a, b, r, c=steel, n=6, material='Street'):
        tube(v(a), v(b), r, c, n, material)

    def cable(a, b, sag, r):
        def at(t):
            return v((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t-4*sag*t*(1-t), a[2]+(b[2]-a[2])*t))
        curve([at(i/12) for i in range(13)], r, tar, 4, 'Street')

    # Close off rays that graze along the alley as well as over the rooftops.
    block(233, 85, 40, 1, 420, 660, tar, 'Sky')
    block(140, 269, 40, 195, 1, 660, tar, 'Sky')
    for z in (-270, 350):
        block(140, 90, z, 195, 420, 1, tar, 'Sky')
    for i in range(23):
        z = -221 + 24*i + rng.uniform(-5,5)
        height = rng.uniform(46,111) if i%4 else rng.uniform(105,161)
        x = rng.uniform(142,210)
        block(x, height/2-29, z, 29,height, rng.uniform(17,34), 0x263346, 'Tower')
        block(x, height-28, z, 13, 3, 10)
        if i%2 == 0:
            pipe((x,height-29,z),(x,height-11,z),.2)
            block(x,height-11,z,.58,.67,.58,red,'Beacon')
    # A distant communications relay with platforms, dishes and aircraft lights.
    x, z = 135, 32 if side == 1 else -11
    pipe((x, -25, z),(x, 91, z),1.27)
    for y,r in [(67,4.7),(69,5.1),(74,3.8),(86,1.9)]:
        pipe((x,y,z),(x,y+.8,z),r,steel,14)
    pipe((x,91,z),(x,106,z),.34)
    for y in (70,91,106):
        block(x-1,y,z,.51,.47,.68,red,'Beacon')

    block(104,-27.69,40,111,1.38,634,0x444651,'Tarmac')
    for i in range(42):
        z = -94+7*i
        block(56.5,-26.91,z,12.5,.57,6.93,0x606063)
        block(62.85,-26.77,z,.63,.94,6.94,0x595957)
        block(91,-26.91,z,12,.57,6.93,0x666064)
        if i%4 == 2:
            block(64.42,-27,z,2.38,.05,2.79,tar)
            for k in range(8):
                block(64.42,-26.94,z-1.21+k*.34,2.1,.05,.077,zinc)

    def stair(x,y,z,direction):
        # Open treads and sawtooth guard, cantilevered off the brick.
        block(x-2.67,y,z,5.44,.38,23.4)
        for k in range(12):
            t=z-11+k*2
            pipe((x-5.31,y,t),(x-5.31,y+4.3,t),.074)
        pipe((x-5.31,y+4.3,z-11.35),(x-5.31,y+4.3,z+11.35),.118)
        for k in range(16):
            t=z+(k-7.5)*direction
            block(x-7.12,y+k+.12,t,3.5,.23,1.09)
            if k%3 == 0:
                pipe((x-8.72,y+k,t),(x-8.72,y+k+4.36,t),.12)
        for h in (0,4.36):
            pipe((x-8.72,y+h,z-direction*7.5),(x-8.72,y+h+16,z+direction*8.5),.18)

    # Recessed back courts break up the line of apartment blocks. Windows
    # have a sill, a reveal, a transom and individual lit rooms.
    for i in range(-3,6):
        z = 8+44*i+(0 if side>0 else 8)
        x = 95 + (12 if i%3==2 else 0) + rng.randrange(-2,3)
        storeys = (3,5,4,6,4)[(i+(0 if side>0 else 1))%5]
        top = -26+storeys*16
        brick = rng.choice([0x79594e,0x7b554d,0x524c50,0x514142,0x70685e])
        block(x+8,(top-27)/2,z,16,top+27,43.65,brick,'Facade')
        block(x+6,top,z,14,.86,44.1,steel)
        block(x+4,top+1.6,z,9,3.08,43.9,brick,'Facade')
        block(x+4,top+3.26,z,10,.39,44,tar)
        block(x+8,top+4,z+7,7,8,10,steel)
        for k in range(3):
            t = z-14+k*2.7
            h = top+rng.uniform(6,13)
            pipe((x+3.3,top,t),(x+3.3,h,t),.72,zinc,8)
            pipe((x+3.3,h-.72,t),(x+3.3,h,t),1.04,tar,8)
        if i%2 == 0:
            pipe((x+2,top+3,z),(x+2,top+17,z),.108,tar)
            for h in (11,14,16):
                pipe((x+2,top+h,z-3),(x+2,top+h,z+3),.084,steel)
        for k in range(1,storeys):
            y = -18+16*k
            block(x-.28,y-7.8,z,.8,.52,43.85)
            for j in range(4):
                t = z+10.3*(j-1.5)
                w = 6.86 if i%2 else 6.1
                block(x-.06,y,t,.48,10.06,w+.9,tar)
                block(x-.86,y-5.04,t,2.12,.54,w+1.09,zinc)
                block(x-.41,y+5.23,t,1.08,.67,w+1.,brick,'Facade')
                hue = rng.choice([0xfebf74,0xff9342,0xffdc9a,0x91accc,0xffb66a,0x73c1d9])
                if rng.random()>.33:
                    hue = rng.choice([0x192132,0x242329,0x222c3c,0x10141b])
                block(x-.32,y,t,.12,9.34,w,hue,'Apartment')
                block(x-.52,y,t,.4,9.58,.22,tar)
                block(x-.51,y+1.09,t,.44,.28,w+.19,tar)
                if rng.random()<.31:
                    block(x-.62,y+2.94,t,.38,3.47,w,0x302a2b)
                if rng.random()<.16:
                    # An exterior fan unit with a slatted intake.
                    block(x-1.31,y-6.47,t,2.65,2.53,4.62,zinc)
                    for f in range(5):
                        block(x-2.66,y-7.27+.42*f,t,.07,.17,3.9,tar)
            if i%3==0 and k<storeys-1:
                stair(x,y-5,z+8 if side==1 else z-7,1 if k%2 else -1)
        for t in (z-20.8,z+20.8):
            pipe((x-.48,-26,t),(x-.48,top+1,t),.43,zinc,8)
            for h in range(-24,int(top),8):
                pipe((x-.48,h,t),(x-.48,h+.6,t),.54,tar,8)
        block(x-.3,-19.7,z-7,1,13.55,18,tar)
        for k in range(17):
            block(x-.78,-25.9+k*.76,z-7,.49,.59,17.42,steel)
        block(x-.75,-18.96,z+11,1.42,15.1,9.14,tar)
        block(x-1.58,-16.68,z+11,.47,4,6.3,0x344c61,'Apartment')
        block(x-3.1,-11.4,z+11,6.74,.34,11)
        block(x-2.98,-11.88,z+11,1.12,.42,6.7,ice,'Beacon')
        for s in (-1,1):
            pipe((x-2,-26,z+s*9),(x-2,-19,z+s*9),.43,0xdeb056)
        # Recessed bins, lids, hinges, castors.
        t=z-16
        block(x-5,-23.32,t,5.3,5.31,7.53,0x1e403d)
        block(x-5,-20.47,t,5.58,.54,7.81,tar)
        block(x-7.74,-22.38,t,.15,.41,7.18,zinc)
        for s in (-1,1):
            block(x-7.74,-23.31,t+2.52*s,.16,1.22,.84,rust)
            pipe((x-7.47,-26.04,t+s*2.76),(x-6.8,-26.04,t+s*2.76),.59,tar,8)

    # Lines hang at different depths in front of the buildings. The amber
    # street heads line up with the analytic pools and wet-road reflections.
    for k in range(-2,5):
        z = 12+48*k
        pipe((61,-26.7,z),(61,4,z),.34,tar,8)
        pipe((61,-26.7,z),(61,-19,z),.64,steel,8)
        pipe((61,3.6,z),(63,5.9,z),.26,steel)
        pipe((63,5.9,z),(69,5.9,z),.22,steel)
        block(69,5.76,z,4.6,.89,2.08)
        block(69,5.21,z,3.91,.37,1.82,apricot,'Beacon')
        for j in range(3):
            cable((61,3.7-j*.42,z),(61,3.7-j*.42,z+48),3.7+j*.44,.058)
        for j in range(2):
            cable((49,15+j,z-12),(95,12+2*j,z+15),4.3+j*1.52,.083)
        pipe((61,-7.2,z),(61,-4.75,z),.36,0xada39b)
        block(61,-6.4,z-.44,1.38,1.98,.12,rust)
    # A bicycle chained to a post in the near pool of light.
    for base in (6,59,107):
        for t in (base-3.9,base+3.9):
            loop = [(60+side*.48,-23.93+2.59*cos(i*pi/10),t+2.59*sin(i*pi/10)) for i in range(21)]
            curve([v(p) for p in loop], .145, tar, 6, 'Street')
            for j in range(0,20,3):
                pipe((60+side*.48,-23.93,t),loop[j],.034,zinc,4)
        for a,b in [((-3.9,0),(.27,.01)),((.27,.01),(3.9,0)),((-3.9,0),(-1.6,3.4)),
                    ((-.8,4.28),(.27,.01)),((.27,.01),(2.93,3.35)),((2.93,3.35),(-1.6,3.4)),((2.7,4.44),(3.9,0))]:
            pipe((60+side*.48,-23.93+a[1],base+a[0]),(60+side*.48,-23.93+b[1],base+b[0]),.107,rust,5)
        block(60+side*.48,-19.72,base-1.03,.86,.27,1.54)
        block(60+side*.48,-19.48,base+2.74,2.93,.18,.18,zinc)
