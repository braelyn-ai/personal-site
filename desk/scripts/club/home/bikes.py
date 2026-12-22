"""Two street bikes, modelled from the rider's photographs in metres."""
from math import ceil
from mesh import *
from helmets import helmet

orange, flame = 0xff5100, 0xfd3004
yamaha, cobalt = 0x112f93, 0x122666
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


def fairing(corners,color,trim,mark=None,rect=(.08,.18,.91,.74),sheet=DETAIL,finish=PAINT,inlays=(),
            rivets=(),bulge=.005):
    """Fold a panel from rear to nose. Keep its transfer on the same ruled surface."""
    a,b,c,d=map(V,corners)
    for s in (-1,1):
        def panel_point(u,v,offset):
            p=a.lerp(b,u).lerp(d.lerp(c,u),v)
            return ((p.x+offset+bulge*sin(pi*u)*sin(pi*v))*s,p.y,p.z)
        def panel(rows,cols,offset):
            return [panel_point(i/cols,j/rows,offset) for j in range(rows+1) for i in range(cols+1)]
        mesh(panel(6,10,0),quads(7,11),color,finish,True)
        mesh(panel(1,1,-.016),quads(2,2),trim,MATTE)
        loop=[a,b,c,d,a]
        strip([[((p.x+delta)*s,p.y,p.z) for p in loop] for delta in (-.016,0)],trim,PAINT)
        for u,v,r in rivets:
            p=V(panel_point(u,v,0))
            tube(p-s*X*.009,p+s*X*.001,r,ink,RUBBER,12)
            tube(p+s*X*.001,p+s*X*.002,r*.57,steel,STEEL,8)
            tube(p+s*X*.002,p+s*X*.003,r*.31,ink,MATTE,6)
        for i,(outline,tint) in enumerate(inlays):
            # Paired edges in panel coordinates, following each fairing's crease.
            path = []
            for lo,hi in zip(outline,outline[1:]):
                steps = max(1,ceil(12*max((V(p)-V(q)).length for p,q in zip(lo,hi))))
                for j in range(steps):
                    path.append([V(p).lerp(V(q),j/steps) for p,q in zip(lo,hi)])
            path.append(outline[-1])
            strip([[panel_point(u,v,.0015+.0009*i) for u,v in row] for row in path],tint,PAINT,True)
        if mark is not None:
            x,y,w,h=mark
            u0,v0,u1,v1=rect
            cells=[(i/8,j/4) for j in range(5) for i in range(9)]
            mesh([panel_point(u0+(u1-u0)*u,v0+(v1-v0)*v,.0024+.0009*len(inlays)) for u,v in cells],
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
                 (.54,.919),(.81,.788),(.956,.65),(1,.45),(.92,.17),(.77,0))],0x18181a,RUBBER,56,False)
        # Sweep the tread grooves on the tyre crown with the same radius
        # profile as its sidewalls. Alternate a long and a short cut.
        for i in range(24):
            with group(None,tilt=i*tau/24):
                for s in (-1,1):
                    groove=[]
                    for x,loss,t,b in ((.119,.018,0,.001),(.34,.051,.056,.006),(.54,.081,.131,.009),
                                       (.7,.159,.178,.009),(.81,.212,.193,.003)):
                        rad=r-(r-.216)*loss+.00053
                        groove.append([(s*w*x,rad*cos(a),rad*sin(a)) for a in (t-b,t+b)])
                    strip(groove[i%2:],0x09090b,RUBBER)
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
        tone=graphite if ktm else 0x929596
        box(s*.119,.325,-.694,.072,.079,.157,tone,STEEL,.015)
        if ktm:
            for a,b in ((.395,.523),(.306,.323)):
                beam((s*.119,a,-.66),(s*.121,b,-.214),.064,.053,carbon,STEEL)
            for z,y,width in ((-.603,.371,.086),(-.432,.405,.113),(-.267,.418,.149)):
                beam((s*.107,y-width*.5,z-.054),(s*.107,y+width*.5,z+.023),.048,.04,graphite)
        else:
            # Cast alloy swingarm. The reinforcing ribs diverge either
            # side of the window where it clears the rear suspension.
            with group(None,(s*.117,.324,-.688),tilt=-.245):
                cowl([(0,.03,-.034,.036),(.131,.032,-.041,.051),
                      (.216,.033,-.06,.08),(.248,.028,-.039,.074)],tone,STEEL,False)
                for y,a in ((.049,.093),(-.034,-.083)):
                    beam((0,y,.19),(0,a,.415),.048,.056,tone,STEEL)
                beam((0,.091,.415),(0,-.071,.456),.058,.064,tone,STEEL)
                box(s*.033,.008,.148,.002,.023,.085,ink,STEEL)
                for j in range(3): box(s*.035,.015-.006*j,.148,.001,.002,.065,alloy)
        box(s*.157,.32,-.713,.01,.057,.091,iron,STEEL,.006)
        tube((s*.156,.318,-.726),(s*.168,.318,-.726),.025,steel,CHROME,14)
        tube((s*.168,.318,-.726),(s*.174,.318,-.726),.018,graphite,STEEL,6)
        tube((s*.174,.318,-.726),(s*.175,.318,-.726),.009,ink)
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
    with group(None,(.035 if ktm else -.018,.565,-.353),tilt=.526):
        tube((0,-.153,0),(0,.157,0),.022,steel,CHROME)
        coil=[(.039*cos(tau*i/12),-.095+i*.0018,.039*sin(tau*i/12)) for i in range(99)]
        curve(coil,.0065,orange if ktm else 0xffc131,PAINT,5)
        for y in (-.099,.089):
            tube((0,y,0),(0,y+.021,0),.047,graphite,STEEL,12)
        if not ktm:
            tube((-.101,-.056,0),(-.101,.062,0),.028,golddust,CHROME,14)
            tube((-.101,.061,0),(-.101,.093,0),.03,iron,STEEL)
            beam((0,.087,0),(-.104,.087,0),.021,.025,iron,STEEL)
    for s in (-1,1):
        beam((.135*s,.427,-.209),(.1*s,.834,-.61),.043,.044,ink)
        beam((.149*s,.689,-.109),(.089*s,.853,-.732),.03,.026,carbon)
        for j in (0,1):
            y, z = .336+j*.196,-.209-j*.252
            for run in (-.076,.106):
                beam((s*.132,y+.15,z+run),(s*.16,y,z),.023,.024,graphite,STEEL)
                tube((s*.126,y+.15,z+run),(s*.147,y+.15,z+run),.011,steel,CHROME,7)
            tube((s*.136,y,z),(s*.247,y,z),.017,steel,STEEL,8)
            for i in range(8):
                ring(((.183+.008*i)*s,y,z),X,.0165,.002,alloy,STEEL,8,4)
        curve([(.188*s,.348,-.172),(.207*s,.303,-.143),(.206*s,.302,-.063)],
              .006,steel,CHROME,7)
        tube((s*.2,.302,-.063),(s*.238,.302,-.063),.0085,alloy,STEEL,9)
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
        cowl([(-.208,.103,.155,.205),(.117,.165,.143,.254),(.238,.166,.158,.246),(.298,.146,.197,.235)],0x111830)
    # Segmented upturned exhaust, TIG seams and the titanium end cap.
    link=[(-.069,.191,-.037),(-.147,.213,-.159),(-.2,.226,-.302),
          (-.216,.268,-.417),(-.216,.327,-.533)]
    curve(link,.035,titanium,CHROME,11)
    start=V((-.216,.269,-.415))
    axis=V((-.049,.568,-.822) if ktm else (-.049,.461,-.886)).normalized()
    length=.387 if ktm else .309
    ends=[(length-.061,.071),(length-.016,.057),(length,.048)] if ktm else [(length-.062,.071)]
    lathe(start,axis,[(0,.04),(.032,.046),(.059,.069),(.079,.071),*ends],
          0x55545a if ktm else 0xb9b6ad,STEEL,22,caps=ktm)
    for t,r in ((.026,.047),(.067,.071),(.084,.071),(length-.081,.071),(length-.066,.072)):
        ring(start+axis*t,axis,r,.003,graphite if t==.084 else steel,CHROME,14,4)
    tip=start+axis*length
    if ktm:
        lathe(tip,axis,[(-.034,.061),(-.021,.063),(.012,.049),(.029,.044),(.029,.035),(.009,.035)],carbon,PAINT,16,False)
        tube(tip,tip+axis*.009,.036,0x0b0c0e,RUBBER,16)
        ring(tip+axis*.029,axis,.041,.002,steel,CHROME,18)
    else:
        # Short slash-cut Austin Racing can with a rolled black rim.
        n=axis.cross(-X).normalized()
        out=n.cross(axis)
        def wall(t,a,r):
            return start+axis*t+(out*cos(a)+n*sin(a))*r
        strip([[wall(t+nose*cos(a*.5)**2,a,.071+delta) for a in [tau*i/24 for i in range(25)]]
               for t,nose,delta in ((length-.064,0,.001),(length-.049,0,.001),(length-.027,.061,-.008),
                                     (length-.028,.062,-.017),(length-.085,0,-.021))],ink,STEEL,True)
        tube(tip-.082*axis,tip-.075*axis,.054,0x060609,RUBBER,20)
        cells=[(i/8,j/6) for j in range(7) for i in range(9)]
        mesh([wall(.222-u*.124,.33-v*.63,.0725) for u,v in cells],
             quads(7,9),0xffffff,DETAIL,True,[(1029+372*u,1544+116*v) for u,v in cells])
        for sign in (-1,1):
            direction=out*.77+n*.64*sign
            p=start+direction*.051
            beam(p-axis*.033-direction*.026,p-axis*.033,.004,.004,iron,STEEL)
            curve([p+axis*(i*.00071-.034)+X*(.004*cos(i*pi/3))+Y*(.004*sin(i*pi/3))
                   for i in range(115)],.00125,steel,CHROME,4)
            for t in (.074,.246):
                tube(wall(t,sign*.59,.07),wall(t,sign*.59,.074),.003,steel,CHROME,6)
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


