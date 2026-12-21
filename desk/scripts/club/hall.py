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
        tube((x, -27, 7), (x, 30, 7), size, oxide if i == 0 else zinc, 14)
        for y in range(-23, 30, 6):
            tube((x, y, 7), (x, y+.38, 7), size+.16, black, 14)
            tube((x, y+.38, 7), (x, y+.48, 7), size+.08, zinc, 14)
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
box(0, 3, 119.45, 100, 62, 1, cement, 'Stone')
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
    box(x, 3, 45, 1, 62, 150, cement, 'Stone')
    # Tall divided factory windows, alternating with blind bays.
    for z in range(-17, 119, 24):
        box(x-sign*.67, 11, z, .45, 26, 12.8, black)
        box(x-sign*.96, 11, z, .22, 25, 12, 0xb9d8ff, 'Window')
        for dz in range(-6, 7, 2):
            box(x-sign*1.14, 11, z+dz, .32, 25.8, .14 if dz else .36, black)
        for i in range(11):
            box(x-sign*1.2, -1.5+i*2.5, z, .34, .14 if i % 5 else .41, 12.4, black)
        box(x-sign*1.5, -2.05, z, 2.6, .66, 14, cement, 'Stone')
        if z > 15:
            box(x-sign*.94, -15.6, z, .6, 15, 14, black)
            for i in range(19):
                box(x-sign*1.49, -22+i*.73, z, .65, .39, 13.8, steel)
            box(x-sign*1.8, -6.5, z, .72, .29, 10, 0xff511e, 'Ruby')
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
        for y in (4, 5.1):
            wire((x, y, z), (x, y, z+22), rng(2.5, 4.8), .08)
        for dx in (5, 7):
            tube((x+sign*dx, -10.6, z-6), (x+sign*dx, -10.6, z+18), .52, oxide)
        box(sign*41, -11.5, z+8, 8, .26, .31, 0xffc678, 'Amber')

# Junction boxes, conduits, lockers and fire cabinets along the lower gallery.
for sign in (-1, 1):
    zone = 'West services' if sign < 0 else 'East services'
    for z in (44, 68, 92):
        for j in range(3):
            tube((sign*(45.8+.33*j), -11.8, z-1), (sign*(45.8+.33*j), -11.8, z+22.9), .128, zinc)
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
        wire((sign*31, -8, z), (sign*37, -10, z+20), 5, .15)
        wire((sign*31, -8, z), (sign*37, -10, z+20), 6.7, .07)

# A suspended wheel picks up the circular steelwork in the Berlin photograph.
zone = 'Fly system'
for z in (49, 73, 97):
    truss((-31, 16, z), (31, 16, z), 14)
    for x in (-24, -12, 0, 12, 24):
        tube((x, 18, z), (x, 33, z), .079, black)
        box(x, 15.2, z, 2.4, 1.4, 2, black)
        tube((x, 15, z), (x, 13.45, z), 1.03, steel, 12)
        tube((x, 13.45, z), (x, 13.26, z), .81, 0xffe6d3, 12, 'Pulse')
    wire((-31, 19, z), (0, 17, z), 4.5, .15)
    wire((0, 17, z), (31, 19, z), 5.2, .15)
    for sign in (-1, 1):
        wire((sign*24, 16.9, z), (sign*24, 26, z+13), rng(3, 7), .11)
for x in (-27, 27):
    truss((x, 17, 40), (x, 17, 110), 16)
for r, z in ((15.6, 112), (15.6, 113.8), (13.7, 112)):
    curve([(sin(i*pi/32)*r, -1+cos(i*pi/32)*r, z) for i in range(65)], .36, zinc)
for i in range(48):
    a = i*pi/24
    b = a + pi/24
    curve([(sin(a)*15.6, -1+cos(a)*15.6, 113.8),
           (sin(b)*13.7, -1+cos(b)*13.7, 112)], .12)
    if i % 12 != 11:
        tube((sin(a)*14.8, -1+cos(a)*14.8, 111.54),
             (sin(b)*14.8, -1+cos(b)*14.8, 111.54), .24, 0xff2e11, 6, 'Ruby')
    if i % 12 == 0:
        tube((sin(a)*15, -1+cos(a)*15, 112), (sin(a)*23, -1+cos(a)*23, 112), .36)
for x in (-13, -9, 9, 13):
    tube((x, 8, 112), (x, 33, 112), .11, black)
for x in range(-39, 40, 4):
    box(x, 1.5, 118, 1.2, 55, 1.8, black)
    if abs(x) > 16:
        box(x, -6, 116.9, .42, 33+8*cos(x), .4, 0xff8962, 'Pulse')

