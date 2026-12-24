"""The FC's 13B, as seen from the nose of the car (+Z, driver on +X).

The outer pressing belongs to the original desk model. Everything behind
it is a separate assembly so the closed car can skip the entire bay.
"""
from collections import Counter
from math import atan2
from mesh import *

enamel, rubber, cast, zinc = 0x303036, 0x212226, 0x908f8c, 0xc3bfb9
orange, charcoal, oxide = 0xda7324, 0x18191e, 0x715249


def on_hood(triangle):
    if not all(z>.616 and y>.615 and abs(x)<.737 and (z<1.703 or abs(x)<.6) for x,y,z in triangle):
        return False
    a,b,c = triangle
    n = (b-a).cross(c-a)
    return abs(n.y)>.86*n.length


def panel_skin(verts, normals, faces, paint):
    # The donor has split normals along each crease. Join ONLY for the
    # edge walk, leaving the colour coat's original shading intact.
    shared = {}
    index = {i: shared.setdefault(tuple(verts[i]),len(shared)) for f in faces for i in f}
    shell = [V(p) for p in shared]
    facets = [[index[i] for i in f] for f in faces]
    edges = Counter(tuple(sorted((i,j))) for f in facets for i,j in zip(f,f[1:]+f[:1]))
    inner = [p-Y*.009 for p in shell]
    surface = BVHTree.FromPolygons(shell,facets)
    def surface_y(x,z):
        return surface.ray_cast((x,1.1,z),-Y,.6)[0].y
    with group('Hood'):
        lookup = {i:k for k,i in enumerate(index)}
        mesh([verts[i] for i in lookup],[[lookup[i] for i in f] for f in faces],
             paint,PEARL,True,normals=[normals[i] for i in lookup])
        mesh(inner,[f[::-1] for f in facets],0x1f2025,PAINT,True)
        for f in facets:
            for i,j in zip(f,f[1:]+f[:1]):
                if edges[tuple(sorted((i,j)))] == 1:
                    strip([[shell[j],shell[i]],[inner[j],inner[i]]],charcoal,STEEL)

        # Stamped reinforcement channels and the dark oval piercings in
        # their webs. Each flange follows the actual crown of the panel.
        def rib(a,b,w,ports=0):
            x,z = a
            dx,dz = b[0]-x,b[1]-z
            length = sqrt(dx*dx+dz*dz)
            def point(u,v,depth):
                xx,zz = x+u*dx+v*dz/length, z+u*dz-v*dx/length
                return V((xx,surface_y(xx,zz)-depth,zz))
            profile = [(-.6,.007),(-.39,.012),(-.31,.024),(-.23,.027),(.23,.027),(.31,.024),(.39,.012),(.6,.007)]
            rows = [[point(i/10,k*w,d) for k,d in profile] for i in range(11)]
            strip(rows,0x353639,PAINT,True)
            for i in range(ports):
                p = point((i+.6)/(ports+.2),0,.0273)
                with group(None,p,atan2(dx,dz)):
                    ball(origin,(w*.157,.002,w*.242),0x0d0e10,RUBBER,10,4)
        for s in (-1,1):
            rib((s*.667,.73),(s*.652,1.621),.057,6)
            rib((s*.638,.772),(s*.103,1.632),.069,9)
            rib((s*.625,1.58),(s*.355,1.69),.056,2)
            rib((s*.353,1.654),(s*.343,1.944),.061,3)
            rib((s*.05,.809),(s*.05,1.654),.06,5)
            rib((s*.05,.842),(s*.636,.767),.077,5)
            rib((s*.042,1.913),(s*.348,1.94),.082,2)
            box(s*.662,.78,.802,.045,.02,.132,iron,STEEL,.005)
        rib((-.652,1.625),(.652,1.625),.074,13)
        box(0,.614,1.917,.17,.027,.088,graphite,PAINT,.009)
        curve([(-.027,.61,1.927),(-.027,.57,1.927),(-.021,.563,1.927),
               (.021,.563,1.927),(.027,.57,1.927),(.027,.61,1.927)],.0053,steel,CHROME)


