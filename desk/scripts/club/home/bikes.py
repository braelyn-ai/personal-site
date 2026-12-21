"""Two street bikes, modelled from the rider's photographs in metres."""
from mesh import *
from helmets import helmet

orange, flame = 0xff5100, 0xfd3004
yamaha, cobalt = 0x123eb8, 0x122666
titanium, carbon = 0x908679, 0x252730
golddust = 0xde9b2b


def cowl(stations, color, kind=PAINT, smooth=True):
    """Octagonal sections (z, half-width, underside, crown[, shoulder])."""
    rows = []
    for z, w, low, high, *shoulder in stations:
        h = high-low
        b = shoulder[0] if shoulder else .71
        rows.append([(w*x,low+h*y,z) for x,y in
                     ((-.68,0),(.68,0),(1,.34),(.96,b),(.61,.95),(0,1),(-.61,.95),(-.96,b),(-1,.34),(-.68,0))])
    strip(rows,color,kind,smooth)
    mesh(rows[0],[tuple(reversed(range(9)))],color,kind)
    mesh(rows[-1],[tuple(range(9))],color,kind)


def cheek(points, color, kind=PAINT):
    """Folded, mirrored body panels defined along their crease."""
    for side in (-1,1):
        p = [V((x*side,y,z)) for x,y,z in points]
        centre = sum(p,origin.copy())/len(p)+X*.018*side
        mesh(p+[centre],[(i,(i+1)%len(p),len(p)) for i in range(len(p))],color,kind)


def rotor(x, r, sign):
    # Floating steel discs with a separate carrier, bobbins and drills.
    lathe((x,0,0),X,[(-.003,r*.76),(-.003,r),(.003,r),(.003,r*.76),(-.003,r*.76)],alloy,STEEL,28,False)
    for i in range(8):
        a = i*tau/8
        with group(None,(x,0,0),tilt=a):
            beam((0,.041,0),(0,r*.79,-.025),.011,.016,iron)
            tube((0,r*.777,-.023),(sign*.008,r*.777,-.023),.008,brass,CHROME,8)
    for i in range(28):
        t = i*tau/28
        for ri in (.846,.933):
            a = t + (ri-.84)*1.3
            points = [(x+sign*.0036,r*ri*cos(a)+.0027*cos(j*tau/6),r*ri*sin(a)+.0027*sin(j*tau/6)) for j in range(6)]
            mesh(points,[tuple(range(6))],tyre)


def wheel(front, ktm):
    r, w = (.303,.061) if front else (.318,.094)
    paint = (0xf55308 if ktm else yamaha)
    with group(None,(0,r,.735 if front else -.726)):
        lathe(origin,X,[(w*x,.216+(r-.216)*v) for x,v in
                ((-.77,0),(-.92,.17),(-1,.45),(-.956,.65),(-.81,.788),(-.54,.919),(0,1),
                 (.54,.919),(.81,.788),(.956,.65),(1,.45),(.92,.17),(.77,0))],0x19191c,RUBBER,36,False)
        for i in range(28):
            with group(None,tilt=i*tau/28):
                for s in (-1,1):
                    strip([[(s*w*x,r-y+.0005,z+dz) for dz in (-.002,.002)]
                           for x,y,z in ((.1,.001,0),(.54,(r-.216)*.081,.04),(.8,(r-.216)*.205,.045))],ink)
        lathe(origin,X,[(w*x,a) for x,a in ((-.81,.222),(-.8,.209),(-.656,.207),(-.61,.198),
               (0,.195),(.61,.198),(.656,.207),(.8,.209),(.81,.222))],paint,PAINT,32,False)
        for s in (-1,1):
            ring((s*w*.755,0,0),X,.218,.0026,paint,PAINT,32,4)
        for i in range(5 if ktm else 6):
            with group(None,tilt=i*tau/(5 if ktm else 6)+.16):
                beam((0,.028,0),(0,.111,.025),w*.96,.026,paint,PAINT)
                for s in (-1,1):
                    beam((s*w*.179,.093,.019),(s*w*.45,.195,.015+s*.044),.015,.017,paint,PAINT)
        lathe(origin,X,[(-w*.86,.039),(-w*.44,.054),(w*.44,.054),(w*.86,.039)],iron,STEEL,16)
        for s in (-1,1):
            if front or s<0: rotor(s*w*.91,.159 if front else .119,s)
            tube((0,0,0),(s*(w+.062),0,0),.017,steel,CHROME,10)
            tube((s*(w+.038),0,0),(s*(w+.058),0,0),.027,steel,STEEL,6)
            if front:
                with group(None,(s*.075,.079,-.112),tilt=-.511):
                    box(0,0,0,.063,.098,.047,graphite,PAINT,.009)
                    box(s*.028,0,0,.014,.078,.042,steel,STEEL,.006)
                    for i in (-1,1):
                        tube((s*.03,.027*i,0),(s*.039,.027*i,0),.014,titanium,CHROME,10)