zone = 'Sound system'
box(0, -25.4, 107.5, 68, 3.2, 22.8, black)
box(0, -23.8, 107.5, 68.3, .24, 23, steel)
for i in range(-8, 9):
    box(i*3.94, -25.4, 96, 3.78, 2.81, .31, steel)
    box(i*3.94, -25.4, 95.82, 3.56, 2.44, .21, black)
    for j in (-1, 1):
        box(i*3.94+j*.92, -25.4, 95.7, 1.48, 1.85, .24, 0x12141a)
for sign in (-1, 1):
    for col in range(2):
        x = sign*(17.3+6.85*col)
        for row in range(4):
            y = -20.4+6.78*row
            box(x, y, 101, 6.78, 6.77, 8.2, steel)
            box(x, y, 96.85, 6.42, 6.42, .25, black)
            for dx in (-2.83, 2.83):
                for dy in (-2.83, 2.83):
                    tube((x+dx, y+dy, 96.78), (x+dx, y+dy, 96.43), .14, zinc, 6)
            if row < 3:
                for r, depth, paint in ((2.86, 96.67, zinc), (2.68, 96.50, 0x13121a),
                                        (2.32, 96.25, steel), (2.16, 96.18, black),
                                        (1.94, 96.11, 0x15141a), (.9, 96.02, black)):
                    tube((x, y, depth), (x, y, depth-.21), r, paint, 24,
                         end_radius=r*.91)
            else:
                for j in (-1, 1):
                    box(x, y+1.6*j, 96.6, 5.4, 2.43, .32, 0x13131d)
                    box(x, y+1.6*j, 96.41, 5.3, .16, .35, zinc)
    # Flown line array, shackles and tethers
    for j in range(7):
        box(sign*23, 5.5+j*1.65, 92+j*.28, 4.75, 1.58, 3.6, black)
        box(sign*23, 5.5+j*1.65, 90.15+j*.28, 4.26, 1.15, .12, steel)
        box(sign*23, 5.5+j*1.65, 90.04+j*.28, 3.72, .6, .13, black)
    for dx in (-1.9, 1.9):
        tube((sign*23+dx, 16, 94), (sign*23, 30, 94), .1, zinc)
    for j in range(5):
        wire((sign*(9+j*.63), -15, 99.1), (sign*16, -12, 97), 6+rng(0, 4), .087)
    box(sign*12, -16.3, 100, 2.8, 1.4, 3.1, black)
    box(sign*12, -15.53, 99.9, 2.5, .22, 2.2, 0xff6633, 'Ruby')

# Twin turntables, battle mixer, patch bay, amplifier racks and VU meters.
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
for sign in (-1, 1):
    x = sign*6.6
    box(x, -15.97, 100.2, 6.83, .91, 5.86, black)
    for r, y, paint in ((2.6, -15.53, steel), (2.52, -15.28, zinc), (2.43, -15.15, black),
                        (2.2, -15.11, 0x171820), (.88, -15.085, oxide), (.12, -15.04, zinc)):
        tube((x, y, 100), (x, y+.1, 100), r, paint, 40)
    tube((x+2.67, -15.6, 102.28), (x+2.67, -14.96, 102.28), .41, zinc)
    curve([(x+2.67, -14.9, 102.28), (x+2.52, -14.59, 100.34),
           (x+1.74, -14.89, 99)], .092, zinc)
    box(x-2.85, -15.41, 97.96, .41, .26, .41, 0x97ff86, 'Signal')
box(0, -15.83, 100.3, 5.86, 1.11, 5.89, black)
for i in range(9):
    x = (i-4)*.59
    for j in range(5):
        tube((x, -15.29, 98+j*.58), (x, -14.84, 98+j*.58), .18,
             zinc if j in (0, 3) else oxide if j == 2 else steel)
    box(x, -15.27, 101.94, .08, .03, 1.7, zinc)
    box(x, -15.13, 101.94+rng(-.79, .79), .42, .25, .31, steel)
    box(x, -15.17, 100.84, .36, .12, .17, 0xff5b23, 'Ruby')
for x in (-10, 10):
    curve([(x, -16.43, 102), (x, -13.1, 102), (x*.8, -12.56, 101)], .09, zinc)
    tube((x*.8, -12.56, 101), (x*.8, -13.2, 101), .43, black, 12, end_radius=.85)
    tube((x*.8, -13.19, 101), (x*.8, -13.31, 101), .75, 0xffe4bd, 12, 'Amber')

