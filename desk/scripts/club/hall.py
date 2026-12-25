"""Model the turbine hall around the existing desk. Units and axes below match Three.js."""
import math
import random
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
dest = Path(sys.argv[-1]).resolve()
random.seed(140)
pi = math.pi
sin, cos = math.sin, math.cos
rng = random.uniform

# Each section is separately culled in the browser. Within a section use one mesh
# per finish. Vertex colour holds paint, wear variations and baked contact shadows.
parts = defaultdict(lambda: ([], [], []))
zone = 'Gallery'
steel = 0x585B61
black = 0x292931
zinc = 0x95969A
brick = 0x954535
oxide = 0x963622
cement = 0x92908A
safety = 0xEDB24E


def geometry(vertices, faces, paint, finish):
    verts, polys, colors = parts[zone, finish]
    base = len(verts)
    verts.extend((x, -z, y) for x, y, z in vertices)
    polys.extend(tuple(base + v for v in face) for face in faces)
    colors.extend([paint] * len(faces))


def box(x, y, z, w, h, d, paint=steel, finish='Iron'):
    vertices = [(x + a*w/2, y + b*h/2, z + c*d/2)
                for c in (-1, 1) for b in (-1, 1) for a in (-1, 1)]
    geometry(vertices, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4),
                        (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], paint, finish)


def tube(a, b, radius, paint=steel, sides=8, finish='Iron', end_radius=None):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    rings = [u*cos(i*2*pi/sides) + v*sin(i*2*pi/sides) for i in range(sides)]
    vertices = [a + p*radius for p in rings] + [b + p*(end_radius or radius) for p in rings]
    faces = [(i, (i+1) % sides, (i+1) % sides + sides, i+sides) for i in range(sides)]
    if sides >= 8:
        faces.extend((tuple(reversed(range(sides))), tuple(range(sides, 2*sides))))
    geometry(vertices, faces, paint, finish)


def curve(points, r, color=black, sides=6, finish='Iron'):
    for a, b in zip(points, points[1:]):
        tube(a, b, r, color, sides, finish)


def wire(a, b, sag, r=.065, color=black):
    delta = Vector(b) - Vector(a)
    curve([Vector(a)+delta*(i/12) - Vector((0, sag*4*(i/12)*(1-i/12), 0))
           for i in range(13)], r, color, 5)


def railing(a, b, count):
    a, b = Vector(a), Vector(b)
    up = Vector((0, 1, 0))
    for height in (3.4, 7.6):
        tube(a + up*height, b + up*height, .16 if height > 4 else .105, zinc)
    for i in range(count+1):
        p = a.lerp(b, i/count)
        tube(p, p+up*7.6, .13)
        box(*p, .74, .22, .74, black)
        tube(p+up*5.1, p+up*6, .137, safety)
    tube(a+up*.4, b+up*.4, .32, black, 4)


def truss(a, b, cells, depth=2.4):
    a, b = Vector(a), Vector(b)
    dy = Vector((0, depth, 0))
    wide = (b-a).cross(dy).normalized()*.74
    for shift in (-wide, wide):
        tube(a+shift, b+shift, .17, steel)
    tube(a+dy, b+dy, .21, zinc)
    for i in range(cells):
        p, q = a.lerp(b, i/cells), a.lerp(b, (i+1)/cells)
        tube(p-wide, p+wide, .105)
        for shift in (-wide, wide):
            curve([p+shift, (p+q)/2+dy, q+shift], .11, zinc, 5)


# The original tabletop sits at zero. Its castors stopped short of the walkway.
for x in (-5.5, 5.5):
    box(x, -7.52, 0, 2.85, 2.12, 6.2, black)
    box(x, -8.78, 0, 3.12, .44, 6.55, steel)
for x in (-5.1, -3.1, .34, 4.9):
    wire((x, -.2, -3.52), (x+.8, -5.8, -3.24), rng(1.7, 3), .05)
# Rear edge of mezzanine, face of riser and service hatches
box(0, -10.02, 9.5, 60, 2, 29, cement, 'Stone')
box(0, -18.9, 8, 58, 16.4, 29, cement, 'Stone')
railing((-29.8, -9, 23.8), (29.8, -9, 23.8), 11)
for x in (-20, 0, 20):
    box(x, -19, 22.75, 15, 14, .55, black)
    for i in range(29):
        box(x, -25.9+i*.47, 23.09, 14.6, .395, .26, steel)
    for k in (-1, 1):
        box(x+7.5*k, -19, 23.2, .5, 14, .5, zinc)
    box(x, -11.65, 23.7, 5.6, .28, .52, black)
    box(x, -11.78, 23.92, 5.3, .15, .26, 0xffc28a, 'Amber')

