"""Steel sash windows, timber roof, original masonry and the mezzanine."""
from mesh import *

mortar = 0xc3b7a3
wall = 0xddd2bb
green = 0x365450
oxide = 0x943e27
frame = 0x2d302f


def window(width, base, top, cols, rows, color=frame):
    # Local +Z points into the room. Open glass never blocks the sun.
    height = top-base
    centre = base+height/2
    for side in (-1, 1):
        box(side*width/2, centre, 0, .121, height+.1, .21, color, STEEL)
        box(0, centre+side*height/2, 0, width, .121, .21, color, STEEL)
    box(0, base-.06, .048, width+.24, .12, .43, mortar, SLAB, .016)
    for i in range(cols-1):
        w = .069 if i%3==2 else .032
        box(width*((i+1)/cols-.5), centre, .004, w, height, .07+w, color, STEEL)
    for i in range(rows-1):
        w = .061 if i==1 else .034
        box(0, base+(i+1)*height/rows, .005, width, w, .074+w, color, STEEL)
    panel(0, centre, -.039, width, height, 0xadc7df, GLASS)


def girder(a, b, span=.21, height=.28, paint=frame):
    bottom, top = V(a), V(b)
    beam(bottom, top, .036, height, paint)
    for side in (-1, 1):
        p = Y*side*(height/2-.012)
        beam(bottom+p, top+p, span, .024, paint)


def column(x, z):
    box(x, 3.68, z, .094, 7.36, .29, frame, STEEL)
    for s in (-1, 1):
        box(x, 3.68, z+s*.135, .245, 7.36, .04, frame, STEEL)
    for h in (.06, 6.84):
        box(x, h, z, .44, .092, .48, iron, STEEL, .009)
        for i in (-1,1):
            for j in (-1,1):
                tube((x+i*.168,h,z+j*.185),(x+i*.168,h+.084,z+j*.185),.024,steel,STEEL,6)


def daylight_wall(width, bays, h=7.6, sill=.96, top=6.96):
    w = width/bays
    for i in range(bays):
        x = w*(i+.5)-width/2
        with group(None, (x,0,0)):
            window(w-.45, sill, top, 6, 8)
            box(0, sill/2, -.09, w, sill, .24, mortar, BRICK)
            box(0, (top+h)/2, -.1, w, h-top, .29, wall, STUCCO)
            for s in (-1,1):
                box(s*(w-.225)*.5, (sill+top)/2, -.08, .225, top-sill, .28, mortar, BRICK)
            box(0, .1, .04, w, .2, .14, iron, STEEL)
        if i and sill < 3: column(x-w/2, .13)


def roof():
    # Saw-cut purlins and steel tension trusses span the original shed.
    box(0,7.63,-6.5,19.1,.19,13.2,0xa37952,TIMBER)
    for i in range(54):
        z = -.245*i
        box(0,7.534,z,18.96,.046,.02,walnut,TIMBER)
    for i in range(21):
        box((i-10)*.94,7.44,-6.5,.128,.203,13.12,0x96623e,TIMBER,.009)
    for i, z in enumerate((-.24,-4.33,-8.67,-12.84)):
        girder((-9.35,7.18,z),(9.35,7.18,z),.255,.32)
        if i==0: continue
        for sign in (-1,1):
            tube((sign*9.24,7.11,z),(sign*6.3,6.17,z),.037,iron,STEEL)
            tube((sign*6.3,6.17,z),(0,6.17,z),.036,frame,STEEL)
            for j in range(3):
                x = sign*2.1*(j+1)
                tube((x,6.17,z),(x,7.09,z),.026,iron,STEEL)
                beam((x,6.17,z),(x-sign*2.1,7.14,z),.072,.061,frame)
                box(x,6.18,z,.174,.162,.148,frame,STEEL,.015)
                tube((x,6.18,z-.084),(x,6.18,z+.084),.036,steel,STEEL,6)
            tube((sign*9.3,6.97,z),(sign*9.3,5.74,z),.068,graphite,STEEL)
        tube((0,6.16,z),(0,7.14,z),.032,iron,STEEL)
    # Existing sprinkler pipework with clamps and drop heads.
    for x in (-7.15,-3.22,.75,5.38):
        tube((x,6.94,-.1),(x,6.94,-13),.039,oxide,STEEL)
        for i in range(6):
            z = -i*2.1-1
            tube((x,7.49,z),(x,6.89,z),.012,steel)
            tube((x,6.94,z-.036),(x,6.94,z+.036),.052,steel,STEEL,10)
            tube((x,6.93,z),(x,6.76,z),.022,oxide)
            tube((x,6.76,z),(x,6.73,z),.018,brass,CHROME,8,.048)
    for z in (-2.82,-7.11,-11.27):
        for x in (-5.85,-.8,4.24):
            y = 5.79 if z != -2.82 else 5.53
            tube((x,7.49,z),(x,y+.2,z),.012,ink)
            lathe((x,y,z),Y,[(0,.335),(.04,.331),(.13,.21),(.16,.18),(.284,.117),(.308,.11),(.34,.078)],green,STEEL,22)
            ring((x,y,z),Y,.33,.014,frame,STEEL)
            tube((x,y-.005,z),(x,y+.01,z),.318,0xffdfaa,BULB,22)
            ball((x,y,z),(.11,.082,.11),0xffebbe,BULB)


