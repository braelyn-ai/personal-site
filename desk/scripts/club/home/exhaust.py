"""Right-hand systems. Coordinates relative to the engine, measured in metres."""
from mesh import *

titanium, weld, burnish = 0xc3bdb3, 0x997756, 0xa59c8d


def bend(points, radii, seams):
    """Butt joints and heat discolouration on the mandrel bends."""
    curve(points, radii, burnish, SATIN, 18)
    for i in seams:
        axis = (V(points[i+1]) - V(points[i-1])).normalized()
        r = radii[i]
        lathe(points[i], axis, [(-.004,r), (-.002,r+.001), (.003,r+.001), (.007,r)], weld, SATIN, 18, False)
        ring(points[i], axis, r+.0009, .0014, 0x897262, CHROME, 18, 5)


def tension_spring(a,b):
    # The hooks sit inside small welded loops, with a black sleeve over the coil.
    axis = (b-a).normalized()
    u,v = axis_frame(axis)
    curve([a+u*.002, a+u*.007, a+axis*.006+u*.01, a+axis*.012+u*.007], .0012,steel,CHROME,5)
    curve([b+u*.002, b+u*.007, b-axis*.006+u*.01, b-axis*.012+u*.007], .0012,steel,CHROME,5)
    p,q = a+axis*.011+u*.007,b-axis*.011+u*.007
    curve([p.lerp(q,i/96)+(u*cos(i*pi/3)+v*sin(i*pi/3))*.004 for i in range(97)],
          .00115,alloy,CHROME,4)
    tube(p.lerp(q,.23),p.lerp(q,.82),.0056,ink,RUBBER,10)


def sleeve(start,axis,r0,r1,length,mark,area,angle=0):
    """Wrap the transfer and two rows of hollow rivets onto the tapered can."""
    up = axis.cross(-X).normalized()
    out = up.cross(axis)
    def wall(t,a,extra):
        return start+axis*t+(out*cos(a)+up*sin(a))*(r0+(r1-r0)*t/length+extra)
    lathe(start,axis,[(0,r0-.002),(.002,r0),(length-.002,r1),(length,r1-.001)],
          titanium,SATIN,40,False)
    x,y,w,h = mark
    left,right,arc = area
    grid = [(i/8,j/14) for j in range(15) for i in range(9)]
    mesh([wall(left+(right-left)*u,angle+arc*(.5-v),.00065) for u,v in grid],
         quads(15,9),0xffffff,DETAIL,True,[(x+u*w,y+v*h) for u,v in grid])
    for t in (.012,length-.013):
        for i in range(6):
            a = (i+.5)*tau/6
            p = wall(t,a,-.0006)
            d = out*cos(a)+up*sin(a)
            lathe(p,d,[(0,.0056),(.0018,.0056),(.0029,.0038),(.0026,.0019)],bright,CHROME,10,False)
            tube(p,p+d*.00255,.0021,ink,STEEL,8)
    return up,out


def gp2():
    # The short link turns out below the right footrest then follows
    # the swingarm. The tab picks up the bottom rearset bolt.
    start = V((-.234,.267,-.398))
    axis = V((-.084,.438,-.895)).normalized()
    bend([(-.073,.19,-.101),(-.137,.19,-.151),(-.186,.191,-.201),
          (-.209,.2,-.25),(-.222,.218,-.297),start-axis*.073,start-axis*.037,start+.018*axis],
         [.038,.037,.036,.035,.036,.037,.039,.043],(2,4,6))
    lathe(start,axis,[(-.051,.039),(-.047,.042),(-.015,.043),(-.005,.051),(0,.059)],
          burnish,SATIN,32,False)
    ring(start-axis*.043,axis,.0415,.0013,steel,CHROME,26,5)
    beam((-.221,.236,-.305),(-.192,.313,-.242),.033,.006,burnish)
    tube((-.186,.312,-.242),(-.216,.312,-.242),.009,steel,CHROME,8)
    beam((-.187,.312,-.242),(-.156,.335,-.21),.024,.008,graphite)
    length = .2
    up,out = sleeve(start,axis,.058,.065,length,(1029,1544,372,116),(.173,.023,1.05),.035)
    for a in (1.13,-1.25):
        d = up*sin(a)+out*cos(a)
        tension_spring(start-.07*axis+d*.036,start+.009*axis+d*.058)

    # A thin black slash cut, with a return lip and a deep, open bore.
    tip = start+axis*length
    ring(tip,axis,.064,.0012,steel,CHROME,32,5)
    rows = []
    for t,skew,r in ((-.002,0,.064),(.002,0,.065),(.014,.011,.063),
                     (.016,.012,.06),(.016,.012,.053),(.012,.012,.0515),(-.103,0,.047)):
        rows.append([tip+axis*(t+skew*sin(a))+(out*cos(a)+up*sin(a))*r
                     for a in (tau*i/36 for i in range(37))])
    strip(rows,0x1b1b1d,STEEL,True)
    tube(tip-axis*.107,tip-axis*.099,.049,0x090809,RUBBER,28)
    ring(tip-axis*.063,axis,.048,.0018,graphite,STEEL,32,5)