for sign in (-1, 1):
    zone = 'West stairs' if sign < 0 else 'East stairs'
    x = sign*37
    box(x, -10.02, 2.5, 14, 2, 15, cement, 'Stone')
    railing((sign*30, -9, -5), (sign*44, -9, -5), 3)
    railing((sign*44, -9, -5), (sign*44, -9, 10), 3)
    railing((sign*30, -9, 10), (sign*30, -9, 23.8), 3)
    for i in range(18):
        z = 10 + (i+.5)*28/18
        y = -9.5-i
        box(x, y-.5, z, 14, 1, 28/18, steel)
        box(x, y, z+.698, 14, .13, .22, safety)
        for side in (-1, 1):
            box(x+side*6.38, y+.067, z+.08, .68, .065, .29, 0xff6026, 'Amber')
    for edge in (sign*30.25, sign*43.75):
        railing((edge, -9, 10), (edge, -27, 38), 7)
        tube((edge, -10.35, 10), (edge, -28.35, 38), .62, black, 4)
    # Light boxes bolted to the head of each stair.
    box(sign*44.6, 3.2, 1, .7, 11.84, 8.82, black)
    box(sign*44.22, 3.2, 1, .1, 11.3, 8.24, zinc)
    for dz in (-3.81, 3.81):
        box(sign*44.65, 10.1, 1+dz, .24, 23, .25, zinc)
    box(sign*43.8, 9.16, 1, 2.45, .35, 9.37, black)
    box(sign*43.33, 8.92, 1, .68, .15, 8.7, 0xffc48a, 'Amber')
    # Steam mains behind the rail, bands and drain valves.
    for i, size in enumerate((.92, .52, .33)):
        x = sign*(45.8+i*1.35)
        tube((x, -27, 15.96), (x, 30, 15.96), size, oxide if i == 0 else zinc, 14)
        for y in range(-23, 30, 6):
            tube((x, y, 15.96), (x, y+.38, 15.96), size+.16, black, 14)
            tube((x, y+.38, 15.96), (x, y+.48, 15.96), size+.08, zinc, 14)
    wire((sign*44, 17, -4), (sign*41, 15, 32), 5, .15)
    wire((sign*44, 17, -4), (sign*41, 15, 32), 7.3, .09)
    box(sign*37, 12.5, 8, 10, .45, .84, black)
    box(sign*37, 12.18, 8, 9.65, .25, .6, 0xff994d, 'Amber')
    for offset in (-4, 4):
        tube((sign*37+offset, 12.6, 8), (sign*37+offset, 30, 8), .05)
    # Perimeter of the pit behind the original barrier.
    for y in (16, 17.6, 18.8):
        tube((sign*45, y, -28), (sign*45, y, 117), .54, oxide if y == 16 else steel)
    for x in (sign*36, sign*47):
        box(x, 3.5, -26.8, 2.7, 61, 2.7, cement, 'Stone')
        for s in (-1, 1):
            box(x+s*1.28, 4, -25.4, .22, 60, .27, steel)
        box(x, 3, -25.34, .18, 9, .18, 0xff3d1a, 'Ruby')
    for i in range(3):
        x = sign*(39+i*1.6)
        tube((x, -24, -23), (x, 30, -23), .58, black if i else oxide, 12)
        for y in range(-23, 30, 7):
            tube((x, y, -23), (x, y+.36, -23), .68, zinc, 12)

zone = 'Turbine floor'
box(0, -27.55, 45, 100, 1.1, 150, cement, 'Floor')
box(0, 34.8, 45, 100, 1.55, 150, black, 'Stone')
box(0, 3, 119.45, 71.8, 62, 1, cement, 'Stone')
for sign in (-1, 1):
    box(sign*47.92, 3, 119.45, 4.16, 62, 1, cement, 'Stone')
    box(sign*40.85, 13.45, 119.45, 10.1, 41.1, 1, cement, 'Stone')
for z in range(-22, 120, 6):
    box(0, 33.25, z, 98, 1.3, .8, steel)
    box(0, 32.6, z, 98, .16, 1.4, zinc)
for x in (-21, -19, 19, 21):
    tube((x, 31.7, -29), (x, 31.7, 119), .54, oxide, 12)
for z in (-12, 12, 36, 60, 84, 108):
    truss((-48, 27.5, z), (48, 27.5, z), 18, 4.3)
    for x in (-32, 32):
        box(x, 29.7, z, 1.95, 4.5, 2.5, black)