def bolster(sections,profile,color,finish):
    """Soft cross sections with a round shoulder and a tucked-under seam."""
    rails=[V(p) for p in sections]
    def cross(p):
        z,w,lo,hi=p
        return [(w*x,lo+(hi-lo)*y,z) for x,y in profile]
    rows = []
    for i,(p,q) in enumerate(zip(rails,rails[1:])):
        r,s=rails[max(0,i-1)],rails[min(len(rails)-1,i+2)]
        for t in (0,1/3,2/3):
            rows.append(cross(p+.5*t*(q-r+t*((2*r-5*p+4*q-s)+t*(3*(p-q)+s-r)))))
    rows.append(cross(rails[-1]))
    strip(rows,color,finish,True)
    n=len(profile)-1
    mesh(rows[0],[tuple(reversed(range(n)))],color,finish)
    mesh(rows[-1],[tuple(range(n))],color,finish)
    return rows


def saddle(ktm):
    # The long MT saddle has a step under the passenger pad. The KTM
    # tail subframe rises much more sharply under its separate seat.
    cowl([(-.901,.061,.9,.946),(-.754,.119,.828,.928),(-.552,.124,.741,.871),
          (-.279,.127,.686,.799),(-.102,.105,.718,.794)],0x11131b)
    cheek([(.069,.94,-.893),(.124,.871,-.64),(.116,.747,-.421),(.111,.805,-.677)],
          0x302529 if ktm else 0x151721)
    profile=[(-.67,0),(.67,0),(.945,.093),(.995,.357),(1,.57),(.944,.756),
             (.806,.91),(.61,.97),(0,1),(-.61,.97),(-.806,.91),(-.944,.756),
             (-1,.57),(-.995,.357),(-.945,.093),(-.67,0)]
    driver=[(-.63,.118,.818,.914),(-.536,.142,.785,.914),(-.472,.15,.761,.875),
            (-.394,.158,.736,.831),(-.305,.146,.724,.812),(-.21,.117,.729,.824),
            (-.147,.094,.743,.851),(-.127,.075,.771,.852)]
    passenger=[(-.855,.075,.902,.937),(-.817,.093,.891,.958),(-.729,.121,.873,.968),
               (-.642,.139,.861,.959),(-.578,.147,.862,.951),(-.536,.142,.879,.924)]
    for pad in (driver,passenger):
        rows=bolster(pad,profile,0x1d1c20,HIDE)
        for k in (6,10):
            curve([row[k] for row in rows],.0024,0x464448,HIDE,5)
            curve([V(row[k])+Y*.003 for row in rows],.00095,0xb7af9d,FABRIC,4)
        if pad is passenger and not ktm:
            strip([[(x*1.013,y+.004,z) for x,y,z in row[3:14]] for row in rows[8:11]],0x252327,HIDE,True)
            for i in (8,10):
                curve([V(p)+.005*Y for p in rows[i][3:14]],.0015,iron,HIDE,5)