def swingarm(ktm):
    for s in ((1,) if ktm else (-1,1)):
        box(s*.119,.33,-.707,.072,.077,.156,graphite,STEEL,.015)
        for a,b in ((.395,.523),(.306,.323)):
            beam((s*.119,a,-.66),(s*.121,b,-.214),.064,.053,carbon,STEEL)
        for z,y,width in ((-.603,.371,.086),(-.432,.405,.113),(-.267,.418,.149)):
            beam((s*.107,y-width*.5,z-.054),(s*.107,y+width*.5,z+.023),.048,.04,graphite)
        tube((s*.105,.395,-.221),(s*.174,.395,-.221),.06,iron,STEEL,10)
    # Sprocket, exposed chain and guard.
    lathe((.101,.318,-.726),X,[(0,.069),(0,.111),(.009,.111),(.009,.069),(0,.069)],steel,STEEL,24,False)
    for i in range(7):
        a = i*tau/7
        tube((.106,.318,-.726),(.106,.318+.085*cos(a),-.726+.085*sin(a)),.009,graphite,STEEL,6)
    for y,t in ((.212,.353),(.424,.481)):
        beam((.111,y,-.73),(.112,t,-.084),.015,.011,steel)
        for i in range(19):
            f = i/19
            box(.12,y+f*(t-y),-.716+f*.62,.004,.011,.016,titanium,CHROME)
    beam((.12,.457,-.687),(.124,.512,-.223),.048,.023,ink)
    # Offset adjustable rear shock.
    with group(None,(.035,.565,-.353),tilt=.526):
        tube((0,-.153,0),(0,.157,0),.022,steel,CHROME)
        for i in range(8):
            ring((0,i*.022-.08,0),Y,.041,.006,orange if ktm else amber,PAINT,11,4)
    for s in (-1,1):
        beam((.135*s,.427,-.209),(.1*s,.834,-.61),.043,.044,ink)
        beam((.149*s,.689,-.109),(.089*s,.853,-.732),.03,.026,carbon)
        for j in (0,1):
            y, z = .336+j*.196,-.209-j*.252
            beam((s*.132,y+.15,z+.106),(s*.16,y,z),.023,.024,alloy)
            tube((s*.136,y,z),(s*.247,y,z),.017,steel,STEEL,8)
            tube((s*.175,y,z),(s*.243,y,z),.019,tyre,RUBBER,8)
    tube((.142,.347,-.169),(.305,.004,-.244),.012,ink,STEEL,8)
    box(.305,.005,-.244,.066,.01,.067,ink,STEEL,.004)