for sign in (-1, 1):
    zone = 'West hall' if sign < 0 else 'East hall'
    x = sign*49.6
    # Cut through both walls. Each sheet of wired glass is a single
    # transparent surface, with a proper reveal and a sill on either side.
    edge = -30
    for z in range(-17, 119, 24):
        width = 16 if z == 7 else 14
        left = z - width/2
        box(x, 3, (left+edge)/2, 1, 62, left-edge, cement, 'Stone')
        edge = z + width/2
        box(x, 29, z, 1, 10, width, cement, 'Stone')

        def window(bottom, top):
            h, y = top-bottom, (bottom+top)/2
            # Reversed winding is accepted for the west side by the
            # two-sided glazing shader.
            glass = [(x-sign*.51, yy, t) for yy in (bottom, top) for t in (left, edge)]
            geometry(glass, [(0,2,3,1)], 0xb9d8ff, 'Window')
            for dz in range(0, width+1, 2):
                size = .32 if dz in (0,width,width/2) else .096
                box(x-sign*.63, y, left+dz, .35, h, size, black)
            rows = round(h/3)
            for i in range(rows+1):
                box(x-sign*.65, bottom+h*i/rows, z, .37, .1 if i%4 else .24, width+.24, steel)
            box(x-sign*.55, bottom-.22, z, 2.45, .54, width+1, cement, 'Stone')
            box(x-sign*.88, bottom+.096, z, 1.77, .12, width+.7, oxide)

        window(-7 if z == 7 else -2, 24)
        if sign == -1 and z == 79:
            # Service entrance under the west balcony, to the right as
            # you face the decks. Keep the high steel window overhead.
            box(x, -6.25, z, 1, 8.5, width, cement, 'Stone')
            for side in (-1, 1):
                box(x, -19.25, z+side*6, 1, 17.5, 2, cement, 'Stone')
                box(x+.46, -18.77, z+side*5, .76, 16.56, .47, black)
                box(x+.86, -18.77, z+side*5, .07, 16.56, .22, zinc)
                box(x+.96, -18.1, z+side*5, .09, 1.16, .23, 0xFFD58D, 'Amber')
            box(x+.46, -10.43, z, .81, .64, 10.46, black)
            box(x+.9, -10.74, z, .55, .28, 8.05, 0xffc777, 'Amber')
        elif z in (55,79,103):
            box(x, -6.75, z, 1, 9.5, width, cement, 'Stone')
            window(-21.7, -11.5)
            box(x, -24.85, z, 1, 6.3, width, cement, 'Stone')
        elif z == 7:
            box(x, -17.5, z, 1, 21, width, cement, 'Stone')
        else:
            box(x, -15, z, 1, 26, width, cement, 'Stone')
            box(x-sign*.94, -15.6, z, .6, 15, 14, black)
            for i in range(19):
                box(x-sign*1.49, -22+i*.73, z, .65, .39, 13.8, steel)
            box(x-sign*1.8, -6.5, z, .72, .29, 10, 0xff511e, 'Ruby')
    box(x, 3, (edge+120)/2, 1, 62, 120-edge, cement, 'Stone')
    for z in range(-29, 120, 24):
        box(sign*47.75, 3, z, 3.6, 62, 3.7, cement, 'Stone')
        for y in (-7, 26):
            box(sign*47.3, y, z, 5, 1.1, 4.8, steel)
    # Balcony around the high bay and its supporting riveted columns.
    box(sign*40.7, -9.35, 80, 16.8, 1.15, 77, cement, 'Stone')
    railing((sign*32.5, -8.77, 42), (sign*32.5, -8.77, 118), 15)
    railing((sign*32.5, -8.77, 42), (sign*48, -8.77, 42), 3)
    for z in (48, 72, 96):
        x = sign*33
        box(x, .8, z, 3, 56, 3.8, cement, 'Stone')
        box(x, -25, z, 4.2, 4, 5.1, black)
        box(x, -22.91, z, 4.28, .34, 5.2, safety)
        for y in (-10, 26.8):
            box(x, y, z, 5.36, 1.4, 5.36, steel)
            for dz in (-1.9, 1.9):
                tube((x, y, z+dz), (x-sign*2.92, y, z+dz), .2, zinc, 6)
        for dz in (-1.95, 1.95):
            box(x-sign*1.45, 0, z+dz, .39, 54, .39, black)
        box(x-sign*1.67, -16.5, z, .25, 8.7, 1, black)
        for dz in (-.26, .26):
            box(x-sign*1.85, -16.5, z+dz, .2, 8.5, .16, 0xff5736, 'Ruby')
        # Carry the upper loom along the window side, behind anyone
        # watching the floor. Keep the top rail clear for their elbows.
        for y in (12.8, 13.9):
            anchor = (sign*43.5, y, z)
            tube((x+1.5*sign,y,z), anchor, .122, steel)
            tube((sign*43.5,y-.19,z),(sign*43.5,y+.19,z),.178,zinc)
            wire(anchor, (sign*43.5, y, z+24), rng(1.6, 2.4), .08)
        for dx in (5, 7):
            tube((x+sign*dx, -10.6, z-6), (x+sign*dx, -10.6, z+18), .52, oxide)
        box(sign*41, -11.5, z+8, 8, .26, .31, 0xffc678, 'Amber')