def nut(p, axis=Y, r=.007, color=zinc):
    p = V(p)
    tube(p-axis*.001,p+axis*.002,r*1.24,steel,STEEL,10)
    tube(p+axis*.002,p+axis*r,r,color,STEEL,6)


def bodywork():
    # Dark seam seal, boxed radiator support, inner wings and firewall.
    box(0,.528,.742,1.424,.538,.097,enamel,PAINT,.018)
    box(0,.79,.785,1.406,.064,.043,iron,PAINT,.007)
    for k in range(28):
        x = (k-13.5)*.043
        box(x,.826-.02*x*x,.763,.019,.01,.037,ink,RUBBER,.004)
    box(0,.423,1.669,.832,.387,.054,tyre,RUBBER,.016)
    box(0,.543,1.803,.82,.055,.301,ink,PAINT,.009)
    box(0,.589,1.942,.82,.026,.067,0x363739,PAINT,.007)
    box(0,.58,1.736,.839,.046,.048,enamel,STEEL,.006)
    box(0,.612,1.809,.103,.057,.168,iron,STEEL,.005)
    box(0,.641,1.821,.06,.008,.085,ink,RUBBER,.002)
    tube((-.017,.642,1.845),(.016,.642,1.845),.005,steel,STEEL)
    box(-.174,.574,1.837,.181,.074,.136,0xbeb9a3,PLASTIC,.019)
    tube((-.207,.603,1.829),(-.207,.628,1.829),.024,0xc0ba9e,PLASTIC,14)
    for s in (-1,1):
        # Radiused shock towers blend into the wheel tubs.
        box(.688*s,.481,1.173,.137,.351,.985,enamel,PAINT,.026)
        strip([[(s*x,y,z) for x,y in ((.739,h),(.689,h-.012),(.62,h-.108),(.531,.509))]
               for z,h in ((.665,.813),(.899,.788),(1.04,.773),(1.33,.725),(1.512,.702),(1.672,.674))],
              enamel,PAINT,True)
        ball((.605*s,.476,1.152),(.195,.204,.31),enamel,PAINT,20,10)
        p = V((s*.567,.72,1.112))
        lathe(p,Y,[(-.19,.171),(-.056,.153),(-.028,.137),(-.012,.108),(-.01,.084),(.01,.079)],
              0x39393f,PAINT,24)
        tube(p,p+Y*.012,.065,ink,RUBBER,24)
        ring(p+Y*.01,Y,.078,.013,orange,PAINT,24)
        ring(p+Y*.012,Y,.054,.005,0x304f3f,STEEL,24)
        nut(p+Y*.012,Y,.015)
        for k in range(3):
            a = tau*k/3+.21
            nut(p+V((.078*cos(a),.019,.078*sin(a))),Y,.008)
        strip([[(s*x,h,z) for x,z in ((.638,1.159),(.486,1.093),(.456,1.204),(.495,1.219))]
               for h in (.725,.731)],orange,PAINT)
        strip([[(s*.638,.731,1.159),(s*.49,.731,1.142)],
               [(s*.495,.731,1.219),(s*.456,.731,1.204)]],orange,PAINT)
        box(s*.473,.736,1.201,.049,.027,.042,orange,PAINT,.006)
        nut((s*.478,.736,1.223),Z,.009)
        strut(s)
        # Exposed fastening flange wrapping around the lamp pocket.
        edge = [(s*.718,.815,.691),(s*.713,.778,1.03),(s*.713,.732,1.36),
                (s*.701,.683,1.664),(s*.402,.687,1.69),(s*.397,.598,1.988)]
        for a,b in zip(edge,edge[1:]):
            beam(a,b,.032,.025,enamel,STEEL)
            nut(V(a)*.9+V(b)*.1,Y,.005)
        curve(edge,.007,ink,RUBBER)
        for k in range(4):
            nut((s*(.074+.092*k),.604,1.731),Y,.006)
        for z in (1.775,1.938):
            nut((s*.369,.602,z),Y,.007)
        box(s*.339,.571,1.854,.082,.065,.194,tyre,PAINT,.008)
        box(s*.349,.609,1.907,.039,.014,.045,ink,RUBBER,.003)
    curve([(-.481,.738,1.202),(-.367,.74,1.207),(0,.735,1.219),
           (.367,.74,1.207),(.481,.738,1.202)],.014,zinc,CHROME,12)
    curve([(-.41,.481,1.307),(-.394,.536,1.177),(-.432,.634,1.129),(-.46,.735,1.052),(-.46,.772,.928),(-.381,.786,.864),(-.282,.786,.827),
           (.161,.789,.822),(.232,.764,.839),(.321,.762,.846),(.356,.737,.88),
           (.357,.576,.937)],.011,zinc,CHROME,10)
    for x in (-.11,.261,.289):
        y,z = (.789,.822) if x<0 else (.762,.846)
        tube((x-.009,y,z),(x+.009,y,z),.018,cast,STEEL,6)