def tank(ktm):
    profile=[(-.67,0),(.67,0),(.89,.043),(.982,.28),(1,.56),(.968,.707),(.905,.82),
             (.738,.925),(.49,.976),(.207,.995),(0,1),(-.207,.995),(-.49,.976),
             (-.738,.925),(-.905,.82),(-.968,.707),(-1,.56),(-.982,.28),(-.89,.043),(-.67,0)]
    stations=[(-.18,.076,.719,.834),(-.138,.108,.693,.862),(-.095,.148,.69,.906),
              (-.015,.183,.694,.96),(.084,.209,.716,.991),(.145,.213,.739,.993),
              (.207,.201,.754,.978),(.284,.146,.793,.94),(.325,.085,.815,.9)]
    rows=bolster(stations,profile,0xb4b2ae if ktm else 0xd4d8dc,PAINT)
    # Recessed, bolted filler with a hinged latch.
    tube((0,.983,.126),(0,.995,.126),.062,ink,RUBBER,28)
    lathe((0,.995,.126),Y,[(0,.059),(.003,.056),(.003,.044),(.001,.043)],alloy,STEEL,28)
    tube((0,.996,.126),(0,.999,.126),.042,graphite,STEEL,24)
    box(0,1,.119,.034,.005,.033,alloy,STEEL,.003)
    box(0,1.003,.12,.021,.002,.003,graphite)
    studs((0,.999,.126),Y,.051,7,.0034)
    if ktm:
        for s in (-1,1):
            # Thin tank grip tucked along the bottom of the silver panel.
            k=3 if s>0 else 15
            strip([[(x+s*.003,y,z) for x,y,z in row[k:k+3]] for row in rows[2:9]],0x262524,RUBBER,True)
    else:
        def protector(rail,offset):
            return [(x+offset*(1 if x>0 else -1),y+.002,z) for x,y,z in rail]
        for s in (-1,1):
            # Textured knee grips and the black panel around the airbox.
            k=3 if s>0 else 14
            strip([protector(r[k:k+4],.0025) for r in rows[2:10]],carbon,CARBON,True)
            strip([protector(r[k-1:k+5],.003) for r in rows[15:]],0x12141c,PAINT,True)
            for j in (5,7,9):
                curve(protector(rows[j][k:k+4],.004),.0014,0x4a4749,RUBBER,5)
            curve([protector(row[k:k+4],.004)[-1 if s>0 else 0] for row in rows[16:22]],
                  .007,yamaha,PAINT,6)
        # Fit the pad and the transfer to the double curvature of the tank.
        def crown(i,x,offset):
            row=rows[i]
            p=next(V(a).lerp(V(b),(abs(x)-a[0])/(b[0]-a[0]))
                   for a,b in zip(row[10:6:-1],row[9:5:-1]) if b[0]>=abs(x))
            return V((x,p.y+offset,p.z))
        for a,b,w in ((2,4,.042),(4,6,.035),(6,8,.029),(8,10,.041)):
            rails=[]
            for i,width in ((a,w*.69),(a+1,w),(b,w*.91)):
                rails.append([crown(i,j*width/4,.0026) for j in range(-4,5)])
            strip(rails,0x19191b,CARBON,True)
            for s in (-1,1):
                curve([rail[4+2*s] for rail in rails],.00115,0x3c3a3b,RUBBER,5)
        cells=[(i/8,j/3) for j in range(4) for i in range(9)]
        mesh([crown(10,.091*(.5-u),.0019).lerp(crown(11,.091*(.5-u),.0019),.94-v*.607)
              for u,v in cells],quads(4,9),0xffffff,DETAIL,True,
              [(1037+330*u,1671+66*v) for u,v in cells])
        mesh([crown(8,.051*(.5-u),.0042).lerp(crown(9,.051*(.5-u),.0042),.9-v*.45)
              for u,v in cells],quads(4,9),0xffffff,DETAIL,True,
              [(1436+580*u,1542+105*v) for u,v in cells])


