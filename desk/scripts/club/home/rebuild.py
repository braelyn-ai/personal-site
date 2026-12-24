"""The RX-7's 13B during tear-down. Dimensions here are millimetres.
The exposed front rotor faces up, with the exhaust ports towards the aisle.
"""
from mesh import *

enamel, weld, zinc = 0xc52c24, 0x86231b, 0xd3ac62
casting, oxide, iron_plate = 0xa39a88, 0x674832, 0x514c46
oil, bronze, cut = 0x2a1c13, 0x996c39, 0xcfac71
R, E = 105, 15


def caster(x, z, angle):
    with group(None, (x, 0, z), angle):
        tube((0, 79, 0), (0, 94, 0), 24, steel, STEEL, 12)
        box(0, 77, 7, 46, 6, 48, alloy, STEEL)
        lathe((0, 36, 16), X, [(-15, 23), (-15, 32), (-11, 36), (11, 36),
                               (15, 32), (15, 23)], tyre, RUBBER, 16)
        for side in (-1, 1):
            beam((19*side, 33, 17), (19*side, 77, 4), 4, 25, alloy)
            tube((14*side, 36, 16), (19*side, 36, 16), 15, graphite, STEEL)
            tube((20*side, 36, 16), (27*side, 36, 16), 7, bright, STEEL, 6)


def stand():
    # Box section steel with plugged ends, caster plates and welded gussets.
    for z, width in ((307, 726), (-466, 570)):
        box(0, 125, z, width, 59, 64, enamel, PAINT, 3)
        for side in (-1, 1):
            x = side*(width/2-49)
            box(x, 94, z, 72, 6, 68, weld, STEEL)
            box(side*(width/2+4), 125, z, 9, 58, 64, milk, RUBBER, 2)
            caster(x, z, .24+side*(1.16 if z < 0 else .44))
            tube((x, 154, z), (x, 163, z), 10, alloy, STEEL, 6)
    box(0, 125, -80, 68, 61, 716, enamel, PAINT, 3)
    box(0, 550, -466, 76, 804, 73, enamel, PAINT, 4)
    snap = (1357, 1059, 274, 84)
    placard((0, 125, 340), 168, 44, snap)
    for s in (-1, 1):
        placard((39*s, 590, -466), 210, 51, snap, yaw=s*pi/2, roll=pi/2)
        beam((s*214, 149, -466), (s*30, 365, -466), 32, 34, enamel, PAINT)
        tube((s*48, 160, 307), (s*48, 171, 307), 10, zinc, STEEL, 6)
    box(0, 158, 307, 132, 9, 60, enamel, PAINT, 1)
    beam((0, 147, -243), (0, 448, -446), 49, 51, enamel, PAINT)
    # Pivot, sliding tommy bar, detent and grease nipple.
    with group(None, (0, 959, 0)):
        lathe(origin, Z, [(-573, 43), (-570, 46), (-358, 46), (-355, 43)], enamel, PAINT)
        tube((0, 0, -361), (0, 0, -350), 43, iron, STEEL)
        lathe(origin, Z, [(-632, 31), (-627, 37), (-550, 37), (-350, 39),
                          (-202, 39), (-197, 50), (-185, 50)], zinc, SATIN)
        tube((-213, 0, -602), (152, 0, -602), 10, alloy, SATIN)
        for x in (-213, 152):
            tube((x-6, 0, -602), (x+6, 0, -602), 14, iron, RUBBER)
        tube((-54, 0, -239), (56, 0, -239), 10, alloy, STEEL, 6)
        tube((0, 38, -284), (0, 39.5, -284), 7, ink)
        tube((0, 42, -451), (0, 57, -451), 13, alloy, STEEL, 6)
        lathe((0, 44, -405), Y, [(0, 7), (6, 7), (9, 4), (13, 5)], brass, CHROME, 8)
        box(0, 0, -178, 159, 176, 17, zinc, STEEL, 4)
        for s in (-1, 1):
            for h in (-67, 67):
                beam((s*44, h*.61, -163), (s*82, h, -163), 22, 16, iron)
                tube((s*82, h, -177), (s*82, h, -137), 11, steel, STEEL)
                tube((s*82, h, -184), (s*82, h, -176), 10, bright, STEEL, 6)


