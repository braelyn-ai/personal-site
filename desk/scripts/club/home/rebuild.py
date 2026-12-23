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
    for s in (-1, 1):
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
                beam((s*44, h*.61, -163), (s*102, h, -163), 22, 16, iron)
                tube((s*102, h, -177), (s*102, h, -88), 11, steel, STEEL)
                tube((s*102, h, -184), (s*102, h, -176), 10, bright, STEEL, 6)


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


def jacket():
    # A machined fire ring and a broken-up outer land. Each cell has the
    # same twelve boundary vertices, with a round stud bore or a longer,
    # rounded rectangular water passage cut through it.
    cells = 36
    per_cell = tau/cells
    # Twelve points around a square, starting at its outside right corner.
    square = [(1, 1), (1, 1/3), (1, -1/3), (1, -1), (1/3, -1), (-1/3, -1),
              (-1, -1), (-1, -1/3), (-1, 1/3), (-1, 1), (-1/3, 1), (1/3, 1)]
    for i in range(cells):
        water = i % 2 == 1
        q = (i+.5)*per_cell
        axis = (chamber(q, 1, 0) - chamber(q, 0, 0)).normalized()
        tangent = axis.cross(Y)

        def edge(size, y):
            if not water:
                # The spacing along the curved land changes, but the
                # through-bolt drillings themselves stay circular.
                p = chamber(q, 18.5, y)
                return [p + (axis*v+tangent*u).normalized()*(size*12) for u, v in square]
            def point(u, v):
                s = size/(u**4 + v**4)**.25
                return chamber(q + u*s*per_cell*.5, 18.5 + 12.5*v*s, y)
            return [point(u, v) for u, v in square]

        border = [chamber(q + u*.5*per_cell, 18.5+12.5*v, 0) for u, v in square]
        aperture = .868 if water else .55
        lip = edge(aperture, 0)
        inside = edge(aperture-.09, -1.7)
        bottom = edge(aperture-.15, -29 if water else -19)
        band(lip, border, tint(0xb9a68b, .95+.06*cos(i*4.62)), CAST)
        band(inside, lip, 0xd7b98a if not water else 0x816345, SATIN)
        band(bottom, inside, oxide if not water else 0x473220, STEEL, True)
        mesh(bottom, [tuple(reversed(range(12)))], oil)
        if i in (4, 16, 24, 32):
            # Two locating dowels and two studs still in the casting.
            p = chamber(q, 18.5, 0)
            if i < 17:
                lathe(p, Y, [(-7, 6), (9, 6), (9, 4.5), (-4, 4.5)], alloy, STEEL, 10, False)
            else:
                tube(p-Y*7, p+Y*23, 4.7, iron_plate, STEEL)
                for k in range(4):
                    tube(p+Y*(14+2*k), p+Y*(15+2*k), 5, steel, SATIN, 9)
    def loop(r, y):
        return [chamber(i*tau/(cells*3), r, y) for i in range(cells*3)]
    for a, b, color, kind in [
        ((0,-79), (0,-5), 0x5e4934, OILED), ((0,-5), (0,0), 0x956a3e, STEEL),
        ((0,0), (2,0), alloy, SATIN), ((2,0), (3,0), oil, STEEL),
        ((3,0), (6,0), 0xae8755, OILED), ((31,0), (34,0), 0xbea680, OILED),
        ((34,0), (35,-2), casting, CAST)
    ]:
        band(loop(*a), loop(*b), color, kind, a[0]==b[0])
    # Bottom of the open chamber, visible through the gaps at the flanks.
    mesh(loop(0, -79), [tuple(reversed(range(cells*3)))], 0x35240f, OILED)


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