def grille(p,axis,r):
    """Shallow domed perforated insert tucked under the rolled outlet."""
    u,v = axis_frame(axis)
    def point(x,y):
        return p+axis*(.006-.012*(x*x+y*y)/(r*r))+u*x+v*y
    cell = .0059
    for i in range(-6,7):
        x = cell*1.5*i
        for j in range(-5,6):
            y = cell*sqrt(3)*(j+.5*(i%2))
            if x*x+y*y>(r+cell)**2: continue
            # The outer cells continue just beneath the return lip.
            row = []
            for size,sink in ((cell,0),(.00495,0),(.0048,.0022)):
                for k in range(7):
                    a = k*pi/3
                    xx,yy = x+size*cos(a),y+size*sin(a)
                    row.append(point(xx,yy)-axis*sink)
            mesh(row,quads(3,7),[0xd7d5cc]*6+[graphite]*6,SATIN)


def formed_pipe(stations,r,seams=(),bands=(),port=False):
    """Sweep titanium through the weld stations with heat tint along its length."""
    centres=[V(p[:3]) for p in stations]
    tones=[tuple((p[3]>>k)&255 for k in (16,8,0)) for p in stations]
    path=[]
    axes=[]
    joints=[]
    colors=[]
    sides=16
    for i,(a,b) in enumerate(zip(centres,centres[1:])):
        joints.append(len(path))
        lo=centres[max(i-1,0)]
        hi=centres[min(i+2,len(centres)-1)]
        # Scale the endpoint tangents to the current chord. Close bands
        # can then sit beside a long straight without pinching the bend.
        u,v=(b-lo).normalized(),(hi-a).normalized()
        length=(b-a).length
        dye=list(zip(tones[i],tones[i+1]))
        steps=max(3,round(length/.015),max(abs(x-y) for x,y in dye)//9)
        for k in range(steps):
            t=k/steps
            path.append(a.lerp(b,t*t*(3-2*t))+length*t*(1-t)*((1-t)*u-t*v))
            axes.append(((b-a)*(6*t*(1-t))+length*((1-4*t+3*t*t)*u+t*(3*t-2)*v)).normalized())
            color=sum(round(x+(y-x)*(k+.5)/steps)<<j for (x,y),j in zip(dye,(16,8,0)))
            colors.extend([color]*sides)
    path.append(centres[-1])
    # Transport one frame through both reversals of the S. Keep the
    # circumferential seam welded, including where the colour changes.
    axes.append(v)
    axis=axes[0]
    u,_=axis_frame(axis)
    points=[]
    for p,tangent in zip(path,axes):
        u=axis.rotation_difference(tangent)@u
        axis=tangent
        v=axis.cross(u)
        points.extend(p+r*(u*cos(a)+v*sin(a)) for a in (i*tau/sides for i in range(sides)))
    faces=[(k+i,k+j,k+sides+j,k+sides+i) for k in range(0,len(points)-sides,sides)
           for i in range(sides) for j in [(i+1)%sides]]
    mesh(points,faces,colors,SATIN,True)
    if port:
        tube(path[0]-axes[0]*.026,path[0]+axes[0]*.018,r*1.29,graphite,STEEL,14)
    for i in seams:
        p,axis=centres[i],axes[joints[i]]
        ring(p,axis,r,.0018,0x92725e,STEEL,18,5)
    for i in bands:
        p,axis=centres[i],axes[joints[i]]
        lathe(p,axis,[(-.009,r-.001),(-.008,r+.0016),(-.005,r+.0019),
                      (.005,r+.0019),(.008,r+.0016),(.009,r-.001)],0xada395,SATIN,18,False)
        ring(p-axis*.005,axis,r+.002,.0012,steel,CHROME,18,4)


def lc8_headers():
    # The forward cylinder's primary curls back past the right engine
    # cover, then turns inboard over the return bend of the long primary.
    formed_pipe([
        (-.046,.512,.293,0x8c6853),(-.072,.48,.316,0xab8763),(-.114,.443,.315,0x968069),
        (-.167,.411,.295,0xb7afa2),(-.207,.394,.257,0x6da6b6),(-.23,.387,.212,0x9ad5d4),
        (-.235,.379,.18,0xcac1b2),(-.235,.355,.159,0xb2c5bd),(-.232,.325,.161,0x799da5),
        (-.227,.303,.177,0x3798ad),(-.215,.291,.207,0x108ba8),(-.196,.285,.24,0x095b95),
        (-.163,.259,.267,0x24386c),(-.128,.241,.279,0x593956),(-.078,.227,.283,0x885738),
        (-.03,.208,.272,0x98725a),(.011,.184,.247,0xa98c6d),(.023,.174,.198,0xafa596),
        (.021,.174,.114,0x867869)],.026,(3,5,10,16),(2,4,17),True)
    # From the rear head, behind the brake pedal, across the full width
    # of the crankcase in side view, then a U-turn under the sump.
    formed_pipe([
        (-.047,.553,-.129,0x775744),(-.057,.529,-.161,0x88633e),(-.073,.483,-.203,0x957151),
        (-.073,.445,-.243,0x735445),(-.082,.398,-.257,0x6f584d),(-.101,.344,-.262,0x96725d),
        (-.126,.286,-.254,0x989791),(-.154,.244,-.231,0xb7c5be),(-.18,.219,-.19,0xa5abb2),
        (-.198,.211,-.139,0x55abb2),(-.203,.209,-.073,0x08b5bd),(-.205,.208,-.008,0x039cad),
        (-.205,.207,.019,0x57a1b1),(-.205,.206,.047,0x09a5bf),(-.201,.205,.117,0x038fc7),
        (-.194,.205,.165,0x006cb8),(-.184,.204,.201,0x143a95),(-.163,.199,.229,0x3e2865),
        (-.132,.188,.243,0x5c304a),(-.094,.181,.235,0x704232),(-.067,.175,.213,0x826035),
        (-.056,.174,.173,0x867162),(-.055,.174,.114,0x80695d)],
        .027,(4,8,16,19),(6,12,21),True)
    # Short diagonal balance pipe at the inside of the S.
    formed_pipe([(-.228,.306,.17,0x4a8696),(-.217,.271,.154,0x9d8b7d),
                 (-.206,.247,.141,0xb3a38b),(-.2,.205,.127,0x40859a)],.014,(),(2,))


def collector():
    # Flatten the body under the sump. Two separate inlets meet inside
    # the front end plate, with one outlet under the rider's footrest.
    def oval(z,w,h):
        return [(-.017+w*cos(a),.174+h*sin(a),z) for a in (i*tau/20 for i in range(21))]
    rows=[oval(z,w,h) for z,w,h in ((-.211,.037,.033),(-.203,.049,.036),(-.17,.071,.038),
          (-.148,.082,.04),(.047,.082,.04),(.095,.076,.038),(.127,.07,.037))]
    strip(rows,0x514942,SATIN,True)
    mesh(rows[0],[tuple(reversed(range(20)))],steel,STEEL)
    mesh(rows[-1],[tuple(range(20))],steel,STEEL)
    for z in (-.126,.03):
        strip([oval(z+offset,.082+b,.04+b) for offset,b in
               ((-.009,0),(-.008,.002),(.008,.002),(.009,0))],0xa99984,SATIN,True)
        box(-.099,.161,z,.011,.018,.021,graphite,STEEL,.003)
        tube((-.104,.161,z),(-.109,.161,z),.0056,alloy,STEEL,6)


def hanger(start,axis,up,out):
    # The hanger folds away from the top of the silencer to pick up the
    # rearset. A bead follows its foot all the way along the cone.
    a=start+.016*axis+up*.041+out*.013
    b=start+.085*axis+up*.047+out*.013
    edges=[(a,b),(V((-.182,.322,-.324)),V((-.184,.365,-.351))),
           (V((-.171,.321,-.309)),V((-.171,.368,-.309)))]
    for s in (-1,1):
        strip([[p+s*X*.003 for p in edge[::s]] for edge in edges],0x928877,SATIN)
        strip([[edge[s>0]+t*X*.003 for t in (s,-s)] for edge in edges],0x877967,STEEL)
    tube(a+.005*up,b+.005*up,.0032,alloy,SATIN,8)
    # Clearance slot in the mounting tab.
    rim=[(.321,-.309),(.368,-.309),(.368,-.289),(.361,-.272),(.345,-.238),
         (.33,-.231),(.316,-.24),(.315,-.279)]
    slot=[(.344,-.29),(.351,-.294),(.356,-.291),(.357,-.286),(.346,-.259),
          (.341,-.256),(.336,-.26),(.336,-.264)]
    for s in (-1,1):
        mesh([(-.171+.003*s,y,z) for y,z in rim+slot],
             [(i,j,j+8,i+8)[::s] for i in range(8) for j in [(i+1)%8]],0x928877,SATIN)
    for loop in (rim[1:]+[rim[0]],slot[::-1]+[slot[-1]]):
        strip([[(x,y,z) for y,z in loop] for x in (-.174,-.168)],0x70685d,STEEL)
    tube((-.143,.331,-.245),(-.202,.331,-.245),.014,steel,STEEL,12)
    tube((-.202,.331,-.245),(-.208,.331,-.245),.009,alloy,STEEL,6)
    tube((-.208,.331,-.245),(-.209,.331,-.245),.004,iron,STEEL,6)
    beam((-.162,.331,-.245),(-.157,.336,-.209),.014,.023,graphite,STEEL)
    # Carbon shield between the rider's heel and the rear primary.
    edge=[(.386,-.235),(.409,-.23),(.439,-.274),(.484,-.36),
          (.477,-.381),(.458,-.382),(.39,-.32),(.382,-.306)]
    faces=[[(-x,y,z) for y,z in edge] for x in (.173,.179)]
    strip([face+[face[0]] for face in faces],0x181a1d,PLASTIC)
    mesh(faces[0],[tuple(reversed(range(8)))],ink,PLASTIC)
    mesh(faces[1],[tuple(range(8))],0x34363c,CARBON)
    beam((-.15,.402,-.241),(-.15,.402,-.307),.016,.016,iron,STEEL)
    for z in (-.255,-.303):
        tube((-.15,.402,z),(-.18,.402,z),.008,graphite,STEEL,9)
        tube((-.18,.402,z),(-.183,.402,z),.0056,alloy,STEEL,6)
        tube((-.183,.402,z),(-.184,.402,z),.003,iron,STEEL,6)


def evolution():
    lc8_headers()
    collector()
    # The link pipe takes on a warmer straw colour approaching the can.
    start=V((-.198,.258,-.369))
    axis=V((-.119,.574,-.81)).normalized()
    formed_pipe([(-.017,.174,-.178,0x786252),(-.052,.171,-.226,0x9e8568),
                 (-.098,.173,-.246,0x754320),(-.151,.186,-.27,0xbf731c),
                 (-.183,.211,-.304,0xaa571e),(*start-axis*.037,0x84472e),
                 (*start-axis*.022,0x493663),(*start+.004*axis,0xa58b70)],.031,(3,6),(2,5))
    lathe(start,axis,[(-.022,.031),(-.016,.036),(-.005,.039),(-.002,.043),(.003,.044)],
          burnish,SATIN,32,False)
    ring(start-axis*.015,axis,.036,.0018,steel,CHROME,24,5)
    length=.153
    up,out=sleeve(start,axis,.044,.057,length,(8,1769,256,256),(.131,.057,1.48),.11)
    hanger(start,axis,up,out)
    tip=start+axis*length
    ring(tip,axis,.056,.0016,alloy,CHROME,36,5)
    # Twelve pressed flutes run around the cap, with a narrow polished rim.
    rows=[]
    for t,r,press in ((0,.056,0),(.005,.056,0),(.007,.0558,.002),(.019,.052,.0023),
                      (.022,.05,0),(.025,.046,0),(.027,.043,0)):
        rows.append([tip+axis*t+(out*cos(a)+up*sin(a))*(r-press*min(1.,max(0.,cos(12*a)*2)))
                     for a in (tau*i/72 for i in range(73))])
    strip(rows,titanium,SATIN,True)
    lathe(tip,axis,[(.027,.043),(.029,.042),(.029,.04),(.026,.04),(-.006,.041)],
          burnish,CHROME,36,False)
    tube(tip-axis*.01,tip+.003*axis,.048,0x070709,RUBBER,32)
    grille(tip+axis*.018,axis,.0405)