def radial(t):
    return X*cos(t) + Z*sin(t)


def band(a, b, color, kind=STEEL, smooth=False):
    """Join two clockwise contours viewed from above, working outwards."""
    strip([a + a[:1], b + b[:1]], color, kind, smooth)


def chamber(q, offset, y):
    # Re-space the samples for roughly even bolt pitch along the two lobes.
    t = q - .20*sin(2*q) + .043*sin(4*q)
    normal = (radial(t)*R + radial(3*t)*(3*E)).normalized()
    return radial(t)*R + radial(3*t)*E + offset*normal + y*Y


# The long flat on +Z carries the exhaust manifold. The paired plugs sit
# opposite, between the narrow water passages on the back of the casting.
# Millimetres in the deck plane, relative to the eccentric shaft.
outline = [
    (-163,151.5), (-157,151.5), (-150.5,147), (-141.5,133.5), (-137,130),
    (-131,129), (38,129), (50.5,128), (65.5,125), (80.5,120), (92,115),
    (106,106), (116.5,97), (127,86), (136,75), (144.5,61.5), (151,46.5),
    (155,32), (157,18), (158,1.5), (156.5,-15), (153.5,-30), (149.5,-43.5),
    (143.5,-57), (135.5,-70.5), (128,-80), (119.5,-89), (110.5,-97),
    (102.5,-102), (98.5,-106.5), (98.5,-112), (104.5,-116), (108.5,-122),
    (107.5,-129), (104,-135), (97,-139.5), (89.5,-140), (63.5,-135),
    (47,-132), (-50,-132), (-59,-134), (-73,-139), (-82,-146), (-91,-156),
    (-98.5,-161), (-107.5,-165), (-124,-167), (-158.5,-167), (-156.5,-156),
    (-158,-148.5), (-158.5,-141), (-145,-141), (-138.5,-144), (-132.5,-143),
    (-126.5,-146), (-123.5,-153), (-116.5,-154.5), (-107.5,-152), (-101.5,-148),
    (-96.5,-138), (-88,-124), (-87.5,-119), (-89.5,-117), (-99.5,-111),
    (-110.5,-103), (-121,-94), (-129.5,-85), (-136,-76), (-143,-64),
    (-149.5,-49.5), (-154,-34), (-157,-19.5), (-158.5,-5), (-158.5,10),
    (-156.5,28), (-152.5,43.5), (-147.5,59), (-146.5,64.5), (-150.5,70.5),
    (-152.5,77), (-152,84), (-148,90), (-138.5,94), (-135.5,97),
    (-134.5,102), (-134.5,114), (-136,118.5), (-141.5,121.5), (-155,124), (-162.5,129)
]
bolts = [
    (17,112), (-35.5,110), (-106,79.5), (-128.5,51), (-142,6.5),
    (-137,-38), (-115.5,-76), (-81.5,-103), (-44.5,-115), (9.5,-114.5),
    (58,-110), (95.5,-92), (125,-60), (142,-8.5), (136.5,35), (115,73)
]
# Cores wrap around the tension bolts, including the dogleg around the
# leading plug, the three long passages at the exhaust and a gusset pocket.
cores = [
    [(128,68), (141,48), (133,46), (127,42), (124,43), (114,61), (117,64), (121,65), (124,70)],
    [(148,28), (151,8), (151,0), (142,2), (134,1), (130,25), (139,25), (144,29)],
    [(149,-19), (145,-40), (138,-56), (128,-50), (122,-46), (130,-27), (131,-19)],
    [(127,-72), (118,-84), (108,-93), (104,-84), (99,-78), (112,-64), (120,-70)],
    [(83,-88), (86,-97), (93,-103), (82,-110), (74,-92)],
    [(70,-94), (79,-113), (69,-112), (64,-101), (58,-99)],
    [(52,-100), (48,-105), (48,-117), (42,-121), (36,-120), (35,-103)],
    [(31,-103), (32,-121), (23,-120), (20,-116), (18,-109), (11,-103)],
    [(5,-103), (1,-108), (-2,-121), (-9,-122), (-19,-122), (-18,-104)],
    [(-23,-105), (-22,-122), (-29,-122), (-34,-118), (-35,-109), (-39,-104),
     (-47,-105), (-53,-109), (-55,-117), (-60,-120), (-76,-116), (-76,-112),
     (-71,-106), (-71,-96), (-58,-98), (-46,-100)],
    [(-102,-76), (-95,-83), (-83,-91), (-89,-95), (-92,-104), (-100,-98),
     (-115,-88), (-108,-84), (-105,-75)],
    [(-124,-42), (-118,-55), (-112,-65), (-119,-66), (-124,-72), (-128,-70),
     (-142,-49), (-133,-49), (-127,-43)],
    [(-131,-3), (-129,-27), (-138,-28), (-146,-31), (-148,-25), (-151,-3), (-143,-4), (-134,-1)],
    [(-141,46), (-134,41), (-122,41), (-128,23), (-130,13), (-140,16), (-149,17), (-145,37)],
    [(-116,78), (-113,72), (-104,68), (-116,53), (-120,55), (-123,61), (-131,63)],
    [(-92,116), (-92,112), (-108,105), (-122,91), (-126,91), (-126,117)],
    [(-48,116), (-44,105), (-38,98), (-55,95), (-74,88), (-96,74), (-96,83),
     (-106,91), (-95,100), (-76,111), (-58,116)],
    [(8,120), (5,112), (10,101), (-27,100), (-24,109), (-26,119)],
    [(26,121), (50,119), (68,116), (88,108), (106,96), (115,85), (107,81),
     (102,74), (82,91), (60,98), (43,103), (25,102), (28,112)]
]