def engine(ktm):
    # V-twin or forward-canted inline four.
    box(0,.451,.05,.313,.273,.352,iron,STEEL,.028)
    for a in ((.644,-.636) if ktm else (.478,)):
        with group(None,(0,.377,.067),tilt=a):
            width = .188 if ktm else .356
            box(0,.172,.022,width,.245,.173,graphite,STEEL,.016)
            box(0,.298,.022,width+.013,.077,.172,ink,STEEL,.013)
            for i in range(6):
                box(0,.114+i*.026,.022,width+.011,.008,.179,steel,STEEL)
            for s in (-1,1):
                tube((s*width/2,.317,.011), (s*(width/2+.011),.317,.011),.021,alloy,STEEL,8)
    for s in (-1,1):
        for y,z,r in ((.372,-.062,.121),(.42,.095,.075),(.48,-.118,.05)):
            lathe((s*.144,y,z),X*s,[(0,r),(.035,r),(.044,r*.924),(.062,r*.789)],carbon,PAINT,16)
            ring((s*.206,y,z),X,r*.742,.003,graphite,STEEL,16,5)
            if r>.1:
                for i in range(9):
                    a=i*tau/9
                    d, t=y+r*.864*cos(a),z+r*.864*sin(a)
                    tube((.188*s,d,t),(.199*s,d,t),.0055,titanium,CHROME,6)
        for i in range(3):
            y = .522 + i*.027
            curve([(.142*s,y,-.217),(.171*s,y+.054,-.082),(.202*s,y+.011,.049),
                   (.184*s,y,.197),(.134*s,y+.086,.301)],.008,carbon,STEEL)
        color = orange if ktm else titanium
        if ktm:
            a = (.145*s,.503,-.204)
            b = (.165*s,.647,-.134)
            c = (.202*s,.521,-.004)
            d = (.202*s,.716,.119)
            e = (.195*s,.62,.207)
            f = (.108*s,.829,.329)
            for p,q in ((a,b),(a,c),(b,c),(b,d),(c,d),(c,e),(d,e),(e,f),(d,f)):
                tube(p,q,.017,color,PAINT)
        else:
            for a,b,w in (((.152*s,.419,-.194),(.171*s,.652,-.104),.075),
                          ((.171*s,.649,-.104),(.152*s,.794,.274),.114)):
                beam(a,b,.055,w,graphite,STEEL)
            curve([(.175*s,.428,-.193),(.198*s,.609,-.102),(.179*s,.731,.188)],.016,steel,STEEL)
    # Downpipes, collector, side outlet and heat shield.
    for i in range(2 if ktm else 4):
        x = (i-.5)*.084 if ktm else (i-1.5)*.077
        curve([(x,.561,.244),(x,.547,.322),(x,.408,.355),(x,.283,.304),
               (x,.196,.243),(x,.17,.111),(x,.175,-.019)],.026 if ktm else .021,0xbda280,CHROME,9)
    box(0,.207,-.036,.214,.123,.312,titanium,STEEL,.036)
    cowl([(-.208,.103,.155,.208),(.184,.192,.158,.281),(.318,.148,.217,.254)],ink)
    curve([(-.069,.191,-.037),(-.157,.19,-.177),(-.21,.223,-.338),(-.211,.327,-.533)],.034,titanium,CHROME,11)
    lathe((-.21,.275,-.427),(0,.568,-.822),
          [(0,.039),(.051,.071),(.084,.073),(.293,.073),(.342,.058),(.359,.042)],
          graphite if ktm else titanium,CHROME,12)
    tube((-.21,.471,-.713),(-.21,.51,-.766),.042,iron,STEEL,12)
    tube((-.21,.511,-.767),(-.21,.513,-.77),.036,ink,RUBBER,12)
    beam((-.237,.372,-.557),(-.157,.553,-.495),.025,.025,alloy)
    # Radiator, grille, hoses.
    with group(None,(0,.574,.386),tilt=-.196):
        box(0,0,0,.409,.288,.061,tyre,STEEL,.015)
        box(0,0,.033,.391,.261,.008,carbon,STEEL)
        for i in range(17):
            box(0,(i-8)*.015,.043,.356,.004,.004,graphite,STEEL)
        for s in (-1,1):
            box(s*.191,0,.036,.023,.274,.021,iron,STEEL)
            curve([(s*.167,-.109,0),(s*.194,-.139,0),(s*.147,-.231,-.053),
                   (s*.133,-.231,-.165)],.016,tyre,RUBBER,8)