# Junction boxes, conduits, lockers and fire cabinets along the lower gallery.
for sign in (-1, 1):
    zone = 'West services' if sign < 0 else 'East services'
    for z in (44, 68, 92):
        for j in range(3):
            level = -10.22 if sign < 0 else -11.8
            tube((sign*(45.8+.33*j), level, z-1), (sign*(45.8+.33*j), level, z+22.9), .128, zinc)
        for k in range(4):
            t = z+.67+k*1.78
            box(sign*47.18, -21.2, t, 2.98, 11.6, 1.74, steel if k!=1 else oxide)
            box(sign*45.62, -21.2, t, .19, 11.37, 1.59, black if k!=1 else oxide)
            for i in range(5):
                box(sign*45.5, -16.3-i*.24, t, .09, .11, 1.14, steel)
            box(sign*45.4, -20.6, t+.48, .3, .76, .13, zinc)
            box(sign*45.48, -18.3, t, .12, .48, .94, 0xD6BCA3)
        tube((sign*46, -23.6, z+18), (sign*46, -10.2, z+18), .23, oxide)
        box(sign*46.17, -17.7, z+18, 1.64, 4.7, 3.8, oxide)
        box(sign*45.29, -17.69, z+18, .16, 3.47, 2.8, black)
        for i in range(3):
            box(sign*45.18, -16.8-i*.81, z+18, .23, .26, 1.8, 0xffe6d3, 'Amber')
    for x in (11, 14, 25, 28):
        tube((sign*x, -26.95, 23.88), (sign*x, -10.44, 23.88), .17, zinc)
        for y in (-25, -19, -13):
            box(sign*x, y, 23.39, .87, .4, 1.34, black)
    for x in (10, 25):
        box(sign*x, -17.4, 23.74, 3.28, 4.3, 1.35, oxide if x == 10 else steel)
        box(sign*x, -16.6, 24.44, 2.64, .79, .16, black)
        for i in range(3):
            box(sign*x+.55*i-.58, -16.6, 24.54, .24, .38, .11, 0xff5711, 'Ruby')
    for z in (50, 74):
        wire((sign*31, -8, z), (sign*37, -10, z+20), 2.1, .15)
        wire((sign*31, -8, z), (sign*37, -10, z+20), 2.72, .07)

# The rear riser is five treads high on all three open edges. Keep in sync
# with podiumHeight() in path.ts. Rubber flooring and worn aluminium noses.
zone = 'Podium'
for step in range(5):
    extra = 1.15*(4-step)
    y = -26+step
    width = 18+extra*2
    depth = 9+extra
    box(0, y-.5, 26+depth/2, width, 1, depth, 0x262329)
    box(0, y-.12, 35+extra, width, .15, .16, zinc)
    for sign in (-1, 1):
        box(sign*width/2, y-.12, 26+depth/2, .15, .15, depth, zinc)
        box(sign*(width/2-.65), y-.58, 35.05+extra, .92, .18, .16, 0xFF5C1F, 'Amber')
        box(sign*(width/2+.03), y-.57, 27.1, .12, .17, .91, 0xFF6025, 'Amber')
    for j in range(3):
        box(0, y+.018, 34.8+extra-j*.14, width, .032, .044, black)
for j in range(12):
    box(j*1.5-8.25, -21.962, 30, 1.47, .07, 8, 0x45444A if j%3 else 0x38383c)
for x in (-8.5, 8.5):
    tube((x,-21.9,26.24),(x,-14.5,26.24),.135,zinc)
    box(x,-21.91,26.24,.68,.12,.68,black)
    tube((x,-17.5,26.24),(x,-16.3,26.24),.142,safety)
tube((-8.5,-14.5,26.24),(8.5,-14.5,26.24),.163,zinc)
tube((-8.5,-18.5,26.24),(8.5,-18.5,26.24),.11,steel)

# Exactly four units. Barrels and their pan yokes get different rotations
# from the same world direction that drives the volumetric lighting.
zone = 'Fly system'
for z in (53, 93):
    truss((-31, 16, z), (31, 16, z), 14)
    for x in (-26, -8, 8, 26):
        tube((x, 18, z), (x, 33, z), .079, black)
    wire((-31, 19, z), (0, 17, z), 4.5, .15)
    wire((0, 17, z), (31, 19, z), 5.2, .15)
    for sign in (-1, 1):
        wire((sign*24, 16.9, z), (sign*24, 26, z+13), rng(3, 7), .11)
for x in (-27, 27):
    truss((x, 17, 40), (x, 17, 110), 16)
for i, (x, z) in enumerate(((-19,53),(19,53),(-12,93),(12,93))):
    zone = 'Fly system'
    box(x, 15.55, z, 3.8, .87, 2.64, black)
    for j in (-1,1):
        box(x+j*1.12,16,z,.24,.8,2.1,zinc)
    wire((x+1.84,15.65,z), (x+3.1,16.58,z), 1.22, .102)
    zone = 'Yoke'+str(i)
    tube((x,15.32,z),(x,14.61,z),1.25,0x15161a,16)
    box(x,14.48,z,3.54,.48,1.53,black)
    for j in (-1,1):
        box(x+1.57*j,13.43,z,.47,2.45,1.55,0x252528)
        tube((x+j*1.23,12.35,z),(x+j*1.82,12.35,z),.79,black,16)
        tube((x+j*1.82,12.35,z),(x+j*1.87,12.35,z),.48,steel,12)
        for k in range(5):
            box(x+j*1.814,13.85-k*.14,z,.05,.06,.87,0x101017)
    zone = 'Head'+str(i)
    tube((x,13.78,z),(x,13.23,z),.97,steel,16,end_radius=1.28)
    tube((x,13.23,z),(x,11.38,z),1.28,black,16)
    for k in range(4):
        tube((x,13.34-k*.22,z),(x,13.25-k*.22,z),1.308,0x161419,16)
    tube((x,11.38,z),(x,10.96,z),1.29,steel,16,end_radius=1.06)
    tube((x,10.96,z),(x,10.74,z),1.06,black,16)
    tube((x,10.74,z),(x,10.62,z),.85,0xffe6d3,24,'Lens',.79)