def machined_face(edge, holes, color, kind, axes=(2,0), normals=None):
    """Triangulate the land between actual apertures, retaining shared edges."""
    from mathutils.geometry import delaunay_2d_cdt
    points, loops, planar = [], [], []
    for loop in [edge, *holes]:
        indices = list(range(len(points), len(points)+len(loop)))
        points.extend(loop)
        flat = [V((p[axes[0]], p[axes[1]])) for p in loop]
        planar.extend(flat)
        if sum(a.cross(b) for a,b in zip(flat,flat[1:]+flat[:1])) < 0:
            indices.reverse()
        loops.append(indices)
    _,_,triangles,indices,_,regions = delaunay_2d_cdt(planar, [], loops, 0, .0001)
    faces = [tuple(indices[i][0] for i in tri) for tri,ids in zip(triangles,regions) if ids==[0]]
    mesh(points, faces, color, kind, bool(normals), normals=normals)


def fillet(corners):
    """Small foundry radii on the sand cores. Preserve the thin webs."""
    pts = [V((x,0,z)) for x,z in reversed(corners)]
    result = []
    for i,p in enumerate(pts):
        a,b = pts[i-1]-p, pts[(i+1)%len(pts)]-p
        u,v = a*min(3/a.length,.36), b*min(3/b.length,.36)
        if a.normalized().dot(b.normalized())<-.84:
            result.append(p+(u+v)*.19)
        else:
            result.extend([p+u,p+(u+v)*.24,p+v])
    return result


def move_edge(loop, width, y):
    """Parallel chamfer along a clockwise outline, as viewed from above."""
    moved = []
    for i,p in enumerate(loop):
        a = Y.cross(p-loop[i-1]).normalized()
        b = Y.cross(loop[(i+1)%len(loop)]-p).normalized()
        moved.append(p+(a+b)*(width/(1+a.dot(b)))+Y*(y-p.y))
    return moved