def chassis(ktm):
    shade = ink if ktm else cobalt
    # Fuel tank with knee scallops, brushed filler and pillion pad.
    cowl([(-.189,.081,.692,.829),(-.14,.129,.647,.872),(-.024,.175,.653,.951),
          (.085,.217,.681,.987),(.194,.216,.714,.978),(.268,.163,.761,.921),
          (.319,.094,.788,.871)],0x23252c if ktm else 0x192138)
    tube((0,.982,.133),(0,.993,.133),.06,steel,CHROME,20)
    tube((0,.993,.133),(0,.996,.133),.041,graphite,STEEL,16)
    box(0,.998,.124,.038,.004,.033,alloy,STEEL,.003)
    cheek([(.206,.893,.092),(.144,.852,-.14),(.154,.791,-.129),(.189,.727,.021),
           (.203,.739,.116)],tyre,RUBBER)
    if ktm:
        # Distinct swept triangular shrouds on the Super Duke.
        cheek([(.126,.898,-.11),(.203,.967,.073),(.25,.896,.237),(.26,.555,.437),
               (.223,.605,.281),(.206,.742,.18)],orange)
        cheek([(.158,.913,-.069),(.205,.96,.066),(.253,.897,.241),(.222,.804,.209),
               (.214,.839,.067)],ink)
        cheek([(.225,.689,.225),(.254,.808,.342),(.227,.49,.385)],flame)
    else:
        cheek([(.151,.88,-.093),(.199,.945,.009),(.225,.963,.103),(.228,.916,.231),
               (.187,.856,.327),(.209,.86,.156)],alloy,STEEL)
        cheek([(.224,.912,.167),(.209,.873,.314),(.245,.734,.428),(.229,.545,.412),
               (.212,.641,.225)],cobalt)
        cheek([(.24,.84,.231),(.22,.837,.316),(.252,.728,.431),(.242,.654,.414),
               (.223,.736,.245)],ink,STEEL)
        cheek([(.219,.797,.191),(.237,.716,.316),(.213,.579,.237),(.205,.619,.146)],graphite)
    for s in (-1,1):
        with group(None,(.248*s,.868,.169 if ktm else .086),s*pi/2,roll=.1):
            if ktm:
                placard((0,0,0),.142,.054,(812,534,287,100))
                placard((-.143*s,-.056,0),.11,.039,(1188,532,268,88))
            else:
                tube((0,0,-.038),(0,0,-.005),.033,ink,STEEL,16)
                placard((0,0,-.004),.064,.064,(1500,523,152,152))
        if not ktm:
            placard((s*.19,.224,.098),.162,.041,(898,672,289,63),s*pi/2)
    cowl([(-.898,.061,.9,.946),(-.728,.123,.819,.934),(-.525,.134,.736,.887),
          (-.279,.127,.686,.799),(-.102,.105,.718,.795)],shade)
    cowl([(-.736,.103,.841,.92),(-.538,.132,.789,.901),(-.444,.138,.77,.824),
          (-.291,.159,.74,.818),(-.193,.13,.749,.826),(-.114,.106,.763,.854)],tyre,RUBBER)
    cowl([(-.842,.074,.911,.941),(-.701,.132,.893,.968),(-.579,.144,.881,.944),
          (-.536,.131,.889,.928)],carbon,RUBBER)
    cheek([(.069,.94,-.893),(.144,.89,-.64),(.11,.747,-.421),(.111,.805,-.677)],
          0x352e30 if ktm else yamaha)
    with group(None,(0,.902,-.883),pi,tilt=-.36):
        box(0,0,0,.149,.039,.036,0xcb1423,GLAZE,.008)
        box(0,0,.022,.122,.009,.006,0xcd0e14,LED)
        beam((0,-.01,0),(0,-.099,.071),.029,.026,iron)
        box(0,-.116,.078,.151,.078,.016,ink,STEEL,.006)
        for i in (-1,1):
            tube((0,-.055,.027),(.151*i,-.041,.035),.009,ink)
            ball((.158*i,-.039,.044),(.037,.013,.018),0xd27c1a,GLAZE)