# The backline is a folded, heavy black stage drape, suspended cable
# bundles and an exposed strip of the turbine building on either side.
zone = 'Backline'
for x in range(-28, 29):
    offset = .72*sin(x*2.39)+.23*sin(x*.93)
    tube((x, -23.8, 114+offset), (x*.93,19,114), .851, 0x1D1D23, 7)
for x in (-32,32):
    truss((x,-24,113),(x+.15,16,113),10)
    for i in range(5):
        wire((x*.26,17+i*.4,112+i*.25),(x,17,112),rng(3,14),.13)
    for k in range(8):
        tube((x+k*.5,-25,117),(x+k*.5,30,117),.28,oxide if k==1 else steel)
tube((-32,18,114),(32,18,114),.34,zinc)

zone = 'Lighting bars'
for side in (-1, 1):
    # Strip lights recessed between the folds of the upstage curtain.
    # Split into replaceable 1.2 m sections with a channel and end caps.
    for dx in (1.42, 4.31, 7.2, 10.09, 12.98, 15.87, 24.9, 27.79):
        x = side*dx
        box(x,-3,111.42,.51,33.2,.53,black)
        for i in range(3):
            y=-13.6+i*10.4
            box(x,y,111.09,.38,10.06,.22,steel)
            box(x,y,110.948,.256,9.78,.075,0xffeee0,'Batten')
            for s in (-1,1):
                box(x,y+s*4.86,110.913,.44,.21,.23,black)
        tube((x,13.4,111.42),(x,18,114),.094,zinc)
    # Suspended linear luminaires, hung between the two side trusses.
    for i in range(4):
        z=45.4+i*17.9
        for dx in (5.7,23.5):
            tube((side*dx,17.2,z),(side*dx,28.6,z),.052,zinc,5)
        box(14.6*side,17.08,z,19.1,.69,.65,black)
        for dx in (10,19.2):
            box(dx*side,16.75,z-.34,8.86,.19,.16,0xfffdfe,'Batten')
            box(dx*side,16.682,z,8.86,.12,.58,0xfffdfe,'Batten')
        # A low mounting on the aisle wall silhouettes the gallery.
        x=45.99*side
        box(x,-3.3,z+6,.58,10.7,.74,black)
        for dz in (-.18,.18):
            tube((x-.31*side,-8.19,z+6+dz),(x-.31*side,1.58,z+6+dz),.107,0xffbc88,6,'Batten')

# Bass horns, twin low-mid cabinets and splayed split Axhead waveguides
# modelled after Funktion-One's F221 / DS15 / DS210 Dance Stack.
purple = 0x392859
dark = 0x100D19
aluminium = 0xD5D4D8
horn = 0xFCFAF7


def flare(x,y,z,w,h,depth,throat_w,throat_h,paint,ty=0):
    # Omit the mouth and point all four faces inward. View toward +Z.
    verts = [(x+dx*width*.5, y+lift+dy*height*.5, pz)
             for width,height,pz,lift in ((w,h,z,0),(throat_w,throat_h,z+depth,ty))
             for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    geometry(verts, [(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)], paint,'Horn')
    box(x,y+ty,z+depth+.04,throat_w,throat_h,.12,dark,'Horn')


def cab(x,y,z,w,h,d,paint=purple):
    box(x,y,z+d-.17,w,h,.34,paint,'Horn')
    for j in (-1,1):
        box(x+j*(w/2-.09),y,z+d/2,.18,h,d,paint,'Horn')
        box(x,y+j*(h/2-.095),z+d/2,w-.36,.19,d,paint,'Horn')
        for side in (-1,1):
            tube((x+j*(w/2-.097),y+side*(h/2-.26),z),
                 (x+j*(w/2-.097),y+side*(h/2-.26),z-.06),.067,zinc,6,'Horn')
        # Recessed transport handles with a silver crossbar.
        box(x+j*(w/2+.01),y,z+d*.58,.05,1.13,1.87,dark,'Horn')
        tube((x+j*(w/2+.05),y,z+d*.58-.85),(x+j*(w/2+.05),y,z+d*.58+.85),.11,steel,7,'Horn')


def axhead(x,y,z):
    # Two opposed pyramidal facets with a pronounced horizontal knife edge.
    verts = [(x+dx*w,y+dy*h,z+dz) for w,h,dz in ((2.46,.06,0),(1.24,.83,.98),(.94,.72,1.82))
             for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))]
    faces = [(3,2,1,0)]+[(s+i,s+(i+1)%4,s+4+(i+1)%4,s+4+i) for s in (0,4) for i in range(4)]
    geometry(verts,faces,aluminium,'Horn')


def stamp():
    # Cast lettering above the low-mid horn. Make one small relief from
    # Blender's built-in font so the browser needs no extra image or font.
    font = bpy.data.curves.new('Stamp', 'FONT')
    font.body = 'FUNKTION-ONE'
    font.align_x, font.align_y = 'CENTER','CENTER'
    font.space_character = 1.33
    font.shear = .32
    font.extrude = .031
    font.resolution_u = 3
    obj = bpy.data.objects.new('Stamp',font)
    bpy.context.collection.objects.link(obj)
    graph = bpy.context.evaluated_depsgraph_get()
    data = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    data.calc_loop_triangles()
    dx,dy,_ = obj.dimensions
    vertices = [(-v.co.x*7.61/dx,v.co.y*.34/dy,-v.co.z) for v in data.vertices]
    faces = [tuple(f.vertices) for f in data.loop_triangles]
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(font)
    bpy.data.meshes.remove(data)
    return vertices,faces