def chassis(ktm):
    saddle(ktm)
    tank(ktm)
    if ktm:
        # The lightning-shaped black and silver cut runs from the tank
        # to a point ahead of the radiator. A narrow air gap divides the fins.
        cheek([(.123,.826,-.161),(.191,.911,.022),(.218,.865,.218),
               (.198,.601,.344),(.176,.69,-.027)],0x151619,CARBON)
        fairing([(.138,.799,-.155),(.218,.93,.12),(.25,.829,.236),(.165,.703,-.104)],
                orange,0x8c1d08,inlays=[
                    ([[(.064,.21),(.086,.21)],[(.7,.34),(.92,.077)],[(.95,.38),(.96,.205)]],0x383338),
                    ([[(.38,.29),(.389,.299)],[(.759,.39),(.96,.188)],[(.961,.41),(.972,.321)]],alloy)])
        fairing([(.204,.899,.027),(.275,.868,.248),(.248,.533,.458),(.213,.689,.022)],
                orange,flame,inlays=[
                  ([[(.05,.34),(.079,.354)],[(.421,.246),(.538,.295)],
                    [(.743,.237),(.609,.426)],[(.986,.917),(.976,.953)]],0x171518),
                  ([[(.074,.796),(.093,.834)],[(.456,.687),(.582,.779)],
                    [(.685,.515),(.773,.805)],[(.804,.35),(.876,.586)],
                    [(.984,.04),(.972,.164)]],alloy),
                  ([[(.339,.83),(.366,.836)],[(.704,.661),(.773,.692)],
                    [(.889,.268),(.91,.258)],[(.964,.066),(.964,.071)]],0x232227)])
        cheek([(.27,.848,.204),(.296,.884,.249),(.279,.781,.342),
               (.269,.753,.315),(.248,.781,.255)],flame)
        fairing([(.271,.882,.184),(.292,.88,.25),(.267,.789,.326),(.267,.819,.225)],
                0xff670b,orange)
        for s in (-1,1):
            for x,y,z in ((.274,.865,.222),(.197,.815,-.017),(.24,.839,.133)):
                tube(((x-.021)*s,y,z),((x+.005)*s,y,z),.006,steel,STEEL,7)
                tube(((x+.005)*s,y,z),((x+.006)*s,y,z),.003,ink,MATTE,5)
    else:
        # MT-10 SP. Gloss black shoulders above the woven cooler guards,
        # with two separate cobalt speed blocks on each side.
        cheek([(.17,.821,-.037),(.202,.923,.057),(.217,.936,.232),
               (.224,.867,.334),(.211,.708,.239),(.17,.712,-.061)],0x161926)
        fairing([(.223,.918,.012),(.256,.944,.328),(.261,.818,.403),(.223,.788,.108)],
                0x0e1420,0x101521,(1436,1542,580,105),(.18,.713,.659,.869),bulge=.016,
                inlays=[
                  ([[(.109,.7),(.187,.913)],[(.443,.693),(.45,.917)],
                    [(.733,.715),(.762,.914)],[(.832,.704),(.84,.72)]],0x1336a4)])
        fairing([(.206,.687,-.015),(.236,.801,.231),(.244,.613,.353),(.204,.536,.114)],
                0x2a2d34,0x13141a,(1436,1542,580,105),(.409,.416,.884,.536),finish=CARBON,
                rivets=[(.137,.319,.011),(.838,.135,.009),(.388,.814,.009)],bulge=.013,
                inlays=[
                  ([[(.323,.424),(.405,.587)],[(.893,.406),(.909,.555)],
                    [(.969,.513),(.903,.889)]],0x104fbe),
                  ([[(.401,.598),(.418,.639)],[(.863,.568),(.83,.628)]],0xc4d0e6)])
        # Matte side deflectors with recessed quarter-turn fasteners.
        fairing([(.211,.799,.232),(.238,.75,.379),(.21,.435,.433),(.216,.506,.313)],
                0x191c25,ink,rivets=[(.718,.304,.015),(.71,.79,.016)])
        for s in (-1,1):
            tube((s*.213,.871,.103),(s*.241,.871,.103),.029,steel,CHROME,24)
            tube((s*.24,.871,.103),(s*.243,.871,.103),.027,ink,STEEL,24)
            placard((s*.244,.871,.103),.051,.051,(1500,523,152,152),s*pi/2)
            # Faceted rim and recessed fins of the ram air scoop.
            with group(None,(s*.208,.851,.35),s*.348,tilt=-.201,roll=.424*s):
                box(0,0,-.013,.105,.114,.093,0x171a20,PAINT,.022)
                box(0,0,.032,.076,.084,.013,0x090b0e,RUBBER,.009)
                for j in range(7):
                    box(0,.01*(j-3),.04,.073,.002,.006,0x393e4d,STEEL)
        # Belly pan returns around both sides of the collector.
        fairing([(.158,.258,-.144),(.19,.278,.219),(.188,.165,.225),(.161,.153,-.066)],
                0x13151a,ink,(1440,1676,500,70),(.442,.419,.872,.792))
    with group(None,(0,.902,-.883),pi,tilt=-.36):
        box(0,0,0,.149,.039,.036,0xcb1423,GLAZE,.008)
        box(0,0,.022,.122,.009,.006,0xcd0e14,LED)
        for s in (-1,1):
            # Flush indicators sharing the tail-light lens.
            box(.067*s,.002,.019,.016,.02,.006,0xd95619,LENS,.003)
            tube((.065*s,-.013,.018),(.065*s,-.013,.02),.002,steel,STEEL,6)
    flip_plate(ktm)