def jacket():
    # Keep a bright, continuous chrome edge where the rotor's tips run.
    def ring_at(offset,y):
        return [chamber(i*tau/144, offset, y) for i in range(144)]
    throat = ring_at(0,-1.2)
    inner = ring_at(3.2,0)
    sleeve = ring_at(.9,0)
    seal = ring_at(1.7,0)
    band(throat, sleeve, 0xa5957d, SATIN)
    band(sleeve, seal, 0x806344, OILED)
    band(seal, inner, 0x473224, OILED)
    holes = [inner]

    def drilling(x,z,r,collar=False):
        count = 16 if r>=7 else 12
        def circle(y,radius):
            return [V((x,y,z))+radial(tau*i/count)*radius for i in range(count)]
        lip = circle(0,r+.65)
        land = circle(-.85,r)
        wall = circle(-34 if r>2 else -9,r)
        if 4 < r < 6:
            seat = circle(0,r+1.4)
            holes.append(seat)
            band(lip,seat,0x89725a if z>0 else 0x75634d,OILED)
        else:
            holes.append(lip)
        band(land,lip,0x9b8669,SATIN)
        band(wall,land,0x513b28,STEEL,True)
        mesh(wall,[tuple(reversed(range(count)))],0x19130e)
        if collar:
            # Thin-walled tubular dowels stay in the two opposing bosses.
            lathe((x,0,z),Y,[(-6,r-.1),(2.6,r-.1),(3.1,r-.5),(3.1,r-1.6),
                             (2.6,r-2),(-7,r-2)],0x5c5143,STEEL,16,False)
    for x,z in bolts:
        drilling(x,z,5.55)
    drilling(-137.5,79,7.9,True)
    drilling(95,-125,7.9,True)
    drilling(-134,-156,5.9)
    drilling(-62.5,124.5,1.65)

    # Seal grooves dogleg around the two returns of the mounting foot.
    for path in [
        [(-155,130),(-146,129),(-141,127),(-138,125),(-135,124),(-128,124)],
        [(-81,-123),(-90,-142),(-94,-150),(-99,-156),(-106,-160),(-114,-162),(-125,-162)],
        [(-144,-163),(-154,-163)]
    ]:
        centres = [V((x,0,z)) for x,z in path]
        offsets = [Y.cross(centres[min(j+1,len(path)-1)]-centres[max(j-1,0)]).normalized()
                   for j in range(len(path))]
        def track(r,y):
            pairs = list(zip(centres,offsets))
            return [p+n*r+Y*y for p,n in pairs] + [p-n*r+Y*y for p,n in reversed(pairs)]
        groove = track(.95,0)
        base = track(.55,-.92)
        holes.append(groove)
        band(base,groove,0x756456,STEEL)
        machined_face(base,[],0x312118,MATTE)

    for i,points in enumerate(cores):
        lip = fillet(points)
        throat = move_edge(lip,-.6,-1.15)
        # Shallow, curved bridges over the exhaust liner and the plug bosses.
        if i==16:
            floor = [V((p.x,-12-.016*(p.x+65)**2,p.z)) for p in throat]
            shade = 0x745f46
        else:
            depth = 22 if i in (6,7,8,9) else 39 if i==15 else 52
            floor = [V((p.x,-depth,p.z)) for p in throat]
            shade = 0x302319
        holes.append(lip)
        band(throat,lip,0x85694d,STEEL)
        band(floor,throat,0x544032,CAST,True)
        normals = [V((.032*(p.x+65),1,0)).normalized() for p in floor] if i==16 else None
        machined_face(floor,[],shade,STEEL,normals=normals)
    # Thin ribs set back inside the water jackets, below the deck.
    for x,z,u,v in [(151,14,132,13), (147,-38,127,-30), (118,-86,104,-72),
                    (-99,-101,-91,-84), (-133,-64,-116,-55), (-150,-16,-130,-15),
                    (-147,34,-124,30), (71,115,62,97), (95,103,84,89)]:
        tube((x,-10,z),(u,-10,v),1.6,0x847564,STEEL,6)
    outer = [V((x,0,z)) for x,z in reversed(outline)]
    machined_face(move_edge(outer,-1.2,0),holes,0x756859,OILED)
    floor = ring_at(0,-79)
    mesh(floor,[tuple(reversed(range(len(floor))))],0x42321d,OILED)