stamp_verts, stamp_faces = stamp()
for sign in (-1,1):
    zone = 'Dance Stack L' if sign<0 else 'Dance Stack R'
    x = sign*21.35
    for row in range(2):
        y = -20.95+5.51*row
        cab(x,y,96.32,16.45,5.46,8.36)
        flare(x,y,96.35,16.11,5.11,7.66,6.66,4.87,0x39285B)
        box(x,y,100.45,.17,5.16,7.88,purple,'Horn')
        for j in (-1,1):
            box(x+j*3.59,y,100.47,.26,5.16,7.91,purple,'Horn')
            box(x+j*5.58,y,98.33,3.91,5, .15,0x24182D,'Horn')
            box(x+j*2.35,y,99.14,2.48,.21,4.63,purple,'Horn')
            # The flanking grills reveal the edge of each bass driver
            # behind the two banks of three circular ports.
            tube((x+j*5.72,y,98.24),(x+j*5.72,y,98.14),1.85,dark,20,'Horn')
            tube((x+j*5.72,y,98.128),(x+j*5.72,y,98.03),1.53,0x493556,20,'Horn',1.31)
            tube((x+j*5.72,y,98.02),(x+j*5.72,y,97.86),.83,dark,16,'Horn',.67)
            for m in (-1,1):
                box(x+j*5.67,y+m*2.355,97.46,3.77,.16,2.15,purple,'Horn')
            for k in (-1,0,1):
                q = x+j*3.59
                tube((q,y+k*1.47,96.5),(q,y+k*1.47,96.38),.605,purple,16,'Horn')
                tube((q,y+k*1.47,96.37),(q,y+k*1.47,96.3),.454,0x08060c,16,'Horn')
    for row in range(2):
        y=-10.15+5.08*row
        cab(x,y,96.63,10.42,5.05,7.2)
        flare(x,y,96.61,10.05,4.66,5.63,3.05,3.37,aluminium)
        box(x,y,99.44,.106,4.01,5.39,aluminium,'Horn')
        for j in (-1,1):
            tube((x+j*.81,y,102.27),(x+j*.81,y,100.4),.51,zinc,10,'Horn',.42)
            tube((x+j*.81,y,100.4),(x+j*.81,y,100.1),.42,aluminium,10,'Horn',.19)
        box(x,y+1.99,96.93,9.87,.56,.78,horn,'Horn')
        geometry([(x+vx,y+1.99+vy,96.523+vz) for vx,vy,vz in stamp_verts],
                 stamp_faces,0x332D46,'Iron')
        for j in (-1,1):
            tube((x+j*4.68,y+1.99,96.53),(x+j*4.68,y+1.99,96.45),.073,steel,8,'Horn')
            box(x+j*4.96,y,96.68,.161,4.6,.263,aluminium,'Horn')
    # Rotate both top boxes away from one another around the front seam.
    for j in (-1,1):
        start = len(parts[zone, 'Horn'][0])
        a=x+j*3.296
        cab(a,.81,96.26,6.57,6.55,6.85)
        flare(a,-.08,96.21,6.15,4.35,3.63,2.3,1.4,horn)
        flare(a,2.98,96.21,5.45,1.42,3.76,.81,.62,aluminium)
        box(a,2.16,96.51,6.25,.25,.71,horn,'Horn')
        for k in (-1,1):
            box(a+k*2.91,2.95,96.53,.39,1.76,.65,horn,'Horn')
            box(a+k*3.085,.8,96.31,.154,6.06,.27,horn,'Horn')
            box(a,.8+k*3.009,96.31,6.27,.21,.27,horn,'Horn')
            for m in (-1,1):
                tube((a+k*3,.83+m*2.96,96.19),(a+k*3,.83+m*2.96,96.1),.072,zinc,8,'Horn')
        axhead(a,-.08,96.01)
        verts=parts[zone, 'Horn'][0]
        for k in range(start,len(verts)):
            px,nz,py = verts[k]
            dx,dz = px-x,-nz-96
            theta = j*.173
            verts[k]=(x+dx*cos(theta)-dz*sin(theta),-96-dz*cos(theta)-dx*sin(theta),py)
    for j in (-1,1):
        curve([(x+j*5.6,-21,103),(x+j*5.6,-12,104),(x+j*4,2.8,103),(x+j*3.8,13,99)],.095,black)
    for j in range(5):
        wire((sign*11.8,-18-j*.56,101.4),(sign*16,-12,102),3+rng(0,3),.087)

zone = 'Sound system'
box(0, -25.4, 107.5, 68, 3.2, 22.8, black)
box(0, -23.8, 107.5, 68.3, .24, 23, steel)
for i in range(-8, 9):
    box(i*3.94, -25.4, 96, 3.78, 2.81, .31, steel)
    box(i*3.94, -25.4, 95.82, 3.56, 2.44, .21, black)
    for j in (-1, 1):
        box(i*3.94+j*.92, -25.4, 95.7, 1.48, 1.85, .24, 0x12141a)