def flip_plate(ktm):
    # Short pivot directly below the tail. Fold each number plate in toward
    # the wheel, leaving open air between the tyre and the pillion pad.
    with group(None,(0,.844,-.86),pi):
        for s in (-1,1):
            x = .045*s
            beam((x,.049,-.041),(x,0,0),.014,.016,iron,STEEL)
            tube((x,0,0),(x+s*.012,0,0),.011,ink,STEEL,10)
            tube((x+s*.011,0,0),(x+s*.015,0,0),.006,steel,CHROME,6)
        tube((-.044,0,0),(.044,0,0),.006,iron,STEEL,10)
        with group(None,tilt=1.22 if ktm else 1.16):
            box(0,-.049,0,.187,.104,.007,0x151619,STEEL,.002)
            box(0,-.049,.004,.18,.1,.002,steel,STEEL)
            placard((0,-.049,.0055),.179,.098,(683 if ktm else 338,1546,324,169),kind=DETAIL)
            for s in (-1,1):
                for h in (-.009,-.089):
                    tube((.074*s,h,-.005),(.074*s,h,.008),.0042,steel,STEEL,7)
                    tube((.074*s,h,.008),(.074*s,h,.0086),.0019,ink,MATTE,6)
                beam((s*.032,0,-.006),(s*.074,-.066,-.006),.008,.005,ink,STEEL)
            box(0,.002,.009,.056,.012,.014,ink,STEEL,.003)
            box(0,-.005,.009,.036,.003,.006,0xffd68c,LAMP)