def shutter():
    # Rolled-up sectional shutter between workshop and kitchen.
    for side in (-1, 1):
        x = -4.25 + 2.56*side
        box(x,1.58,-12.94,.18,3.16,.27,iron,STEEL,.012)
        box(x,1.58,-12.795,.071,3.16,.023,steel,STEEL)
        for i in range(10):
            tube((x,.22+i*.291,-12.79),(x,.22+i*.291,-12.758),.012,bright,STEEL,6)
        for j in range(3):
            box(x, .12+j*.208,-12.782,.142,.118,.038,0xffae25)
    tube((-6.96,2.992,-12.78),(-1.54,2.992,-12.78),.214,steel,STEEL,22)
    for i in range(6):
        box(-4.25,2.963-i*.094,-12.93,5.006,.095,.078,0x837f73,STEEL,.012)
        box(-4.25,2.929-i*.094,-12.874,5.032,.016,.026,alloy,STEEL)
    box(-4.25,2.419,-12.93,5.014,.054,.11,tyre,RUBBER)
    box(-1.375,1.28,-12.84,.186,.39,.173,0xe29b23,STEEL,.015)
    for j in (-1,1):
        tube((-1.37,1.28+j*.079,-12.8),(-1.37,1.28+j*.079,-12.735),.041,green if j>0 else red)
    for x in (-1.9,-6.61):
        box(x, .008,-12.97,.112,.014,.58,steel,STEEL)
    # The partition continues underneath the projecting bedroom.
    for x, w in ((-8.1,2.7),(-1.19,1.12)):
        box(x,1.62,-13.02,w,3.24,.19,0xb7aa94,BRICK)
    box(-4.25,3.151,-13.02,5.1,.26,.23,wall,STUCCO)
    box(-.72,3.83,-15.58,.22,7.66,5.39,wall,BRICK)
    column(-.67,-12.85)


def stairs():
    for i in range(20):
        y, z = (i+1)*.176, -5.42-(i+.5)*.294
        box(-8.46,y-.049,z,1.742,.098,.304,0xbe8250,TIMBER,.012)
        box(-8.5,y-.124,z,1.62,.052,.091,iron,STEEL)
        box(-8.46,y-.105,z+.105,1.54,.012,.014,0xffba57,BULB)
        if i%2==0:
            tube((-7.62,y-.09,z),(-7.62,y+.985,z),.015,iron,STEEL)
            box(-7.64,y-.055,z,.103,.08,.105,iron,STEEL)
    a, b = V((-7.62,.17,-5.56)), V((-7.62,3.69,-11.44))
    for j in range(1,6):
        tube(a+Y*(.172*j),b+Y*(.172*j),.005,graphite,STEEL,6)
    beam(a+Y*.977,b+Y*.977,.046,.047,ink)
    beam(a+Y*1.012,b+Y*1.012,.063,.034,oak,TIMBER)
    # The upper landing doubles as a narrow viewing gallery. Tension
    # rods leave the loading bay beneath it open all the way through.
    box(-6.746,3.427,-12.153,5.25,.186,1.709,oak,TIMBER,.012)
    box(-6.743,3.341,-11.338,5.276,.19,.093,iron,STEEL,.006)
    for x in (-7.62,-4.161):
        tube((x,3.318,-11.344),(x,7.36,-11.344),.021,iron,STEEL)
        tube((x,4.98,-11.344),(x,5.171,-11.344),.033,steel,STEEL,8)
    for a,b,n in ((V((-7.62,3.43,-11.344)),V((-4.161,3.43,-11.344)),5),
                  (V((-4.161,3.43,-11.344)),V((-4.161,3.43,-12.875)),2)):
        for i in range(1,n+1):
            p = a.lerp(b,i/n)
            tube(p,p+1.12*Y,.015,iron,STEEL)
        for i in range(1,6):
            p = (.08+i*.172)*Y
            tube(a+p,b+p,.006,graphite,STEEL,6)
        beam(a+Y*1.115,b+Y*1.115,.044,.047,ink)
        beam(a+Y*1.15,b+Y*1.15,.058,.063,oak,TIMBER)
    for i in range(3):
        x = -6.501+.888*i
        tube((x,3.323,-11.988),(x,3.299,-11.988),.072,ink,STEEL,14)
        tube((x,3.305,-11.988),(x,3.295,-11.988),.054,0xffd691,BULB,14)
    # Low slatted parts store below the open stair.
    for j in range(20):
        z = -6.08-.344*j
        h = min(3.12,.14+j*.204)
        box(-7.55,h/2,z,.06,h,.095,walnut,TIMBER,.006)