for sign in (-1,1):
    # Recessed patch panels with strain-relief collars in the end cheeks.
    box(sign*12, -16.3, 100, 2.8, 1.4, 3.1, black)
    box(sign*12,-15.58,100,2.52,.07,2.75,0x47454a)
    for t in (-1,1):
        for j in range(3):
            x=sign*12+t*.51
            z=100+(j-1)*.86
            tube((x,-15.56,z),(x,-15.47,z),.32,steel,12)
            tube((x,-15.47,z),(x,-15.44,z),.26,black,12)
            for i in range(3):
                a=pi*(i*2/3-.5)
                p=x+.125*cos(a)
                q=z+.125*sin(a)
                tube((p,-15.44,q),(p,-15.387,q),.043,zinc,6)

# Two direct-drive turntables, DJ mixer, patch bay and amplifier racks.
zone = 'Booth'
box(0, -20.22, 100.55, 23.8, 7.25, 6.4, steel)
box(0, -16.58, 100.5, 24.36, .34, 6.87, zinc)
for x in (-9, -4.5, 0, 4.5, 9):
    for i in range(6):
        y = -22.85+i*1.06
        box(x, y, 97.31, 4.37, .98, .27, black)
        box(x-1.6, y, 97.09, .69, .25, .21, 0xffac49, 'Amber')
        for dx in (.43, 1, 1.57):
            tube((x+dx, y, 97.17), (x+dx, y, 96.91), .18, zinc, 8)
        box(x-.38, y, 97.13, .97, .16, .12, 0xadff94, 'Signal')
sys.path.insert(0, str(Path(__file__).parent))
from turntable import player, record, tonearm, vinyl

# Both decks face the DJ. Keep the two 452 x 352 mm faceplates clear
# of the Xone at the same scale as the channel strips.
def at_deck(x, side):
    global zone
    unit = .0155
    def point(p):
        return x+(p[0]-226)*unit, -15.485+p[1]*unit, 100.3+(p[2]-176)*unit
    def case(u,y,z,w,h,d,color,plate=False,led=False):
        box(*point((u,y,z)),w*unit,h*unit,d*unit,color,'Deck' if plate else 'Signal' if led else 'Iron')
    def part(a,b,r,color,n,r2=None,led=False):
        tube(point(a),point(b),unit*r,color,n,'Signal' if led else 'Iron',unit*r2 if r2 else None)
    # Both arms have to reach the run-out separately. The three
    # interchangeable pressings share one lathe profile in templeDeck.ts.
    player(case,part,fixed_arm=False)
    record(part,None)
    zone = 'Booth stylus' + ('L' if side<0 else 'R')
    tonearm(part)
    zone = 'Booth'

for sign in (-1, 1):
    at_deck(sign*6.28,sign)
    # Clamp lamps with an articulated neck. Keep them out of the line
    # of sight to the tonearm, platter and speed selector when leaning in.
    x=sign*10.46
    tube((x,-16.47,102.91),(x,-16.24,102.91),.45,black,20)
    tube((x,-16.24,102.91),(x,-15.94,102.91),.22,steel,14)
    curve([(x,-15.96,102.91),(x,-13.7,102.91),(x,-13.21,102.79),
           (x,-12.86,102.42),(x,-12.71,101.95),(x,-12.71,101.24)],.084,zinc,9)
    tube((x,-12.71,101.26),(x,-12.99,101.19),.16,steel,14)
    p=(x-sign*.32,-13.46,101.15)
    tube((x,-12.98,101.19),p,.253,black,18,end_radius=.51)
    tube(p,(x-sign*.35,-13.51,101.15),.468,0xffe4bd,18,'Amber')

# Keep the thin panels out of the cabinet bevel.
from console import console, crossfader
zone = 'Booth Xone96'
bar = console(box,tube,geometry)
zone = 'Booth fader'
crossfader(bar)
zone = 'Booth details'
ivory = 0xD5D1B6
for sign in (-1,1):
    x = sign*6.28
    # Signal and earth leads run out of the back of the cases.
    for i,color in enumerate((oxide,ivory,black)):
        a = x+sign*(-1+i*.36)
        end = sign*(.48+i*.34)
        for k in (a,end):
            tube((k,-15.72,97.61),(k,-15.72,97.08),.1,color,8)
        wire((a,-15.72,97.08),(end,-15.72,97.08),.59+i*.146,.047)

# Valves and couplings on the steam risers. Flaked paint on the cast hand wheels.
for sign in (-1, 1):
    zone = 'West stairs' if sign < 0 else 'East stairs'
    for y in (1, -17):
        tube((sign*46, y, 15.96), (sign*44.08, y, 15.96), .32, zinc, 10)
        rim = [(sign*44.18, y+1.14*sin(i*pi/10), 15.96+1.14*cos(i*pi/10)) for i in range(21)]
        curve(rim, .084, oxide)
        for i in range(0, 20, 4):
            tube((sign*44.18, y, 15.96), rim[i], .074, oxide, 6)