def ports(y):
    """Gasket face, recessed exhaust port and threaded manifold studs."""
    box(0, y, 122, 196, 74, 15, casting, CAST, 4)
    box(0, y, 130, 188, 69, 6, iron_plate, OILED, 2)
    # Pull the oval out to the corners of the mounting pad.
    angles = [i*tau/24 for i in range(24)]
    loops = []
    for z, w, h, square in [(132, 45, 32, True), (144, 45, 32, True),
                            (145, 43, 30, True), (145, 32, 24, False),
                            (143, 30, 22, False), (133.4, 28, 20, False)]:
        edge = []
        for a in angles:
            c, s = cos(a), sin(a)
            scale = 1/max(abs(c), abs(s)) if square else 1
            edge.append((-9+w*c*scale, y+h*s*scale, z))
        loops.append(edge)
    for i, (color, kind) in enumerate([(casting, CAST), (alloy, STEEL), (casting, CAST),
                                       (bronze, OILED), (0x4b3325, CAST)]):
        band(loops[i], loops[i+1], color, kind)
    mesh(loops[-1], [tuple(range(24))], 0x190f0b)
    for side in (-1, 1):
        x = -9+side*63
        box(x, y, 137, 36, 64, 15, casting, CAST, 2)
        for h in (-20, 20):
            p = V((x, y+h, 144))
            tube(p, p+Z*2, 8, oxide, STEEL, 10)
            length = 48 if side*h < 0 else 37
            tube(p, p+Z*length, 4.5, 0x685846, STEEL, 8)
            for k in range(7):
                tip = p+Z*(length-2*k)
                tube(tip-Z, tip, 4.9, alloy, SATIN, 8, 4.4, False)
        tube((x, y, 144), (x, y, 145), 6.5, oil, MATTE, 9)


def block():
    # Alternating cast aluminium housings and dark centre/rear irons.
    def shell(height, radius, count=54):
        return [chamber(i*tau/count, radius, height) for i in range(count)]
    for h in (0, -126):
        band(shell(h-2 if h==0 else h, 35, 108), shell(h-79, 35, 108), casting, CAST, True)
        for y in (h-6, h-74):
            band(shell(y+2, 35), shell(y, 38), alloy, STEEL)
            band(shell(y, 38), shell(y-3, 38), 0x958975, STEEL, True)
            band(shell(y-3, 38), shell(y-3, 35), iron_plate)
        band(shell(h-79, 35, 108), shell(h-81, 37, 108), oil)
        band(shell(h-81, 37, 108), shell(h-123, 37, 108), iron_plate, CAST, True)
        band(shell(h-123, 37, 108), shell(h-126, 35, 108), oxide)
        # Ribs and the cast bosses on either side of the water jacket.
        for side in (-1, 1):
            for j in range(-2, 3):
                q = j*.25 + (0 if side>0 else pi)
                p = chamber(q, 37, h-74)
                tube(p, p+Y*69, 6 if j%2 else 9, 0x968b79, CAST, 9)
                tube(p-Y*46, p-Y*6, 8, iron_plate, CAST, 8)
                if j%2 == 0:
                    tube(p+Y*68, p+Y*72, 7, alloy, STEEL, 6)
            for k in range(3):
                y = h-20-19*k
                box(side*154, y, 0, 10, 4, 69, casting, STEEL, 1.4)
            box(103*side, h-39, -106, 36, 70, 19, casting, CAST, 3)
            # Side ports recessed into the iron behind each rotor housing.
            box(0, h-102, side*126, 179, 42, 17, iron_plate, CAST, 4)
            for x in (-51, 51):
                box(x, h-102, side*135, 49, 27, 4, oil, STEEL, 2)
                box(x, h-102, side*137, 41, 22, 2, ink, MATTE)
            for x in (-86, 0, 86):
                tube((x, h-102, side*129), (x, h-102, side*140), 7, steel, STEEL, 6)
            tube((side*149, h-102, 0), (side*168, h-102, 0), 12, oxide, CAST, 10)
            tube((side*167, h-102, 0), (side*176, h-102, 0), 9, alloy, SATIN, 6)
        box(0, h-40, -125, 171, 75, 11, casting, CAST, 2)
        ports(h-40)
    back = shell(-252, 35, 108)
    mesh(back, [tuple(range(len(back)))], iron_plate, STEEL)
    lathe((0, -284, 0), Y, [(-15, 23), (0, 32), (3, 76), (10, 96), (32, 96)], iron_plate, STEEL, 24)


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