def rotor():
    angle = .217
    centre = E*radial(3*angle)

    def point(a, inset, y):
        # The flank is the inner envelope of the housing in the rotating
        # frame. This keeps all three apexes on the wall as the angle changes.
        phase = 1.5*(a % (tau/3))
        d = 2*E*sin(phase)
        slope = (3*E/R)*cos(phase)
        p = radial(a+angle)*(R-d*sqrt(1-slope*slope)) - radial(a+angle+pi/2)*(d*slope)
        return centre + p - inset*p.normalized() + y*Y

    steps = 72
    def flank(inset, y):
        return [point(i*tau/steps, inset, y) for i in range(steps)]
    def circle(r, y):
        return [centre + radial(i*tau/steps + angle)*r + y*Y for i in range(steps)]
    band(flank(1.3, -2), flank(1.3, -78), 0x4d321b, OILED, True)
    band(flank(2.4, -1.5), flank(1.3, -2), cut, SATIN)
    band(flank(4.1, -1.5), flank(2.4, -1.5), bronze)
    band(flank(5.2, -1.5), flank(4.1, -1.5), oil)
    band(circle(67, -1.5), flank(5.2, -1.5), 0xb48c51, OILED)

    for i in range(3):
        a = i*tau/3 + angle
        tip = radial(a)
        with group(None, centre, -a):
            # Round the contact tip so a square edge cannot protrude
            # through the wall when the apex meets it at an angle.
            box(R-4, -39, 0, 4.7, 77, 2.4, 0x95836a, SATIN)
            tube((R-1.65,-77,0), (R-1.65,-.5,0), 1.21, alloy, SATIN, 8)
        # Side seals, corner buttons and the smaller oil drillings.
        for along, side, r in [(R-7.5, 0, 4), (83, 0, 5.2), (76, 17, 3.2), (77, -16, 3.1)]:
            p = centre + tip*along + radial(a+pi/2)*side
            lathe(p, Y, [(-1.9, r+1.1), (-.95, r), (-1.35, r*.82)], cut, STEEL, 10, False)
            tube(p-Y*1.6, p-Y*1.28, r*.85, oil, MATTE, 10)
    # Concentric oil control rings and a recessed, internally toothed gear.
    lathe(centre, Y, [(-5, 68), (-1.5, 67), (-2.4, 66), (-4, 66),
                      (-5.5, 64), (-5.5, 57), (-15, 57)], oil, OILED, steps, False, False)
    for r in (64.3, 60.7):
        lathe(centre, Y, [(-6, r+1.5), (-1, r+1), (-1, r-1),
                          (-6, r-1.6)], cut, SATIN, steps, False, False)
    for i in range(12):
        p = centre + 57.8*radial(i*tau/12+angle)
        tube(p-Y*6, p-Y*4.9, 2, oil, MATTE, 8)
    teeth = 51
    def gear(y):
        return [centre + radial((i+k)*tau/teeth+angle)*r + Y*y
                for i in range(teeth) for k,r in [(0,52),(.2,52),(.41,48),(.79,48)]]
    tooth_top = gear(-10)
    band(gear(-38), tooth_top, 0x58462f)
    outer = [centre + (p-centre+Y*10).normalized()*58 - Y*10 for p in tooth_top]
    band(tooth_top, outer, 0x9b865e, OILED)
    tube(centre-Y*62, centre-Y*41, 58, 0x3e2d17, STEEL, 36)
    lathe(centre, Y, [(-41, 44), (-38, 44), (-37, 41), (-37, 25)], bronze, OILED, 36)
    for a,r in ((.34, 4.7), (.99, 7.5), (1.66, 5.4), (3.45, 4.5), (4.62, 5)):
        p = centre + radial(a)*33
        lathe(p, Y, [(-37.2, r+1.1), (-36.4, r), (-36.9, r-.6)], cut, STEEL, 14, False)
        tube(p-Y*37.5, p-Y*36.67, r-.8, ink, MATTE, 14)