def flyscreen(ktm):
    # The crease at the nose runs outwards and up towards the grips.
    # Each row follows the hem, outer shoulder and ridge of one wing.
    tint, finish = (0x22232b,CARBON) if ktm else (0x122bb8,PAINT)
    panel = [
        [(0,.926,.673),(.046,.937,.644),(.113,.961,.575)],
        [(0,.934,.676),(.049,.945,.646),(.114,.969,.574)],
        [(0,.966,.636),(.082,.973,.609),(.127,1.006,.537)],
        [(0,1.029,.534),(.074,1.048,.526),(.115,1.055,.489)],
        [(0,1.042,.511),(.061,1.054,.497),(.109,1.058,.48)],
    ] if ktm else [
        [(0,.828,.728),(.041,.862,.701),(.137,.912,.552)],
        [(0,.842,.733),(.065,.877,.691),(.156,.918,.532)],
        [(0,.875,.713),(.096,.907,.656),(.17,.957,.512)],
        [(0,.999,.609),(.118,1.018,.569),(.175,1.057,.469)],
        [(0,1.015,.593),(.093,1.053,.534),(.165,1.068,.469)],
    ]
    for s in (-1,1):
        half=[[(s*x,y,z) for x,y,z in row] for row in panel]
        inner=[[V(p)-Z*.009-Y*.007 for p in row] for row in half]
        strip(half,tint,finish,True)
        strip(inner,0x0b0c13,PAINT,True)
        for k in (0,-1):
            strip([inner[k],half[k]],ink,RUBBER)
        strip([[row[2] for row in wing] for wing in [inner,half]],tint,finish)
        # Rubber mounting grommets, each with a recessed socket.
        for j in (2,3):
            p=V(half[j][1])
            n=V((s*.39,.67,.67)).normalized()
            tube(p-n*.021,p+n*.003,.011,ink,RUBBER,12)
            tube(p+n*.003,p+n*.005,.0064,steel,STEEL,10)
            tube(p+n*.005,p+n*.006,.0037,ink,STEEL,6)
        curve([V(p)-Z*.014-Y*.016 for p in half[0]],.009,ink,RUBBER)
        if ktm:
            strip([[(.111*s,.982,.565),(.109*s,1.003,.538)],
                   [(.13*s,1.026,.52),(.132*s,1.061,.509)]],orange,PAINT)
        else:
            strip([[(.156*s,.918,.532),(.096*s,.907,.656),(.05*s,.87,.689)],
                   [(.15*s,.882,.551),(.086*s,.887,.651),(.044*s,.843,.702)]],cobalt,PAINT,True)