# Daylight openings look into two different service streets.
# Sliding acoustic doors close in sequence. The corridor and leaves are
# independent meshes so you can still look back from either entrance.
zone = 'Passage'
box(-61.6, -27.32, 79, 25.2, .74, 11.2, steel)
box(-61.8, -9.98, 79, 25.2, .91, 11.2, steel)
for side in (-1, 1):
    a = 79 + side*5
    box(-61.8, -18.75, a+side*.36, 25.2, 16.65, .72, 0x5F5448)
    for level in (-26.5, -12):
        box(-61.8, level, a-side*.08, 24.9, .91, .21, black)
    box(-61.8, -25.91, a-side*.08, 24.9, .073, .23, 0xffaf52, 'Amber')
    for i in range(10):
        box(-50.9-i*2.39, -18.71, a-side*.06, .12, 16.2, .16, 0x302a2b)
    for offset in (.24, .69, 1.11):
        tube((-50, -11.12, a-side*offset), (-74, -11.12, a-side*offset), .156, zinc)
for x in (-51, -72.7):
    box(x, -26.92, 79, 1.3, .11, 9.95, zinc)
    for side in (-1, 1):
        box(x, -18.71, 79+side*4.82, 1.18, 16.42, .37, black)
    box(x, -10.95, 79, 1.18, .99, 10, black)
for x in (-56.4, -66.5):
    box(x, -10.71, 79, 1.58, .48, 6.7, black)
    box(x, -10.98, 79, .76, .12, 6.12, 0xFFD898, 'Amber')
for index, x in enumerate((-51, -72.7)):
    for side in (-1, 1):
        zone = 'Baffle%d%s' % (index, 'A' if side < 0 else 'B')
        z = 79+side*2.47
        box(x, -19, z, .42, 16.16, 4.95, 0x443f3d)
        for a in (-1, 1):
            box(x+a*.24, -23.6, z, .07, 5.86, 4.7, steel)
            box(x+a*.23, -18.85, z-side*2.21, .22, 15.91, .26, black)
            box(x+a*.23, -15.36, z-side*1.41, .14, 6.38, .48, black)
            box(x+a*.31, -15.36, z-side*1.41, .048, 5.94, .22, 0xffdda7, 'Amber')
            for i in range(6):
                box(x+a*.34, -12.56-i*1.13, z-side*1.41, .03, .07, .3, black)

from alley import build_alley
for sign in (-1, 1):
    zone = 'West street' if sign < 0 else 'East street'
    build_alley(sign, box, tube, curve)

from washroom import build_washroom
zone = 'Washroom'
build_washroom(geometry, box, tube, curve)


# Build split normals and trace short ambient occlusion rays over the whole scene.
verts, polys = [], []
for (label, finish), (points, faces, _) in parts.items():
    if finish in ('Stone', 'Iron', 'Floor', 'Horn'):
        base = len(verts)
        polys.extend(tuple(base+v for v in face) for face in faces)
        verts.extend(points)
tree = BVHTree.FromPolygons(verts, polys)
directions = [Vector((cos(i*2.39996)*math.sqrt(1-z*z), sin(i*2.39996)*math.sqrt(1-z*z), z))
              for i in range(20) for z in [(i+.5)/10-1]]
for (label, finish), (points, faces, paints) in parts.items():
    mesh = bpy.data.meshes.new(label + ' ' + finish)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(obj)
    mat = bpy.data.materials.get(finish)
    if not mat:
        mat = bpy.data.materials.new(finish)
        mat.use_nodes = True
        colors = mat.node_tree.nodes.new('ShaderNodeVertexColor')
        colors.layer_name = 'Paint'
        shader = mat.node_tree.nodes.get('Principled BSDF')
        mat.node_tree.links.new(colors.outputs[0], shader.inputs['Base Color'])
    mesh.materials.append(mat)
    layer = mesh.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='CORNER')
    for poly, paint in zip(mesh.polygons, paints):
        rgb = [(v/255)**2.2 for v in (paint >> 16, (paint >> 8) & 255, paint & 255)]
        n = poly.normal
        rays = [d for d in directions if n.dot(d) > .05]
        for j in poly.loop_indices:
            shade = 1
            if finish in ('Iron', 'Stone', 'Horn'):
                p = mesh.vertices[mesh.loops[j].vertex_index].co.lerp(poly.center, .08) + n*.025
                for d in rays:
                    distance = tree.ray_cast(p, d, 4)[3]
                    if distance is not None:
                        shade -= .09 * (1-distance/4)
            layer.data[j].color = (*[c*max(.18, shade) for c in rgb], 1)
    if finish == 'Horn' or (finish == 'Iron' and label in ('Sound system', 'Booth')):
        bevel = obj.modifiers.new('Rolled edges', 'BEVEL')
        bevel.width = .042
        bevel.segments = 1
        bevel.angle_limit = 1.1
        bevel.harden_normals = True

bpy.ops.wm.save_as_mainfile(filepath=str(dest.with_suffix('.blend')))
bpy.ops.export_scene.gltf(filepath=str(dest), export_apply=True, export_animations=False,
                         export_vertex_color='ACTIVE', export_materials='EXPORT')