def strut(side):
    # Export both halves retracted. Each pair shares one pivot under
    # the fender. Only the polished rods slide when the hood swings up.
    foot, tip = V((side*.676,.666,1.397)), V((side*.676,.791,.938))
    axis = (tip-foot).normalized()
    box(foot.x,.661,foot.z,.034,.057,.063,iron,STEEL,.006)
    nut(foot,-side*X)
    with group('Hood'):
        box(tip.x,.797,tip.z,.043,.027,.065,iron,STEEL,.006)
        nut(tip,-side*X)
    with group('Struts'):
        ball(foot,(.012,.013,.013),ink,STEEL)
        lathe(foot,axis,[(0,.006),(.029,.006),(.032,.01),(.052,.01),(.055,.012),
                         (.391,.012),(.395,.01),(.401,.01)],0x27272c,STEEL,10)
        ring(foot+.375*axis,axis,.012,.0013,steel,STEEL,10,4)
    with group('Pistons'):
        tube(tip-.411*axis,tip,.005,zinc,CHROME)
        tube(tip-.029*axis,tip,.009,ink,STEEL)
        ball(tip,(.012,.013,.013),ink,STEEL)



def long_block():
    # The alternating cast rotor housings and dark irons are visible
    # between the upper manifold, charging system and exhaust runners.
    for i in range(5):
        z = .909+i*.086
        housing = i%2
        box(0,.468,z,.338,.258,.085,cast if housing else 0x574e4e,CAST,.03)
        if housing:
            for j in range(5):
                box(-.17,.4+.033*j,z,.011,.014,.077,0x787777,CAST,.004)
        for x in (-.123,.133):
            nut((x,.596,z),Y)
    box(0,.462,1.31,.27,.249,.073,0x926456,CAST,.034)
    for s in (-1,1):
        for y in (.378,.51,.562):
            nut((s*.115,y,1.345),Z,.008)
    for k in range(2):
        z = 1.002+k*.172
        curve([(-.145,.466,z),(-.236,.451,z),(-.261,.42,z),(-.274,.339,z),
               (-.266,.304,z-.021),(-.18,.261,z-.149)],.038,0x664938,CAST,10)
        for j in range(2):
            y = .477+j*.066
            tube((.154,y,z),(.177,y,z),.02,0x625e5e,CAST,12)
            tube((.177,y,z),(.178,y,z),.012,ink,RUBBER)
            # Only the boots, porcelain and leads appear on installation.
            with group('Leads'):
                tube((.176,y,z),(.194,y,z),.012,alloy,STEEL,6)
                tube((.194,y,z),(.215,y,z),.008,paper,GLAZE)
                tube((.21,y,z),(.234,y,z),.013,tyre,RUBBER)
                end = .941+.036*(2*k+j)
                curve([(.232,y,z),(.252,y,z),(.278+.013*j,y+.021,z),(.289+.015*j,.561,z+.023),
                       (.292+.016*j,.652,z+.038),(.315+.018*j,.683-.008*j,z+.034),
                       (.346+.017*j,.68-.012*j,end+.02),(.402,.663,end),(.402,.629,end)],
                      .0054,0x2053a5 if j else 0x343338,RUBBER)
                tube((.402,.63,end),(.402,.659,end),.0105,0x264f98 if j else tyre,RUBBER)
                ring((.402,.646,end),Y,.0105,.0013,zinc,STEEL,10,4)
    box(.412,.573,.998,.098,.091,.156,graphite,STEEL,.013)
    for i in range(4):
        tube((.402,.605,.941+.036*i),(.402,.63,.941+.036*i),.015,ink,RUBBER)