def eccentric():
    # The e-shaft is on the engine axis, offset from the gear centre.
    lathe(origin, Y, [(-44, 26), (-31, 26), (-29, 22), (2, 22),
                      (4, 20), (35, 20), (39, 18), (54, 18)], 0x735b40, OILED, 32)
    for y, h, radius in ((-31, 3, 23), (7, 24, 20.25), (39, 12, 18.2)):
        lathe(origin, Y, [(y, radius), (y+h, radius)], 0xc3b7a4, OILED, 32, False)
    lathe(origin, Y, [(52, 18), (54, 17), (71, 17), (72, 16), (72, 12),
                      (70, 11), (63, 11)], 0xb59676, OILED, 32, False)
    lathe(origin, Y, [(63, 11), (60, 9), (56, 9)], oil, MATTE, 32, False)
    tube((0, 54, 0), (0, 56, 0), 9, ink, MATTE, 24)
    # One continuous helical thread. The highlight travels when the stub turns.
    angles = [i/28 for i in range(8*28+1)]
    thread = [[radial(t*tau)*r + Y*(55+2*t+y) for t in angles]
              for y, r in [(1.74,16.9), (.86,18), (.32,18), (0,16.9)]]
    strip(thread, 0xc7b99d, STEEL, True)
    tube((0, -4, 21), (0, -4, 22.25), 3.1, oil, MATTE, 9)


# Sector limits on the liner, port centre, outer face sign, bore radii.
# Each port joins the actual cut in the liner to one in the casting wall.
ports = [(44,54,-65,1,16,15), (100,106,-21,-1,5,4.7), (113,117,33,-1,3.8,3.3)]


def port_rim(port, z, width, height):
    lo,hi,x,s,_,_ = port
    n = 2*(hi-lo+2)
    return [V((x+s*width*cos(i*tau/n),-40+height*sin(i*tau/n),z)) for i in range(n)]


def liner():
    # Keep whole strips between the ports. Around each window, join the
    # curved wall to the machined opening at the same angular resolution.
    def at(j,y):
        return chamber(j*tau/144,0,y)
    def wall(a,b,closed=False):
        # Continuity of the ground chrome surface is especially visible in
        # grazing window reflections across a plug opening.
        points = [at(j,y) for j,y in a+b]
        normals = [at(j,y)-chamber(j*tau/144,1,y) for j,y in a+b]
        n = len(a)
        faces = [(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n if closed else n-1)]
        mesh(points,faces,0x655447,OILED,True,normals=normals)
    for i,port in enumerate(ports):
        lo,hi,x,s,w,h = port
        stop = ports[(i+1)%len(ports)][0] + (144 if i==len(ports)-1 else 0)
        wall([(j,-79) for j in range(hi,stop+1)],[(j,-1.2) for j in range(hi,stop+1)])
        rim = [(lo,-40)] + [(j,-1.2) for j in range(lo,hi+1)]
        rim += [(hi,-40)] + [(j,-79) for j in range(hi,lo-1,-1)]
        entry = []
        for p in port_rim(port,0,w,h):
            # Invert the monotone X section to stay exactly on the bore.
            a,b = lo,hi
            for _ in range(17):
                j = (a+b)*.5
                if s*(at(j,0).x-p.x)>0:
                    a = j
                else:
                    b = j
            entry.append(((a+b)*.5,p.y))
        wall(entry,rim,True)
        entry = [at(j,y) for j,y in entry]
        bevel = [p*.93+V((x,-40,p.z))*.07+Z*(s*1.6) for p in entry]
        band(bevel,entry,0x75624e,SATIN,True)
        shoulder = port_rim(port,s*103,w*.93,h*.93)
        band(shoulder,bevel,0x382c23,CAST,True)


