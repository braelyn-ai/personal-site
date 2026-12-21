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


def fairing(corners,color,trim,mark=None,rect=(.08,.18,.91,.74),sheet=DETAIL):
    """Fold a panel from rear to nose. Keep its transfer on the same ruled surface."""
    a,b,c,d=map(V,corners)
    for s in (-1,1):
        def panel_point(u,v,offset):
            p=a.lerp(b,u).lerp(d.lerp(c,u),v)
            return ((p.x+offset+.005*sin(pi*u)*sin(pi*v))*s,p.y,p.z)
        def panel(rows,cols,offset):
            return [panel_point(i/cols,j/rows,offset) for j in range(rows+1) for i in range(cols+1)]
        mesh(panel(4,8,0),quads(5,9),color,PAINT,True)
        mesh(panel(1,1,-.016),quads(2,2),trim,MATTE)
        loop=[a,b,c,d,a]
        strip([[((p.x+delta)*s,p.y,p.z) for p in loop] for delta in (-.016,0)],trim,PAINT)
        if mark is not None:
            x,y,w,h=mark
            u0,v0,u1,v1=rect
            cells=[(i/8,j/4) for j in range(5) for i in range(9)]
            mesh([panel_point(u0+(u1-u0)*u,v0+(v1-v0)*v,.0017) for u,v in cells],
                 quads(5,9),0xffffff,sheet,True,[(x+(1-u if s>0 else u)*w,y+v*h) for u,v in cells])


