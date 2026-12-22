"""Close-fitting DJ monitors in the resident's rest frame (+Z forward).

The sprung band, ear seals, pivots, shells and lead share one skinned draw.
All sizes are in hall units. One unit is 125 mm.
"""
from math import cos, sin, pi
from mathutils import Vector

import hands


def monitors(piece, box, blend, points):
    leather, seam, rubber = 0x1C1B1F, 0x46434A, 0x111219
    graphite, black, steel, silver = 0x303136, 0x13151A, 0x737684, 0xCDCDD2
    red, brass = 0xD13724, 0xD59851

    def wire(path, r, color, sides=6):
        hands.wire(piece,path,r,color,'head',sides)

    def skin(rows, color, smooth=True):
        """Loft consecutive closed sections with the same vertex count."""
        n = len(rows[0])
        verts = [p for row in rows for p in row]
        faces = [(i,j,j+n,i+n) for i in range(len(verts)-n)
                 for j in [i+1 if i%n<n-1 else i-n+1]]
        piece(verts,faces,color,'head',smooth)

    # Real thickness across the crown, with a folded welt on either side.
    # The cushion touches the short hair along the top of the head.
    def arch(a, r, z):
        # A little more padding at the centre where the skull flattens.
        # The outer spring and the sliders retain their original curvature.
        cushion=.061*sin(a)**32*min(1,max(0,(-r-.018)*17.))
        return ((.933+r)*cos(a),12.596+(1.293+r)*sin(a)-cushion,z+.033-.092*sin(a))

    def band(start, profile, color):
        angles = [start+(pi-2*start)*i/32 for i in range(33)]
        skin([[arch(a,r,z) for r,z in profile] for a in angles],color)

    band(.485,[(.039,-.14),(.048,-.124),(.048,.124),(.039,.14),
               (-.015,.14),(-.026,.108),(-.026,-.108),(-.015,-.14)],graphite)
    band(.739,[(.022,-.146),(.037,-.125),(.037,.125),(.022,.146),(-.042,.149),
               (-.073,.119),(-.084,.062),(-.084,-.062),(-.073,-.119),(-.042,-.149)],leather)
    for s in (-1,1):
        wire([arch(.727+(pi-1.454)*i/30,-.016,s*.149) for i in range(31)],.009,seam)
        wire([arch(.473+(pi-.946)*i/30,.018,s*.131) for i in range(31)],.011,steel)
        for j in range(5):
            a=.527+j*.04
            if s<0: a=pi-a
            wire([arch(a,.052,z) for z in (-.069,.069)],.007,steel,4)
        a=.748 if s>0 else pi-.748
        wire([arch(a,r,z) for r,z in ((-.072,-.106),(-.022,-.142),(.04,-.123),
             (.047,.123),(-.022,.142),(-.072,.106),(-.072,-.106))],.025,black)

    for s in (-1,1):
        # The lower edges pinch in at the jaw. Built in the local plane
        # of each cup so the small raised details remain concentric.
        def cup(d,u=0,v=0):
            return (s*(.829+.995*d+.1*u),12.596+.995*u-.1*d,.033+s*v)

        def turned(profile,color,n=28):
            skin([[cup(d,r*cos(i*2*pi/n),r*sin(i*2*pi/n)) for i in range(n)]
                  for d,r in profile],color)

        def bead(d,r,w,color):
            wire(hands.loop(28,lambda a: cup(d,r*cos(a),r*sin(a))),w,color,5)

        # A soft rolled leather pad around a recessed, fabric-covered driver.
        turned([(-.208,.249),(-.236,.274),(-.244,.342),(-.232,.373),(-.208,.396),
                (-.178,.409),(-.094,.413),(-.045,.402),(-.018,.369),(-.018,.249),
                (-.139,.239),(-.208,.249)],leather)
        bead(-.114,.413,.009,seam)
        turned([(-.049,.001),(-.049,.402),(-.039,.436),(-.008,.445),(.013,.435),
                (.022,.416),(.022,.001)],rubber)
        turned([(.016,.417),(.029,.428),(.048,.427),(.058,.414)],steel)
        turned([(.053,.405),(.057,.425),(.086,.435),(.107,.425),(.149,.4),
                (.192,.368),(.216,.331),(.233,.265),(.233,.001)],graphite)
        # Recessed gunmetal face, bright bevels and a very fine anodised ring.
        turned([(.166,.389),(.183,.39),(.218,.363),(.223,.35),(.21,.341)],black)
        bead(.217,.356,.009,silver)
        bead(.231,.304,.011,red)
        turned([(.211,.321),(.227,.315),(.244,.278),(.246,.001)],black)
        for r in (.19,.222,.255):
            bead(.245,r,.0038,graphite)
        # Raised, folded wave emblem. Readable from either end of the booth.
        for j,h in enumerate((.038,.085,.131,.079,.049)):
            v=s*(j-2)*.048
            wire([cup(.251,u,v+.28*u*s) for u in (-h,h)],.011,silver,5)

        # Metal forks clamp either side of the baffle and rotate on
        # two exposed pivots. A narrow sliding leaf joins the headband.
        for edge in (-1,1):
            wire([cup(.071,.451*sin(a),edge*.462*cos(a))
                  for a in [i*pi/40 for i in range(20)]],.035,graphite,8)
            wire([cup(.098,.451*sin(a),edge*.462*cos(a))
                  for a in [i*pi/40 for i in range(18)]],.009,steel,5)
            wire([cup(.063,0,edge*z) for z in (.394,.464,.486)],[.081,.077,.064],black,14)
            wire([cup(.063,0,edge*z) for z in (.485,.496)],.043,steel,10)
            wire([cup(.063,0,edge*z) for z in (.495,.499)],.021,rubber,6)
        box(s*.928,13.082,.031,.144,.139,.203,black,'head')
        box(s*.971,13.085,.031,.067,.078,.164,steel,'head')
        wire([cup(.071,.494,0),cup(.067,.578,0),cup(.038,.63,0)],.067,graphite,10)
        box(s*.886,13.233,-.009,.181,.227,.294,graphite,'head')
        box(s*.969,13.237,-.006,.032,.151,.273,black,'head')
        box(s*.986,13.241,-.006,.014,.026,.172,red if s==1 else silver,'head')
        box(s*.816,13.316,-.015,.121,.121,.244,black,'head')

    # Short locking connector at the right ear, angled clear of the jaw.
    wire([(-.884,12.213,.123),(-.887,12.102,.162),(-.87,12.039,.196)],
         [.069,.061,.039],black,10)
    wire([(-.884,12.171,.138),(-.885,12.146,.146)],.068,steel,10)

    # Use a second weight for the fixed mixer. The upper strain relief
    # follows the ear, the free loop moves with the chest, and the other
    # plug stays in the Xone's 1/4" socket while the artist leans over it.
    def cubic(p,q,r,t,n):
        a,b,c,d=map(Vector,(p,q,r,t))
        return [a*(1-u)**3+3*b*u*(1-u)**2+3*c*u*u*(1-u)+d*u**3
                for u in (i/n for i in range(n))]

    jack = (-2.2165,8.278,3.2145)
    path = cubic((-.872,12.055,.186),(-.81,11.86,.365),(-.662,11.728,.841),(-.694,11.27,1.127),10)
    path += cubic((-.694,11.27,1.127),(-.728,10.93,1.35),(-.814,10.794,1.35),(-.86,10.497,1.406),6)
    for j in range(105):
        u=j/104
        r=.077*min(1,j/6,(104-j)/6)
        path.append(Vector((-.86-.119*u+r*cos(26*pi*u),10.497-1.486*u,1.406+.175*u+r*sin(26*pi*u))))
    # Keep the slack inside the mixing elbow as it drops to the low EQ.
    # The return clears the lip of the booth and lies low beside the jack.
    path += cubic((-.979,8.90,1.594),(-1.082,7.793,1.635),(-1.229,7.495,1.702),(-1.47,7.571,1.824),13)
    path += cubic((-1.47,7.571,1.824),(-1.729,7.652,1.961),(-1.555,8.329,1.974),(-1.665,8.47,2.284),13)
    path += cubic((-1.665,8.47,2.284),(-1.748,8.58,2.526),(-2.2165,8.89,3.2145),(-2.2165,8.712,3.2145),12)
    path.append(Vector((-2.2165,8.712,3.2145)))
    segments = 6
    pin = [0.]*len(points)
    weights = []
    for i in range(len(path)):
        weight=blend('head','spine',min(1,max(0,(i-1)/11)))
        u=min(1,max(0,(i-119)/30))
        pin.extend([u*u*(3-2*u)]*segments)
        weights.extend([weight]*segments)
    hands.wire(piece,path,.018,leather,tuple(weights),segments)
    def mould(y0,y1,r,color,sides=12):
        wire([(jack[0],y,jack[2]) for y in (y0,y1)],r,color,sides)
    mould(8.258,8.349,.058,brass)
    mould(8.318,8.567,.084,black,16)
    mould(8.33,8.36,.086,steel)
    mould(8.56,8.757,.046,black)
    for i in range(4):
        mould(8.60+i*.035,8.613+i*.035,.051,graphite)
    return pin+[1.]*(len(points)-len(pin))