def port_side(port):
    """Oval exhaust liner and two counterbored spark plug wells."""
    _,_,x,s,w,h = port
    def rim(depth,rx,ry):
        return port_rim(port,s*depth,rx,ry)
    last = rim(103,w*.93,h*.93)
    if s==1:
        steps = [(124,18,16,0x38271d,CAST), (131,20,17,0x73523c,CAST),
                 (134,21,18,0x826749,OILED), (134.5,26,22,0x766556,STEEL),
                 (134.5,27,23,0x40301d,OILED), (133,28,24,0xb5a186,SATIN)]
    else:
        steps = [(106,w,h,0x3f3023,STEEL), (106,6.6,6.6,0x90725a,STEEL),
                 (121,6.6,6.6,0x403228,STEEL), (121,10.4,10.4,0x715741,OILED),
                 (131,11,11,0x564633,CAST), (135,11,11,0x604634,CAST),
                 (136,12,12,0xb09e80,SATIN), (136,13.2,13.2,0xa38d6e,OILED),
                 (131,13.8,13.8,casting,CAST)]
        for k in range(5):
            ring((x,-40,-109-k*2),Z,6.45,.38,0x927c60,STEEL,12,4)
    for d,rx,ry,tone,finish in steps:
        current = rim(d,rx,ry)
        band(current,last,tone,finish,True)
        last = current
    return last


def manifold(face):
    # The mounting pad is part of the end wall. The oval collar and the
    # shallow exhaust-stained blind holes are machined into its face.
    corners = [(-127,-58),(-125,-64),(-98,-65),(-87,-72),(-41,-72),
               (-31,-64),(28,-63),(34,-58),(34,-22),(29,-15),
               (-31,-15),(-41,-8),(-87,-8),(-99,-14),(-125,-16),(-127,-21)]
    pad = [V((x,y,128)) for x,y in corners]
    machined_face(face,[pad],casting,CAST,(0,1))
    front = [p+Z*5 for p in pad]
    band(pad,front,casting,CAST)
    cutouts = [port_side(ports[0])]
    for x,y in [(-104,-39),(-23,-41),(15,-40)]:
        def circle(z,r):
            return [V((x+r*cos(a),y+r*sin(a),z)) for a in (j*tau/12 for j in range(12))]
        lip = circle(133,5.6)
        floor = circle(119,4.8)
        band(lip,floor,oxide,STEEL,True)
        mesh(floor,[tuple(range(12))],oil)
        cutouts.append(lip)
    machined_face(front,cutouts,0x847b71,STEEL,(0,1))
    for x,y,length in [(-117,-41,32),(-2,-39,36),(27,-32,23)]:
        p = V((x,y,133))
        lathe(p,Z,[(-1,7),(1,7),(1.6,4.5),(length-1,4.5),(length,4)],0x755c45,STEEL,12)
        for k in range(7):
            tip = p+Z*(length-1-1.6*k)
            tube(tip-Z*.85,tip,4.9,0x98846a,SATIN,10,4.4,False)