def studs(p,axis,r,n=6,size=.005):
    a,b=axis_frame(V(axis).normalized())
    for i in range(n):
        angle=i*tau/n
        q=V(p)+(a*cos(angle)+b*sin(angle))*r
        tube(q,q+V(axis)*.004,size,alloy,CHROME,6)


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
            for radius in (.231,.238):
                ring((s*w*.934,0,0),X,radius,.0018,0x353639,RUBBER,32,4)
        tube((0,.195,0),(0,.168,0),.005,tyre,RUBBER,7)
        tube((0,.167,0),(0,.157,0),.0057,steel,STEEL,7)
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
                    placard((.04*s,0,0),.069,.016,(208,1245,301,72),s*pi/2,roll=pi/2,kind=DETAIL)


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
    # Separate forward and rear headers on the LC8, four primaries on the CP4.
    if ktm:
        pipes=[
            [(-.037,.596,.219),(-.081,.536,.295),(-.097,.441,.322),(-.13,.377,.337),
             (-.133,.263,.304),(-.106,.201,.251),(-.072,.182,.129),(-.05,.184,.073)],
            [(-.041,.576,-.093),(-.13,.512,-.183),(-.175,.399,-.195),(-.156,.302,-.23),
             (-.125,.255,-.207),(-.121,.212,-.159),(-.134,.197,-.101)]]
    else:
        pipes=[]
        for i in range(4):
            x=(i-1.5)*.069
            pipes.append([(x,.561,.244),(x,.547,.322),(x,.455,.355),(x,.358,.35),
                          (x*.99,.28,.326),(x*.88,.226,.277),(x*.75,.195,.214),(x*.69,.186,.079)])
    for points in pipes:
        r=.027 if ktm else .022
        curve(points,r,0xae8960,CHROME,12)
        for t in (2,4,5):
            ring(points[t],V(points[t+1])-V(points[t-1]),r,.0019,titanium,CHROME,10,4)
        tube(points[-2],points[-1],r*1.08,steel,CHROME,10)
    box(0,.204,-.026,.251,.123,.331,titanium,STEEL,.03)
    if ktm:
        lathe((-.033,.188,.083),Z,[(-.29,.061),(-.241,.074),(.044,.075),(.083,.052)],steel,CHROME,16)
        curve([(-.157,.205,-.181),(-.185,.186,-.017),(-.175,.205,.226),(-.141,.249,.294),
               (-.135,.338,.316),(-.122,.389,.317),(-.084,.433,.289)],.025,0xb9a692,CHROME,12)
        for s in (-1,1):
            box(s*.138,.187,-.019,.043,.058,.191,steel,STEEL,.014)
    else:
        cowl([(-.208,.103,.155,.205),(.117,.19,.143,.271),(.238,.187,.158,.246),(.298,.146,.197,.235)],0x111830)
    # Segmented upturned exhaust, TIG seams and the titanium end cap.
    link=[(-.069,.191,-.037),(-.147,.213,-.159),(-.2,.226,-.302),
          (-.216,.268,-.417),(-.216,.327,-.533)]
    curve(link,.035,titanium,CHROME,11)
    start=V((-.216,.269,-.415))
    axis=V((-.049,.568,-.822)).normalized()
    length=.387 if ktm else .333
    lathe(start,axis,[(0,.04),(.032,.046),(.059,.069),(.079,.071),
          (length-.061,.071),(length-.016,.057),(length,.048)],
          0x55545a if ktm else 0xbbbab2,STEEL if ktm else CHROME,16)
    for t,r in ((.026,.047),(.067,.071),(.084,.071),(length-.081,.071),(length-.066,.072)):
        ring(start+axis*t,axis,r,.003,graphite if t==.084 else steel,CHROME,14,4)
    tip=start+axis*length
    lathe(tip,axis,[(-.034,.061),(-.021,.063),(.012,.049),(.029,.044),(.029,.035),(.009,.035)],carbon,PAINT,16,False)
    tube(tip,tip+axis*.009,.036,0x0b0c0e,RUBBER,16)
    ring(tip+axis*.029,axis,.041,.002,steel,CHROME,18)
    beam((-.237,.372,-.557),(-.157,.553,-.495),.025,.025,alloy)
    # Side cover hardware, coolant returns, upper frame junctions.
    for s in (-1,1):
        for y,z,r in ((.372,-.062,.121),(.42,.095,.075)):
            studs((.204*s,y,z),X*s,r*.756,7,.0049)
            ring((s*.208,y,z),X,r*.579,.003,0x33343b,STEEL,17,5)
        if ktm:
            placard((.212*s,.372,-.062),.077,.025,(812,534,287,100),s*pi/2,color=0xe0905a)
        else:
            placard((.212*s,.372,-.062),.085,.019,(898,672,289,63),s*pi/2,color=0xb6b8bf)
        curve([(.168*s,.422,.183),(.198*s,.484,.198),(.198*s,.567,.252),(.18*s,.589,.364)],.019,tyre,RUBBER,9)
        tube((.205*s,.458,-.201),(.205*s,.423,-.155),.022,steel,STEEL,10)
        tube((.182*s,.458,-.201),(.221*s,.458,-.201),.026,graphite,STEEL,10)
        tube((.221*s,.458,-.201),(.225*s,.458,-.201),.012,titanium,CHROME,6)
    box(0,.356,.41,.275,.102,.056,ink,STEEL,.013)
    for j in range(6):
        box(0,.318+.014*j,.442,.251,.003,.009,steel,STEEL)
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
        # The outer shrouds sit proud of the radiator, leaving an air duct
        # between the orange wings and the carbon trim behind them.
        cheek([(.144,.831,-.094),(.202,.946,.083),(.234,.927,.23),(.229,.631,.324),
               (.237,.563,.361),(.174,.665,.026)],carbon)
        fairing([(.209,.918,.033),(.264,.835,.284),(.258,.53,.448),(.22,.719,.101)],
                orange,0x861a08,(1334,947,702,134),(.179,.592,.89,.836))
        fairing([(.249,.845,.159),(.261,.862,.222),(.277,.691,.363),(.249,.737,.255)],ink,carbon)
        fairing([(.171,.951,-.029),(.218,.986,.142),(.234,.891,.194),(.192,.854,.017)],
                0x242a34,graphite,(1334,1081,698,122),(.084,.282,.921,.589))
        fairing([(.204,.929,.067),(.273,.908,.238),(.292,.772,.388),(.221,.833,.139)],
                0xff5b0d,flame,(812,534,287,100),(.262,.239,.793,.616),PRINT)
        cheek([(.137,.809,-.108),(.211,.914,.026),(.227,.796,.154),
               (.201,.728,.006),(.123,.69,-.224)],orange)
        cheek([(.289,.779,.387),(.277,.903,.242),(.239,.852,.261),(.242,.751,.333)],flame)
    else:
        # Silver upper tank, twin carbon ram-air inlets and blue tank blades.
        cowl([(-.122,.12,.797,.873),(-.063,.161,.865,.946),(.101,.207,.885,.99),
              (.184,.215,.853,.979),(.262,.168,.835,.951),(.302,.123,.825,.91)],alloy,STEEL)
        cheek([(.184,.827,-.07),(.212,.899,.018),(.219,.93,.201),(.229,.867,.241),
               (.194,.687,.207),(.166,.724,-.056)],0x1d2333)
        fairing([(.21,.932,.005),(.244,.908,.214),(.226,.834,.217),(.178,.872,-.071)],
                0x141928,0x111931,(1480,791,563,153),(.068,.091,.958,.927))
        fairing([(.233,.851,.168),(.279,.881,.327),(.247,.646,.414),(.202,.743,.16)],
                cobalt,0x0b1123)
        fairing([(.218,.747,.208),(.249,.749,.386),(.22,.535,.396),(.213,.579,.254)],
                0x343d52,graphite,(1327,797,166,141),(.11,.336,.661,.821))
        cheek([(.266,.901,.212),(.256,.906,.323),(.235,.801,.387),(.205,.785,.272),
               (.222,.83,.171)],0x121825)
    for s in (-1,1):
        if ktm:
            for x,y,z in ((.278,.895,.231),(.22,.836,.141),(.254,.623,.372)):
                tube(((x-.021)*s,y,z),((x+.005)*s,y,z),.006,steel,CHROME,7)
        else:
            tube((s*.193,.893,-.005),(s*.23,.893,-.005),.025,ink,STEEL,17)
            placard((s*.231,.893,-.005),.048,.048,(1500,523,152,152),s*pi/2)
            # Faceted rim and recessed fins of the ram air scoop.
            with group(None,(s*.221,.866,.34),s*.348,tilt=-.201,roll=.424*s):
                box(0,0,-.013,.115,.138,.093,0x171a20,PAINT,.022)
                box(0,0,.032,.091,.105,.018,0x090b0e,RUBBER,.009)
                for j in range(7):
                    box(0,.0137*(j-3),.043,.08,.003,.008,0x393e4d,STEEL)
                for j in (-1,1):
                    box(j*.047,0,.04,.008,.114,.013,steel,STEEL,.003)
            placard((s*.191,.22,.111),.144,.034,(898,672,289,63),s*pi/2)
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
            box(0,.112,.01,.062,.197,.062,ink,STEEL,.013)
            tube((s*.034,.126,.013),(s*.039,.126,.013),.025,0xec6d18,GLAZE,14)
            tube((s*.031,.035,0),(s*.039,.035,0),.014,graphite,STEEL,10)
            for h in (.242,.617,.672):
                ring((0,h,0),Y,.031,.003,graphite,STEEL,13,5)
            if ktm:
                placard((s*.037,.279,0),.051,.039,(1,1257,174,132),s*pi/2,kind=DETAIL)
            else:
                placard((s*.036,.28,0),.052,.014,(207,1321,298,79),s*pi/2,kind=DETAIL)
            tube((0,.698,0),(0,.718,0),.026,steel,STEEL,6)
            tube((0,.718,0),(0,.722,0),.013,orange if ktm else cobalt,PAINT,6)
        curve([(x,.391,.61),(x,.45,.573),(x,.567,.54),(.16*s,.701,.509),(.14*s,.873,.438),
               (.176*s,1.008,.324),(.251*s,1.031,.368)],.006,ink)
        curve([(.062*s,.967,.437),(.122*s,1.006,.39),(.214*s,1.071,.366),(.354*s,1.08,.332)],.014,iron,CHROME,8)
        tube((.24*s,1.071,.36),(.383*s,1.081,.335),.022,tyre,RUBBER,10)
        tube((.223*s,1.067,.364),(.258*s,1.074,.362),.031,ink,STEEL,10)
        box(s*.246,1.089,.349,.029,.017,.031,red)
        for i in range(7):
            u=i/7
            ring((s*(.271+u*.113),1.073+.008*u,.354-.019*u),(.143*s,.01,-.025),.022,.0014,0x353639,RUBBER,10,4)
        tube((.377*s,1.081,.335),(.409*s,1.083,.33),.023,ink,STEEL,11)
        tube((.408*s,1.083,.33),(.411*s,1.083,.33),.014,steel,STEEL,6)
        curve([(.231*s,1.057,.349),(.24*s,1.053,.394),(.282*s,1.051,.423),(.324*s,1.053,.424),
               (.38*s,1.064,.405)],.007,graphite,STEEL,8)
        ball((.38*s,1.064,.405),(.011,.011,.011),steel,STEEL,8,4)
        box(.205*s,1.071,.375,.047,.046,.069,iron,STEEL,.006)
        curve([(.212*s,1.073,.398),(.162*s,1.048,.479),(.129*s,.995,.51),(.104*s,.894,.461)],.004,tyre,RUBBER,6)
        if s<0:
            tube((-.192,1.092,.408),(-.192,1.151,.408),.028,0xd4a365,GLAZE,12)
            tube((-.192,1.147,.408),(-.192,1.155,.408),.031,ink,STEEL,12)
            ring((-.192,1.106,.408),Y,.028,.002,iron,RUBBER,12,4)
            tube((-.192,1.098,.394),(-.223,1.094,.364),.007,tyre)
        if not ktm:
            # Compact bar-end mirrors on the MT.
            curve([(.384*s,1.079,.331),(.419*s,1.099,.324),(.421*s,1.157,.316)],.009,ink)
            with group(None,(s*.416,1.178,.321),s*.29,roll=.378*s):
                ball(origin,(.062,.043,.018),ink,PAINT,12,6)
                ball((0,0,-.009),(.055,.037,.013),0x92a6ae,CHROME,12,6)
        tube((.088*s,.878,.537),(.176*s,.872,.561),.011,ink)
        ball((.192*s,.87,.561),(.039,.015,.022),ink,PAINT)
        ball((.192*s,.872,.572),(.038,.013,.017),0x918e85,GLAZE)
        for j in range(4):
            box((.174+j*.011)*s,.875,.588,.007,.006,.003,0xb27621,LAMP)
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
        # Recessed TFT, two swivels and an inset speed readout.
        placard((0,0,-.038),.151,.079,(548,1246,494,271),pi,kind=DETAIL)
        for s in (-1,1):
            tube((s*.062,-.077,.027),(s*.062,.008,.027),.01,iron,STEEL,8)
    if ktm:
        # Split lens, cooling spine and two independent faceted reflectors.
        cowl([(.482,.117,.702,.971),(.561,.139,.683,.954),(.625,.128,.704,.923)],ink,PAINT,False)
        for s in (-1,1):
            outline=[(.011,.673,.688),(.064,.702,.683),(.104,.775,.682),(.138,.873,.663),
                     (.031,.937,.638),(.01,.932,.637)]
            rim=[(x*s,y,z) for x,y,z in outline+[outline[0]]]
            strip([[(x,y,z-.067) for x,y,z in rim],rim],graphite,PAINT)
            mesh(rim[:-1]+[(.056*s,.813,.679)],[(i,(i+1)%6,6) for i in range(6)],0x1a232b,GLAZE)
            curve(rim,.0068,ink,RUBBER)
            arc=[(.029*s,.931,.648),(.115*s,.895,.667),(.132*s,.878,.671),
                 (.129*s,.862,.674),(.11*s,.814,.684),(.092*s,.764,.69),(.062*s,.711,.693)]
            curve(arc,.016,0x35373e,STEEL,7)
            curve([(x,y,z+.007) for x,y,z in arc],[.007,.012,.014,.013,.011,.009,.002],0xfffaff,LED,8)
            for i in range(4):
                x=(.039+i*.008)*s
                y=.748+.044*i
                z=.691-i*.005
                box(x,y,z,.041,.03,.019,0x333d48,STEEL,.004)
                for side in (-1,1):
                    box(x+side*.009,y,z+.011,.017,.024,.004,0x11151e,GLAZE,.0018)
                    box(x+side*.009,y+.002,z+.013,.012,.007,.003,0x65819a,CHROME)
                    box(x+side*.009,y+.007,z+.014,.008,.003,.003,0xaacbeb,LAMP)
            beam((.094*s,.928,.593),(.06*s,1.014,.499),.036,.046,graphite)
            curve([(.066*s,.715,.692),(.109*s,.783,.669),(.144*s,.872,.654),(.129*s,.886,.613),
                   (.124*s,.889,.567)],.0064,flame,PAINT,6)
        beam((0,.67,.684),(0,.946,.645),.02,.051,graphite)
        for j in range(13):
            box(0,.708+j*.017,.705-j*.0023,.021,.005,.009,steel if j%3==0 else iron,STEEL)
        cowl([(.464,.091,.921,1.061),(.531,.104,.921,1.021),(.601,.061,.908,.959),
              (.635,.03,.919,.941)],carbon,PAINT,False)
    else:
        # The Yamaha has two dark projector barrels below the running
        # lights and a small, bright driving lamp low in the centre.
        cowl([(.453,.092,.725,.996),(.559,.147,.698,.99),(.628,.13,.709,.936),
              (.668,.044,.744,.871)],0x0b1021)
        for s in (-1,1):
            x=s*.091
            lathe((x,.778,.588),Z,[(0,.047),(.034,.051),(.076,.049),(.081,.045),(.083,.039)],ink,PAINT,18)
            ring((x,.778,.673),Z,.037,.005,graphite,STEEL,18,5)
            ball((x,.778,.67),(.036,.036,.015),0x1e3547,GLAZE,17,7)
            ring((x,.778,.683),Z,.0205,.0021,steel,CHROME,14,4)
            ball((x,.776,.683),(.019,.019,.008),0x111e31,GLAZE,14,5)
            ball((x-.008,.788,.691),(.006,.003,.0015),0xa7c2d1,LAMP,7,4)
            brow=[(.141*s,.928,.612),(.123*s,.917,.64),(.064*s,.886,.67),
                  (.043*s,.873,.678),(.024*s,.819,.689)]
            curve(brow,[.017,.026,.025,.023,.014],0x101421,PAINT,7)
            curve([(x,y,z+.022) for x,y,z in brow],[.004,.011,.012,.01,.004],0xc1ecff,LED,9)
            curve([(.153*s,.902,.605),(.134*s,.883,.632),(.049*s,.837,.675),(.043*s,.798,.676)],
                  [.005,.013,.006,.003],cobalt,PAINT)
            curve([(.145*s,.883,.612),(.124*s,.848,.647),(.068*s,.822,.675)],.006,iron,STEEL)
        tube((0,.753,.62),(0,.753,.678),.05,ink,STEEL,14)
        ring((0,.753,.679),Z,.04,.006,steel,STEEL,16,5)
        ball((0,.754,.684),(.036,.029,.017),0xdbefff,LED,14)
        cowl([(.46,.104,.931,1.066),(.504,.115,.9,1.062),(.587,.112,.897,.98),
              (.640,.071,.862,.917),(.651,.023,.839,.877)],0x132f64,PAINT,False)
        for s in (-1,1):
            for i in (0,1):
                tube((s*(.092-.014*i),1.007-.049*i,.514+.049*i),
                     (s*(.092-.014*i),1.018-.049*i,.526+.049*i),.0062,steel,CHROME,6)


def build_bikes():
    for ktm, x, z, angle in ((True,-.173,-11.575,-.53),(False,1.646,-11.344,-.571)):
        with group('SuperDuke' if ktm else 'MT10',(x,.003,z),angle,roll=-.067):
            for front in (False,True): wheel(front,ktm)
            swingarm(ktm)
            engine(ktm)
            chassis(ktm)
            cockpit(ktm)
            helmet(not ktm)