def projector_mask():
    # Paired compact projector lenses under a blue upper shell. Leave
    # a gap between the two light pods exposing the black centre housing.
    cowl([(.442,.096,.748,.964),(.537,.114,.727,.971),(.63,.096,.748,.907),
          (.689,.023,.752,.863)],0x0d111b,PAINT,False)
    for s in (-1,1):
        x=s*.094
        lathe((x,.788,.544),Z,[(0,.043),(.073,.043),(.122,.04),(.13,.032)],ink,PAINT,15)
        ring((x,.788,.673),Z,.028,.005,0x10131d,STEEL,18,5)
        ring((x,.788,.676),Z,.022,.0018,steel,CHROME,18,5)
        ball((x,.788,.677),(.022,.021,.014),0x1d2b37,GLAZE,17,7)
        ball((x,.788,.687),(.013,.013,.006),0x101a2d,GLAZE,14,5)
        for t in (-1,1):
            box(x+t*.007,.791,.693,.009,.007,.002,0xb7c2ce,GLAZE,.0006)
        ball((x-.007,.798,.691),(.0045,.002,.0015),0xb9cddb,LAMP,7,4)
        # Undercut eyebrows and tiny, recessed running lights.
        brow=[(.164*s,.868,.569),(.145*s,.853,.616),(.121*s,.847,.663),
              (.079*s,.84,.688),(.041*s,.823,.7),(.025*s,.805,.696)]
        curve(brow,[.014,.021,.022,.021,.019,.011],0x090d19,PAINT,8)
        curve([(x,y,z+.016) for x,y,z in brow],[.001,.004,.004,.004,.002,.001],0x7d9bb4,LENS,6)
        # Form a narrow aperture around each lens. The top rail wraps
        # back around the fork in the same blue as the bolt-on screen.
        top=[(.054,.816,.706),(.084,.835,.707),(.13,.847,.697),
             (.161,.855,.652),(.176,.864,.555)]
        lip=[(.054,.811,.705),(.079,.807,.711),(.12,.817,.701),
             (.148,.812,.654),(.161,.824,.555)]
        lower=[(.054,.811,.696),(.078,.765,.69),(.118,.755,.681),
               (.137,.773,.642),(.149,.789,.57)]
        def mirror(rail):
            return [(x*s,y,z) for x,y,z in rail]
        strip([mirror(top),mirror(lip)],0x112fb6,PAINT)
        strip([mirror(lip),mirror([(x,y-.004,z-.038) for x,y,z in lip])],0x101833,PAINT)
        strip([mirror(lip[2:]),mirror(lower[2:])],0x11288a,PAINT)
        strip([mirror(top),mirror([(x,y+.01,z-.052) for x,y,z in top])],0x1838c8,PAINT)
        curve(mirror(lower),.005,graphite,STEEL,7)
        beam((.115*s,.755,.576),(.064*s,.749,.669),.021,.031,ink)
        curve([(.055*s,.782,.655),(.064*s,.749,.681),(.125*s,.749,.65),(.149*s,.781,.61)],
              .007,0x161b29,PAINT,7)