def stair_picture():
    with group('Mosaic',(-9.387,3.012,-7.72),pi/2):
        box(0,0,.026,1.187,1.68,.041,bright,PAINT)
        placard((0,0,.049),1.137,1.632,(16,710,608,874))
        for s in (-1,1):
            box(s*.581,0,.052,.026,1.68,.028,paper,PAINT,.004)
            box(0,s*.829,.052,1.157,.026,.028,paper,PAINT,.004)
        box(0,.881,.014,.137,.071,.036,brass,CHROME,.005)
        curve([(0,.887,.013),(0,.944,.04),(0,.958,.138),(0,.907,.204),(0,.824,.223)],.011,brass,CHROME,9)
        with group(None, (0,.825,.22),tilt=.475):
            tube((-.297,0,0),(.297,0,0),.024,brass,CHROME,14)
            box(0,-.021,0,.568,.009,.023,0xffd98c,BULB)
        # A few folded black bats scatter up the bare plaster.
        for x,y,a,s in ((-1.42,-.57,.14,.12),(-1.23,.66,-.19,.114),(-1.04,.98,.17,.109),
                        (-1.36,1.24,-.05,.112),(-.78,1.44,.14,.083),(-.97,1.74,.31,.126)):
            with group(None,(x,y,.026),roll=a):
                for sign in (-1,1):
                    wing = [(0,.072),(.13,.229),(.09,.08),(.44,.268),(.93,.163),(.744,.055),
                            (.604,-.126),(.368,-.075),(.303,-.211),(.104,-.219),(0,-.443)]
                    mesh([(u*s*sign,v*s,u*s*.45) for u,v in wing],[tuple(range(len(wing)))],ink)