def intake():
    # Paired swept cast aluminium runners and the striated plenum.
    for z in (.977,1.107):
        curve([(.048,.725,z),(.11,.726,z),(.151,.714,z),(.19,.686,z),(.216,.643,z),
               (.216,.611,z),(.195,.582,z),(.146,.561,z)],.048,0xa8a7a4,CAST,14)
    box(.009,.719,1.04,.123,.119,.29,0xa3a5a4,CAST,.024)
    for i in range(5):
        x = -.019+i*.014
        box(x,.78,1.04,.007,.008,.23,0xb1b1b1,STEEL,.003)
    box(.009,.783,.994,.068,.006,.121,0x8e918f,CAST,.002)
    placard((.009,.787,.994),.109,.032,(1116,2012,186,52),tilt=-pi/2,roll=-pi/2)
    for x in (-.038,.057):
        for z in (.925,1.157):
            nut((x,.77,z),Y,.006)
    p = V((-.033,.706,1.025))
    lathe(p,-X,[(0,.054),(.041,.062),(.05,.063),(.056,.05),(.121,.048),(.126,.055),(.165,.055)],cast,CAST,16)
    box(-.113,.725,1.075,.111,.075,.097,0x797777,CAST,.008)
    for x in (-.155,-.074):
        nut((x,.742,1.124),Z)
    tube((-.124,.698,1.112),(-.124,.698,1.149),.027,0x796248,STEEL,14)
    nut((-.124,.698,1.149),Z,.009)
    curve([(-.116,.722,1.149),(-.069,.765,1.14),(.084,.774,1.132),(.261,.727,1.037),
           (.288,.718,.884),(.25,.686,.799)],.004,ink,RUBBER)

    # Corrugated elbow. The bands are perpendicular to the local path.
    hose = [(-.192,.706,1.025),(-.237,.706,1.025),(-.289,.697,1.033),(-.325,.682,1.066),
            (-.344,.645,1.114),(-.355,.605,1.193),(-.36,.548,1.277),(-.373,.524,1.365)]
    curve(hose,.057,0x292a30,RUBBER,16)
    for i,(a,b) in enumerate(zip(hose,hose[1:])):
        delta = V(b)-V(a)
        for k in range(1+int(delta.length/.033)):
            p = V(a)+delta*k/(1+int(delta.length/.033))
            ring(p,delta,.057,.0035,steel if i==0 else 0x3e3d3f,STEEL if i==0 else RUBBER,14,4)
    p = V((-.359,.564,1.232))
    axis = V((-.34,-.14,.93)).normalized()
    with group(None,p,-.35,.14):
        box(0,0,.063,.133,.122,.128,0x4f4d4d,CAST,.013)
        box(0,.06,.062,.105,.032,.104,0x252326,PLASTIC,.007)
        for x in (-.036,.036):
            nut((x,.076,.061),Y,.005)
        lathe((0,0,0),Z,[(.12,.052),(.145,.065),(.153,.083),(.166,.083)],ink,RUBBER,28)
        pleats = 72
        rows = [[(r*cos(tau*i/pleats),r*sin(tau*i/pleats),z) for i in range(pleats+1)
                 for r in [radius-.009*(i%2)]] for z,radius in [(.162,.081),(.276,.066)]]
        mesh(rows[0]+rows[1],quads(2,pleats+1),[0xa93239 if i%2 else 0x5d1b26 for i in range(pleats)],FABRIC)
        lathe(origin,Z,[(.272,.067),(.288,.068),(.294,.055),(.292,.051),(.28,.044)],ink,RUBBER,28)
        ring((0,0,.293),Z,.052,.0015,steel,STEEL)
        ball((0,0,.284),(.043,.043,.018),0x212329,PAINT,16,6)
        tube((0,.055,.137),(0,.097,.137),.014,zinc,STEEL)
    curve([p+axis*.14+Y*.093,(-.421,.647,1.345),(-.449,.655,1.293),
           (-.458,.625,1.219),(-.418,.561,1.027)],.012,tyre,RUBBER,9)