def cockpit(ktm):
    # Upside-down forks, hydraulic lines, triple clamps, stalks.
    for s in (-1,1):
        x=s*.104
        with group(None,(x,.303,.735),tilt=-.415):
            lathe(origin,Y,[(-.037,.037),(.069,.034),(.092,.025),(.271,.025)],steel,CHROME,12)
            lathe(origin,Y,[(.19,.035),(.224,.035),(.245,.032),(.609,.029),(.686,.031),(.701,.029)],
                  carbon if ktm else golddust,PAINT if ktm else CHROME,14)
            for y in (.202,.39,.686):
                ring((0,y,0),Y,.034,.004,iron if y!=.39 else brass,STEEL,12,4)
            box(0,.122,.01,.067,.227,.072,ink,STEEL,.013)
            tube((s*.034,.126,.013),(s*.039,.126,.013),.025,0xec6d18,GLAZE,14)
        curve([(x,.391,.61),(x,.45,.573),(x,.567,.54),(.16*s,.701,.509),(.14*s,.873,.438),
               (.176*s,1.008,.324),(.251*s,1.031,.368)],.006,ink)
        curve([(.062*s,.967,.437),(.122*s,1.006,.39),(.214*s,1.071,.366),(.354*s,1.08,.332)],.014,iron,CHROME,8)
        tube((.24*s,1.071,.36),(.383*s,1.081,.335),.022,tyre,RUBBER,10)
        tube((.223*s,1.067,.364),(.258*s,1.074,.362),.031,ink,STEEL,10)
        box(s*.246,1.089,.349,.029,.017,.031,red)
        curve([(.241*s,1.057,.349),(.254*s,1.053,.397),(.375*s,1.054,.388)],.008,steel,STEEL)
        curve([(.252*s,1.077,.356),(.261*s,1.136,.369),(.364*s,1.203,.355)],.009,ink)
        with group(None,(s*.383,1.224,.348),s*.26,roll=.267*s):
            ball(origin,(.078,.044,.026),ink,PAINT,12,6)
            ball((0,0,-.013),(.072,.037,.019),0x92a6ae,CHROME,12,6)
        tube((.088*s,.878,.537),(.176*s,.872,.561),.011,ink)
        ball((.188*s,.87,.566),(.041,.016,.018),0xd6c49c,GLAZE)
    with group(None,(0,.303,.735),tilt=-.415):
        for h in (.468,.671):
            box(0,h,-.024,.273,.045,.112,graphite,STEEL,.013)
        tube((0,.407,-.036),(0,.711,-.036),.036,steel,STEEL)
    # Front fender arches around the tire.
    strip([[(x,.303+radius*cos(a),.735+radius*sin(a)) for x,radius in
             ((-.074,.29),(-.079,.32),(-.061,.333),(0,.343),(.061,.333),(.079,.32),(.074,.29))]
           for a in [-1.04+j*.122 for j in range(16)]],orange if ktm else 0x102042,PAINT,True)
    with group(None,(0,1.001,.501),tilt=-.934):
        box(0,0,0,.172,.102,.049,ink,STEEL,.012)
        box(0,0,-.026,.155,.081,.013,0x243b45,GLAZE,.004)
        for i in range(8):
            box((i-3.5)*.014,.019,-.034,.009,.011,.003,0x428c98,LED)
    if ktm:
        # Split lens with a central heat sink and two white horseshoes.
        cowl([(.488,.117,.702,.971),(.603,.131,.672,.947),(.659,.108,.697,.932)],carbon,PAINT,False)
        for s in (-1,1):
            mesh([(.011*s,.682,.674),(.108*s,.749,.672),(.137*s,.871,.666),
                  (.023*s,.934,.65),(.025*s,.831,.688)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],0x1e2d38,GLAZE)
            curve([(.026*s,.927,.659),(.113*s,.887,.672),(.132*s,.869,.673),
                   (.106*s,.792,.679),(.068*s,.729,.685)],[.009,.013,.012,.01,.004],0xfffaff,LED,9)
            for i in range(3):
                ball((.056*s,.765+.046*i,.679),(.019,.017,.012),0x82a1aa,GLAZE)
            beam((.09*s,.934,.626),(.057*s,1.037,.511),.06,.062,graphite)
        beam((0,.67,.668),(0,.938,.671),.014,.064,iron)
        for j in range(9): box(0,.712+j*.022,.703,.022,.005,.006,steel)
    else:
        cowl([(.477,.104,.698,.993),(.553,.146,.707,1.005),(.636,.147,.745,.947),
              (.67,.074,.78,.877)],0x101a34)
        for s in (-1,1):
            tube((s*.082,.776,.617),(s*.082,.776,.669),.044,ink,STEEL,14)
            ring((s*.082,.776,.671),Z,.036,.006,steel,STEEL,14,6)
            ball((s*.082,.776,.671),(.035,.035,.02),0x9bd3fc,GLAZE)
            curve([(.132*s,.912,.633),(.067*s,.87,.662),(.043*s,.858,.669),(.023*s,.801,.681)],
                  [.009,.014,.012,.008],0xddefff,LED,8)
            curve([(.149*s,.891,.635),(.041*s,.829,.67),(.042*s,.798,.676)],.008,cobalt,PAINT)
        ball((0,.761,.682),(.044,.032,.026),0xdbefff,LED,14)
        cowl([(.463,.107,.923,1.064),(.499,.121,.901,1.063),(.61,.104,.865,.953),
              (.627,.079,.882,.921)],0x122552)


def build_bikes():
    for ktm, x, z, angle in ((True,-.173,-11.575,-.53),(False,1.646,-11.344,-.571)):
        with group('SuperDuke' if ktm else 'MT10',(x,.003,z),angle,roll=-.067):
            for front in (False,True): wheel(front,ktm)
            swingarm(ktm)
            engine(ktm)
            chassis(ktm)
            cockpit(ktm)
            helmet(not ktm)