def front_trim(ktm):
    # Short, close-fitting fork trim. It tapers to a point on the nose.
    def arch(u,t,lift=0):
        a=-.845+t*(1.73-.174*u*u)
        r=.339-.022*u*u+lift
        return (.075*u,.303+r*cos(a),.735+r*sin(a))
    strip([[arch(k/5,j/16) for k in range(-5,6)] for j in range(17)],0x11141b,PAINT,True)
    for s in (-1,1):
        edge=[arch(s,j/16) for j in range(17)]
        strip([edge,[(x,y-.025,z-.01) for x,y,z in edge]],0x111318,PAINT,True)
        cheek0=[(s*x,y,z) for x,y,z in ((.075,.615,.69),(.076,.575,.762),(.073,.495,.713),
                                           (.073,.451,.67),(.071,.489,.6),(.073,.586,.565))]
        mesh(cheek0,[tuple(range(6))],0x11141c,PAINT)
        if ktm:
            strip([[arch(u*s,t,.0018) for u in (left,1)] for left,t in
                   ((1,.17),(.67,.366),(.53,.554),(.72,.675),(.28,.786),(0,.867),(0,.94),(0,1))],orange,PAINT,True)
    if not ktm:
        # Project the two marks onto the curve, with the Pirelli strip on top.
        cells=[(i/12,j/5) for j in range(6) for i in range(13)]
        mesh([arch((u-.5)*1.46,.776+.095*v,.0016) for u,v in cells],
             quads(6,13),0xffffff,DETAIL,True,[(5+316*u,1542+161*v) for u,v in cells])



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
        curve([(.049*s,1.026,.394),(.112*s,1.026,.39),(.146*s,1.035,.382),
               (.191*s,1.063,.369),(.214*s,1.071,.366),(.354*s,1.08,.332)],.014,ink,STEEL,10)
        tube((.24*s,1.071,.36),(.383*s,1.081,.335),.022,tyre,RUBBER,10)
        tube((.223*s,1.067,.364),(.258*s,1.074,.362),.031,ink,STEEL,10)
        if s<0:
            box(s*.246,1.101,.349,.023,.013,.028,red,PAINT,.003)
            box(s*.246,1.108,.346,.012,.001,.005,milk)
        else:
            for j in range(3):
                box(s*.241,1.092+j*.004,.337+j*.012,.025,.009,.01,graphite,STEEL,.002)
                box(s*.241,1.097+j*.004,.337+j*.012,.006,.001,.003,milk)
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
            tube((-.192,1.092,.408),(-.192,1.151,.408),.028,0x58231a,GLAZE,12)
            tube((-.192,1.147,.408),(-.192,1.155,.408),.031,ink,STEEL,12)
            ring((-.192,1.106,.408),Y,.028,.002,iron,RUBBER,12,4)
            tube((-.192,1.098,.394),(-.223,1.094,.364),.007,tyre)
        # Weighted, bare bar ends on both bikes.
        tube((.411*s,1.083,.33),(.414*s,1.083,.33),.009,ink,RUBBER,10)
        tube((.088*s,.878,.537),(.176*s,.872,.561),.011,ink)
        ball((.192*s,.87,.561),(.039,.015,.022),ink,PAINT)
        ball((.192*s,.872,.572),(.038,.013,.017),0x918e85,GLAZE)
        for j in range(4):
            box((.174+j*.011)*s,.875,.588,.007,.006,.003,0xb27621,LAMP)
        # Two-piece riser bolted into the upper triple clamp.
        tube((.055*s,.897,.42),(.055*s,1.022,.395),.019,ink,STEEL,12)
        box(.055*s,1.021,.395,.034,.029,.064,graphite,STEEL,.006)
        box(.055*s,1.039,.395,.031,.013,.067,ink,STEEL,.004)
        for z in (.371,.419):
            tube((.055*s,1.045,z),(.055*s,1.049,z),.007,alloy,CHROME,10)
            tube((.055*s,1.049,z),(.055*s,1.05,z),.004,iron,STEEL,6)
    tube((-.075,1.026,.394),(.075,1.026,.394),.015,ink,STEEL,12)
    with group(None,(0,.303,.735),tilt=-.415):
        for h in (.468,.671):
            box(0,h,-.024,.273,.045,.112,graphite,STEEL,.013)
        tube((0,.458,-.036),(0,.711,-.036),.032,ink,STEEL)
        tube((0,.711,-.036),(0,.717,-.036),.024,steel,CHROME,12)
        tube((0,.717,-.036),(0,.719,-.036),.019,ink,STEEL,10)
        box(0,.72,-.036,.022,.003,.006,steel)
        box(0,.722,-.036,.017,.002,.003,ink)
    front_trim(ktm)
    with group(None,(0,1.035,.479),tilt=.837):
        box(0,0,0,.172,.102,.049,ink,STEEL,.012)
        box(0,0,-.026,.155,.081,.013,0x243b45,GLAZE,.004)
        # Recessed TFT, two swivels and an inset speed readout.
        placard((0,0,-.038),.151,.079,(548,1246,494,271),pi,kind=DETAIL)
        for s in (-1,1):
            tube((s*.062,-.081,.014),(s*.062,.008,.027),.01,iron,STEEL,8)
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
            curve(arc,.017,0x9a3e26,STEEL,7)
            curve([(x,y,z+.012) for x,y,z in arc],[.006,.008,.009,.009,.007,.006,.002],0xffe6da,LED,8)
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
        beam((0,.67,.684),(0,.946,.645),.02,.051,ink)
        for s in (-1,1):
            beam((s*.014,.684,.705),(s*.014,.929,.67),.004,.012,alloy,STEEL)
        for j in range(13):
            box(0,.708+j*.017,.705-j*.0023,.021,.004,.006,0x242528,STEEL)
    else:
        projector_mask()
    flyscreen(ktm)


def build_bikes():
    for ktm, x, z, angle in ((True,-.173,-11.575,-.53),(False,1.646,-11.344,-.571)):
        with group('SuperDuke' if ktm else 'MT10',(x,.003,z),angle,roll=-.067):
            for front in (False,True): wheel(front,ktm)
            swingarm(ktm)
            engine(ktm)
            chassis(ktm)
            cockpit(ktm)
            helmet(not ktm)