def belt(points,z):
    # External tangents round the drive, including the changing contact
    # angle across the idlers. From above a belt reads as a flat band.
    tangents = []
    for (x,y,r),(xx,yy,rr) in zip(points,points[1:]+points[:1]):
        d = V((xx-x,yy-y,0))
        side = (r-rr)/d.length
        tangents.append(d.normalized()*side+d.cross(Z).normalized()*sqrt(1-side*side))
    edges = []
    for i,(x,y,r) in enumerate(points):
        start,end = tangents[i-1],tangents[i]
        arc = atan2(start.cross(end).z,start.dot(end))
        for j in range(9):
            normal = Matrix.Rotation(arc*j/8,3,'Z') @ start
            p = V((x,y,z))+normal*r
            edges.append([p-Z*.006,p+Z*.006,p+Z*.006+normal*.004,p-Z*.006+normal*.004,p-Z*.006])
    strip(edges+[edges[0]],0x171719,RUBBER)


def accessories():
    # Alternator vents, copper stator, clocked mounting lugs.
    ac = V((.024,.623,1.312))
    lathe(ac,Z,[(-.095,.071),(-.069,.084),(-.056,.08),(.018,.08),(.032,.077),(.05,.065)],steel,CAST,24)
    tube(ac-Z*.052,ac+Z*.037,.082,0x5e3221,OILED,24)
    for z in (-.033,-.006,.021):
        ring(ac+Z*z,Z,.082,.0026,cast,CAST,24,4)
    tube(ac+Z*.04,ac+Z*.053,.065,0x282324,CAST,22)
    for i in range(18):
        t = i*tau/18
        n = V((cos(t),sin(t),0))
        beam(ac+n*.08-Z*.061,ac+n*.08+Z*.033,.011,.009,zinc,CAST)
        beam(ac+n*.08+Z*.029,ac+n*.036+Z*.058,.012,.008,zinc,CAST)
        if i%6 == 2:
            tube(ac+n*.084-Z*.05,ac+n*.084+Z*.042,.011,cast,CAST)
            nut(ac+n*.084+Z*.042,Z)
    for r,z in [(.078,.039),(.06,.05),(.034,.056)]:
        ring(ac+Z*z,Z,r,.004,alloy,STEEL,24,5)
    box(.078,.704,1.255,.039,.037,.063,0x934032,RUBBER,.007)
    for x,y,z,r in [(.219,.517,1.305,.084),(-.178,.479,1.321,.079),(.283,.563,1.29,.073)]:
        tube((x,y,z-.084),(x,y,z+.074),r,0x6b6660,CAST,16)
        for i in range(3):
            ring((x,y,z-.053+.042*i),Z,r,.004,graphite,STEEL,14,4)
    def pulley(x,y,r,z):
        p = V((x,y,z))
        lathe(p,Z,[(-.055,r*.67),(-.021,r),(-.015,r),(-.014,r-.004),(.014,r-.004),
                   (.015,r),(.019,r),(.02,r*.82),(.011,r*.71),(.012,r*.45),(.022,r*.36)],0x29272b,STEEL,24)
        ring(p+Z*.019,Z,r*.92,.0016,0x59565b,STEEL,22,4)
        if x > .14 or x < -.1:
            tube(p-Z*.138,p-Z*.018,r*.82,0x4c494a,CAST,16)
        nut(p+Z*.022,Z,r*.243,0x847465)
        if r>.049:
            for j in range(4):
                t = j*tau/4+.14
                nut(p+V((r*.519*cos(t),r*.519*sin(t),.012)),Z,.005)
    crank = (.025,.382,.067)
    alt = (ac.x,ac.y,.038)
    pump = (-.022,.49,.048)
    idler = (.181,.582,.037)
    steer = (.263,.549,.062)
    ac_pump = (.214,.412,.055)
    fan = (-.187,.486,.069)
    for pulley_part in (alt,pump,fan):
        pulley(*pulley_part,1.413)
    for pulley_part in (idler,steer,ac_pump,crank):
        pulley(*pulley_part,1.463)
    belt([crank,alt,pump],1.406)
    belt([fan,crank,pump],1.418)
    belt([crank,ac_pump,steer,idler],1.461)