# Mixer legends, witness marks and a pair of well-used road cases. These
# live in one small batch so very thin parts do not limit the cabinet bevel.
zone = 'Booth details'
ivory = 0xD5D1B6
for sign in (-1, 1):
    x = sign*6.6
    # Riveted case returns and rear cable connectors.
    for side in (-1, 1):
        box(x+side*3.37, -15.48, 100.2, .09, .09, 5.86, zinc)
        for z in (97.5, 102.94):
            tube((x+side*3.16, -15.55, z), (x+side*3.16, -15.48, z), .08, zinc, 8)
    box(x, -15.48, 103.09, 6.84, .09, .09, zinc)
    for i, color in enumerate((oxide, ivory, black)):
        a = x-1+i*.36
        tube((a, -15.72, 103.11), (a, -15.72, 103.53), .115, color, 8)
        wire((a, -15.72, 103.53), (a*.43, -15.74, 103.5), 1.45+i*.36, .053)
    # Pitch slider, strobe illuminator, speed selector, tonearm and cartridge.
    box(x-2.85, -15.49, 100.57, .41, .07, 3.48, steel)
    box(x-2.85, -15.44, 100.57, .065, .04, 3.35, black)
    box(x-2.85, -15.33, 100.73, .49, .19, .23, zinc)
    for i in range(-8, 9):
        box(x-3.1, -15.44, 100.57+i*.198, .18 if i%4 == 0 else .086, .022, .026, ivory)
    for i in (-1, 1):
        tube((x+2.86+i*.17, -15.53, 97.9), (x+2.86+i*.17, -15.39, 97.9), .135, zinc, 10)
    tube((x+2.86, -15.53, 98.42), (x+2.86, -15.12, 98.42), .21, black)
    tube((x+2.86, -15.12, 98.42), (x+2.86, -15.08, 98.42), .14, 0xFF702E, 10, 'Ruby')
    tube((x+2.67, -14.91, 102.28), (x+2.68, -14.94, 102.85), .22, black, 10)
    box(x+1.74, -14.91, 99.03, .29, .16, .43, black)
    box(x+1.74, -14.94, 98.82, .18, .1, .14, safety)
    # Level meters at either edge of the mixer.
    for i in range(19):
        col = 0x72F866 if i < 13 else 0xFFBA30 if i < 16 else 0xFF2911
        box(sign*2.744, -15.25, 98+i*.25, .143, .075, .14, col, 'Signal')
for i in range(9):
    x = (i-4)*.59
    for j in range(5):
        z = 98+j*.58
        turn = sin(i*19+j*.73)*1.25
        tube((x, -14.83, z), (x+.155*sin(turn), -14.83, z+.155*cos(turn)), .026, ivory, 5)
    for j in range(11):
        box(x-.17, -15.25, 101.11+j*.166, .16 if j%5 == 0 else .08, .02, .025, ivory)
    box(x, -15.25, 97.64, .29, .04, .065, safety if i in (0, 8) else zinc)

# Valves and couplings on the steam risers. The wheel spokes echo the
# hanging steelwork, visible when turning away from the floor on the stairs.
for sign in (-1, 1):
    zone = 'West stairs' if sign < 0 else 'East stairs'
    for y in (1, -17):
        tube((sign*46, y, 7), (sign*44.08, y, 7), .32, zinc, 10)
        rim = [(sign*44.18, y+1.14*sin(i*pi/10), 7+1.14*cos(i*pi/10)) for i in range(21)]
        curve(rim, .084, oxide)
        for i in range(0, 20, 4):
            tube((sign*44.18, y, 7), rim[i], .074, oxide, 6)

# Build split normals and trace short ambient occlusion rays over the whole scene.
verts, polys = [], []
for (label, finish), (points, faces, _) in parts.items():
    if finish in ('Stone', 'Iron', 'Floor'):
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
            if finish in ('Iron', 'Stone'):
                p = mesh.vertices[mesh.loops[j].vertex_index].co.lerp(poly.center, .08) + n*.025
                for d in rays:
                    distance = tree.ray_cast(p, d, 4)[3]
                    if distance is not None:
                        shade -= .09 * (1-distance/4)
            layer.data[j].color = (*[c*max(.18, shade) for c in rgb], 1)
    if finish == 'Iron' and label in ('Sound system', 'Booth'):
        bevel = obj.modifiers.new('Rolled edges', 'BEVEL')
        bevel.width = .042
        bevel.segments = 1
        bevel.angle_limit = 1.1
        bevel.harden_normals = True

bpy.ops.wm.save_as_mainfile(filepath=str(dest.with_suffix('.blend')))
bpy.ops.export_scene.gltf(filepath=str(dest), export_apply=True, export_animations=False,
                         export_vertex_color='ACTIVE', export_materials='EXPORT')