def casting_wall():
    # The outer ribs and the darker side irons follow the unequal lobes,
    # including the feet and the narrow return around the rear mounting ear.
    edge = [V((x,0,z)) for x,z in reversed(outline)]
    def at(width,y):
        return move_edge(edge,width,y)
    band(at(-1.2,0),at(0,-1.2),0xaa977e,STEEL)
    band(at(0,-1.2),at(0,-4),casting,CAST,True)
    band(at(0,-4),at(-1,-5),0x6a5848,STEEL)
    top,bottom = at(-1,-5),at(-1,-74)
    sides = []
    for i,p in enumerate(edge):
        j = (i+1)%len(edge)
        panel = [top[i],top[j],bottom[j],bottom[i]]
        if p.z==edge[j].z==129:
            manifold(panel)
        elif p.z==edge[j].z==-132:
            machined_face(panel,[port_side(port) for port in ports[1:]],casting,CAST,(1,0))
        else:
            n = len(edge)
            sides.append((i,j,n+j,n+i))
    mesh(top+bottom,sides,0x908679,CAST,True)
    # Cast-in ribs over the tension-bolt bosses, easing out at both ends.
    for i in (3,4,5,6,7,11,12,13,14,15):
        x,z = bolts[i]
        p = V((x,0,z))
        def nearest(a,b):
            d = b-a
            return a+d*min(1,max(0,(p-a).dot(d)/d.length_squared))
        q = min((nearest(a,b) for a,b in zip(edge,edge[1:]+edge[:1])),key=lambda v:(v-p).length)
        direction = (q-p).normalized()
        span = direction.cross(Y)
        profile = [(-8,-3.5),(-6,1),(-3,3),(3,3),(6,1),(8,-3.5)]
        strip([[q+span*u+direction*(v-d)+Y*y for u,v in profile]
               for y,d in [(-5,3.8),(-12,0),(-67,0),(-74,3.8)]],0x968b79,CAST,True)
    band(bottom,at(0,-75),0x968878,STEEL)
    band(at(0,-75),at(0,-78),casting,CAST,True)
    band(at(0,-78),at(-1,-79),oxide,OILED)
    band(at(-1,-79),at(-1,-81),oil)
    band(at(-1,-81),at(-.2,-82),0x6d5f52,STEEL)
    band(at(-.2,-82),at(-.2,-123),iron_plate,CAST,True)
    band(at(-.2,-123),at(-1.2,-124),0x6d5f52,STEEL)
    band(at(-1.2,-124),at(-1.2,-126),oil)
    # Webbed reliefs below the two overhanging toes of the casting.
    for shape in [
        [(-143,-151),(-133,-117),(-103,-98),(-86,-121),(-103,-150),(-120,-161)],
        [(-152,128),(-116,122),(-122,85),(-141,86),(-137,103),(-138,116)]]:
        upper = [V((x,-46,z)) for x,z in shape]
        lower = [p-Y*8 for p in upper]
        if sum(a.z*b.x-b.z*a.x for a,b in zip(upper,upper[1:]+upper[:1]))>0:
            upper.reverse()
            lower.reverse()
        band(upper,lower,casting,CAST)
        mesh(upper,[tuple(reversed(range(len(upper))))],0x786347,CAST)
        mesh(lower,[tuple(range(len(lower)))],oxide,CAST)
    # Recessed intake windows on the irons between the rotor housings.
    for s in (-1,1):
        box(-8,-102,s*131.5,168,38,12,iron_plate,CAST,3)
        for x in (-52,36):
            box(x,-102,s*138,48,27,4,oil,STEEL,2)
            box(x,-102,s*140,40,21,2,ink,MATTE)
        for x in (-80,-8,64):
            tube((x,-102,s*135),(x,-102,s*144),6,steel,STEEL,6)


def block():
    for h in (0,-126):
        with group(None,(0,h,0)):
            casting_wall()
            if h==0:
                liner()
            else:
                for port in ports:
                    _,_,_,s,w,hole = port
                    stop = port_rim(port,s*103,w*.93,hole*.93)
                    mesh(stop,[tuple(range(len(stop)))],ink)
    back = move_edge([V((x,0,z)) for x,z in reversed(outline)],-1.2,-252)
    mesh(back,[tuple(range(len(back)))],iron_plate,STEEL)
    lathe((0,-284,0),Y,[(-15,23),(0,32),(3,76),(10,96),(32,96)],iron_plate,STEEL,24)


def build_rebuild():
    with group('Rebuild', (7.08, 0, -10.47), -.60, scale=.001):
        stand()
        with group(None, (0, 1098, 0), scale=1.1):
            block()
            jacket()
            with group('Rotor13B'):
                rotor()
            with group('Shaft13B'):
                eccentric()