def cooling():
    box(0,.41,1.608,.649,.273,.047,graphite,STEEL,.006)
    for k in range(32):
        box(-.31+.02*k,.438,1.634,.004,.223,.008,steel,STEEL)
    p = V((0,.588,1.626))
    lathe(p,X,[(-.337,.028),(-.324,.034),(.324,.034),(.337,.028)],zinc,STEEL,16)
    placard((-.143,.623,1.626),.131,.022,(1312,2014,215,41),tilt=-pi/2)
    for s in (-1,1):
        for x in (.308,.322):
            ring(p+X*x*s,X,.034,.0023,alloy,STEEL,14,5)
        box(s*.329,.583,1.638,.026,.067,.053,steel,STEEL,.004)
        nut((s*.329,.616,1.644))
        tube((s*.271,.588,1.62),(s*.271,.596,1.492),.022,zinc,STEEL,14)
    lathe((.27,.593,1.49),Y,[(0,.023),(.017,.019),(.028,.021),(.03,.026),(.035,.027)],zinc,CHROME)
    box(.27,.623,1.49,.067,.006,.02,bright,STEEL,.002)
    placard((.27,.629,1.49),.051,.051,(1540,2010,58,58),tilt=-pi/2)
    curve([(-.271,.595,1.496),(-.269,.614,1.425),(-.25,.647,1.342),(-.222,.665,1.304),
           (-.17,.666,1.279),(-.101,.644,1.279),(-.083,.565,1.308)],.026,rubber,RUBBER,12)
    ring((-.27,.599,1.488),Z,.026,.0037,zinc,CHROME,14)
    ring((-.165,.664,1.279),X,.026,.0037,zinc,CHROME,14)
    curve([(.26,.611,1.49),(.156,.602,1.494),(-.061,.566,1.558),(-.251,.574,1.557),
           (-.313,.62,1.587),(-.314,.63,1.676),(-.263,.615,1.805),(-.236,.589,1.812)],.006,ink,RUBBER)
    box(.018,.604,1.628,.049,.043,.073,iron,STEEL,.005)
    nut((.018,.626,1.628))
    placard((.166,.604,1.736),.115,.036,(1610,2013,183,54),tilt=-pi/2)