def mezzanine():
    box(-5.029,3.396,-15.58,8.85,.244,5.48,oak,TIMBER)
    box(-5.03,3.31,-12.908,8.85,.312,.192,frame,STEEL,.013)
    box(-5.03,6.83,-15.58,8.85,.176,5.48,0xb39371,TIMBER)
    box(-5.03,6.808,-12.881,8.85,.218,.14,frame,STEEL)
    # The room is closed by two full-height steel sash windows and a
    # solid, locked walnut door. Leave a generous view of the bed.
    with group(None,(-3.774,0,-12.995)):
        # A high transom leaves a clear sight line from the landing.
        window(5.96,3.715,6.69,1,1)
        box(0,6.329,0,5.96,.041,.092,frame,STEEL)
        for i in range(-2,3):
            high = i not in (-2,1)
            box(.993*i,6.5 if high else 5.2025,0,.032,.326 if high else 2.975,.081,frame,STEEL)
        box(0,3.59,0,6.046,.241,.15,iron,STEEL)
    box(-8.1,5.066,-13.015,2.658,3.28,.178,wall,STUCCO)
    with group('BedroomDoor',(-8.265,3.52,-12.88)):
        for s in (-1,1):
            box(s*.599,1.18,.018,.116,2.36,.205,iron,STEEL)
        box(0,2.372,.018,1.313,.122,.205,iron,STEEL)
        for i in range(10):
            box((i-4.5)*.11,1.155,.051,.108,2.293,.116,0x815134,TIMBER,.002)
        for y in (.16,1.89):
            box(-.541,y,.12,.034,.186,.035,brass,CHROME)
        box(.394,1.045,.121,.137,.341,.045,ink,STEEL,.014)
        tube((.394,.961,.13),(.394,.961,.162),.042,brass,CHROME,18)
        tube((.394,.966,.16),(.394,.966,.164),.012,ink)
        box(.394,.95,.164,.011,.029,.003,ink)
        placard((0,1.566,.113),.301,.102,(768,1792,320,108))
        with group('LockLever'):
            tube((.393,1.111,.131),(.393,1.111,.208),.029,brass,CHROME)
            tube((.413,1.111,.207),(.21,1.111,.207),.021,brass,CHROME)
        with group('LockLight'):
            tube((.393,1.174,.14),(.393,1.174,.149),.009,0xff3619,LED)
    for x in (-7.15,-.77):
        box(x,5.077,-12.9,.127,3.255,.151,frame,STEEL)
    with group(None,(-5.019,0,-18.231)):
        daylight_wall(8.81,2,6.79,4.27,6.29)
    box(-5.036,1.616,-18.17,8.79,3.232,.189,wall,STUCCO)
    box(-9.497,3.52,-15.633,.247,7.04,5.39,wall,STUCCO)


def outside():
    # Several real layers beyond the glass so walking by a window gives
    # parallax, even at the landing. The distant sky is shaded separately.
    for i in range(22):
        theta = tau*i/22
        r = uniform(25,41)
        h = uniform(3.2,12.7)
        with group(None, (sin(theta)*r,0,-7+cos(theta)*r), theta+pi):
            box(0,h/2,-1,10.2,h,2,choose((0xc3b19c,0xa6a7a4,0x998e81,0xd4c4a4,0xb78766)))
            box(0,h+.025,0,10.22,.19,.272,mortar)
            for k in range(2,int(h),3):
                for j in range(6):
                    x = (j-2.5)*1.59
                    box(x,k-.23,.019,.98,1.58,.077,choose((0x586365,0x829092,0x465059)))
                    box(x,k-.255,.061,.061,1.6,.04,mortar)
    box(0,-1.23,-4,115,.1,115,0x84806b)
    box(0,25,-5,119,70,119,0xd0eaff,SKY)


def build_shell():
    stair_picture()
    with group('Slab'):
        with group(None, (0,0,-6.548), tilt=-pi/2):
            panel(0,0,0,19.1,13.296,0xa8a297,SLAB,101,68)
        with group(None, (-5.05,0,-15.748), tilt=-pi/2):
            panel(0,0,0,8.98,5.104,0x907359,TILE,52,32)
    with group('SteelSash', (9.405,0,-6.5),-pi/2):
        daylight_wall(13.14,3)
    with group('NorthLight', (4.34,0,-13.024)):
        daylight_wall(10.21,2,sill=1.36)
    with group('Plaster'):
        box(-9.531,3.806,-6.5,.257,7.612,13.244,wall,STUCCO)
        box(-9.378,.095,-6.45,.055,.19,13.12,iron,STEEL)
        for s in (-1,1):
            box(s*5.08,3.811,.092,8.916,7.621,.19,0xc0ad95,MURAL if s>0 else BRICK)
            box(s*.642,1.03,-.037,.091,2.075,.18,iron,STEEL)
        box(0,4.848,.09,1.253,5.614,.189,0xc0ad95,BRICK)
        box(0,2.06,-.035,1.37,.102,.18,frame,STEEL)
        box(0,2.209,-.047,.58,.161,.119,iron)
        box(0,2.209,-.121,.548,.143,.031,0x007e49,BULB)
        placard((0,2.209,-.14),.519,.134,(20,1862,345,90),pi)
        for z in (-.17,-4.33,-8.67,-12.88):
            column(-9.26,z)
        column(9.26,-.175)
        column(9.26,-12.87)
    with group('Trusses'):
        roof()
    with group('Steps'):
        stairs()
    with group('Loft'):
        shutter()
        mezzanine()
    with group('Outside'):
        outside()