def electrics():
    # Narrow battery tray beside the coolant filler, tie bar, two
    # terminals with crimped cable ends and raised vent rails.
    with group(None,(.482,.55,1.448),-.063):
        box(0,-.116,0,.219,.016,.287,tyre,STEEL,.006)
        box(0,-.013,0,.166,.201,.244,0x292a30,PLASTIC,.009)
        box(0,.082,0,.174,.022,.256,0x252731,PLASTIC,.004)
        placard((.036,.094,0),.216,.066,(1802,2010,228,58),tilt=-pi/2,roll=-pi/2)
        for k in range(6):
            box(-.012,.094,(k-2.5)*.032,.024,.009,.029,graphite,PLASTIC,.002)
        for s in (-1,1):
            p = V((-.048,.092,s*.094))
            tube(p,p+Y*.018,.015,steel,STEEL)
            ring(p+Y*.017,Y,.015,.004,red if s<0 else zinc,STEEL,12,5)
            nut(p+Y*.019)
            tube((s*.092,-.11,0),(s*.092,.109,0),.003,steel,STEEL)
            nut((s*.092,.106,0),Y,.006)
        box(0,.103,0,.212,.009,.021,0x515156,STEEL,.002)
    box(.573,.656,1.278,.16,.069,.083,0x22242a,PLASTIC,.007)
    for k in range(6):
        x = .513+.024*k
        box(x,.691,1.291,.021,.002,.033,steel,PLASTIC)
        box(x,.693,1.291,.017,.002,.028,ink,PLASTIC)
        box(x,.695,1.291,.01,.001,.006,alloy,PLASTIC)
    curve([(.438,.663,1.345),(.452,.669,1.332),(.511,.651,1.319),(.509,.614,1.258),
           (.501,.624,1.16),(.449,.61,1.082)],.006,0xb72822,RUBBER,8)
    curve([(.437,.66,1.346),(.52,.667,1.37),(.571,.67,1.41),(.581,.642,1.459),
           (.579,.599,1.461)],.0037,0xd73027,RUBBER,8)
    curve([(.562,.669,1.319),(.595,.668,1.324),(.626,.641,1.363),
           (.627,.596,1.403),(.611,.55,1.427)],.007,0x242429,RUBBER,8)
    curve([(.419,.656,1.542),(.45,.659,1.581),(.532,.64,1.605),
           (.614,.608,1.52),(.63,.572,1.304),(.561,.532,1.2)],.009,ink,RUBBER)
    for s in (-1,1):
        curve([(s*.562,.653,.796),(s*.643,.67,.91),(s*.665,.661,1.111),
               (s*.662,.612,1.284),(s*.607,.558,1.398),(s*.591,.499,1.588)],.012,ink,RUBBER)
        for k in range(3):
            y = .692+k*.013
            curve([(s*.126,y,.803),(s*.283,y,.82),(s*.513,y,.871),(s*.583,y-.074,.913),
                   (s*.64,y-.108,1.064)],.004,steel if k==1 else ink,STEEL)
        box(s*.61,.528,1.423,.032,.031,.067,0x1d6c41,PLASTIC,.005)
        # Loom drops, clips and inner wing fasteners.
        for z in (1.078,1.257,1.437):
            nut((s*.685,.657,z))
    for x,z,h,r in [(-.597,.937,.741,.046),(-.601,1.511,.599,.031),(.47,.905,.724,.028)]:
        lathe((x,h,z),Y,[(-.113,r*.7),(-.087,r),(0,r),(.007,r*.72)],0x292831 if h>.73 else 0xcbbf96,PLASTIC,16)
        tube((x,h+.007,z),(x,h+.018,z),r*.92,tyre if h>.63 else 0xc6b990,PLASTIC,14)
    p = V((.395,.642,.839))
    tube(p-Z*.057,p+Z*.064,.119,0x26282a,PAINT,24)
    tube(p+Z*.06,p+Z*.192,.038,steel,CAST,14)
    box(.393,.701,.951,.067,.068,.076,0xc3b99f,PLASTIC,.011)
    tube((.392,.734,.95),(.392,.747,.95),.028,tyre,RUBBER,16)
    box(.569,.688,.928,.117,.072,.149,cast,CAST,.009)
    for k in (-1,1):
        curve([(.517,.696,.928+.021*k),(.479,.707,.928+.021*k),(.457,.675,.967+.026*k),
               (.464,.561,1.061+.017*k)],.009,0x174e9e,PLASTIC,8)
        nut((.601,.724,.93+.049*k))


def build():
    with group('Engine'):
        bodywork()
        long_block()
        intake()
        accessories()
        cooling()
        electrics()
