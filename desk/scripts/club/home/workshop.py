"""Rotary parts, hand tools and the running gear around the lift."""
from mesh import *
from fc import centre, angle
from plants import herbs
from parts import spares

cherry, oxide, enamel = 0xc01810, 0x7d170d, 0xf0ac20
cream, indigo, beige = 0xf5ebca, 0x213346, 0xb98d5d


# All the hand tools use the same die at different scales. The M18
# transfer and the stamped lettering are already in the workshop atlas.
snap = (1357,1059,274,84)
milwaukee = (1065,1655,239,87)
fuel, pack = (338,1405,184,100), (8,1412,314,102)
tool_red, overmould = 0xcc1723, 0x19191c


def spanner(length):
    r = length*.086
    # Slightly waisted drop forging. Keep the stamping flush with the flats.
    stations = [(-.42,.51),(-.32,.292),(-.204,.271),(.183,.271),(.296,.31),(.36,.69)]
    for s in (-1,1):
        strip([[(-s*r*w,t*length,.182*r*s),(s*r*w,t*length,.182*r*s)] for t,w in stations],
              bright,CHROME)
        strip([[(s*r*w,t*length,.182*r*s),(s*r*(w+.086),t*length,0),
                (s*r*w,t*length,-.182*r*s)] for t,w in stations],alloy,CHROME,True)
    placard((0,0,r*.207),r*1.79,r*.466,snap,roll=pi/2,color=0x5c5855)
    ring((0,-length*.425,0),Z,.538*r,r*.206,bright,CHROME,14,5)
    with group(None,(0,length*.409,0),roll=-.271):
        curve([(r*.689*cos(a),r*.689*sin(a),0) for i in range(10) for a in [2.67+.465*i]],
              r*.253,alloy,CHROME,7)


def ratchet():
    lathe(origin,Y,[(-.048,.01),(-.021,.009),(.043,.0069),(.074,.01),(.102,.017)],bright,CHROME,12)
    lathe(origin,Y,[(-.146,.012),(-.143,.016),(-.135,.017),(-.119,.016),(-.093,.0177),
                    (-.055,.016),(-.036,.013),(-.03,.014)],overmould,RUBBER,12)
    for y,r in [(-.144,.016),(-.034,.014)]:
        lathe((0,y,0),Y,[(-.003,r*.9),(0,r),(.006,r)],tool_red,PAINT,12)
    placard((0,-.091,.018),.071,.019,snap,roll=pi/2)
    lathe((0,.109,0),Z,[(-.011,.019),(-.006,.023),(.009,.023),(.015,.018)],bright,CHROME,16)
    tube((0,.109,.016),(0,.109,.018),.016,graphite,STEEL,14)
    tube((0,.109,.018),(0,.109,.021),.009,ink,STEEL,12)
    box(0,.11,.027,.014,.014,.014,alloy,STEEL,.0013)
    with group(None,(.004,.095,.019),roll=.51):
        box(0,0,0,.009,.017,.007,iron,STEEL,.002)
    for x in (-.011,.011): tube((x,.116,.018),(x,.116,.019),.0025,alloy,CHROME,6)


def pliers(style='combination'):
    # All three styles hang at the pivot, with tapered jaws above the hook.
    reach, tip = {'long':(.161,.0028), 'cutters':(.081,.007), 'combination':(.116,.004)}[style]
    for s in (-1,1):
        curve([(.036*s,-.104,0),(.031*s,-.049,0),(.014*s,.011,0)],
              [.009,.012,.008],tool_red,RUBBER,8)
        curve([(.017*s,-.011,0),(.017*s,.011,0),(-.007*s,.053,0),
               (-.011*s,.068,0),(-tip*s,reach,0)],[.008,.009,.009,.01,tip],alloy,STEEL,8)
        if style=='cutters':
            beam((.012*s,.058,.004),(.002*s,.081,.004),.008,.007,bright,CHROME)
        else:
            for k in range(5):
                box(s*(tip+.001-.0002*k),reach-.021+k*.003,0,.005,.0015,.008,steel,STEEL)
    placard((.03,-.05,.0124),.049,.011,snap,roll=1.74)
    tube((0,.046,-.013),(0,.046,.014),.018,steel,STEEL,10)
    tube((0,.046,.014),(0,.046,.016),.009,alloy,CHROME,6)


def screwdriver(length=1):
    lathe(origin,Y,[(-.121,.013),(-.116,.019),(-.051,.019),(-.025,.014),(-.016,.021),(-.009,.017)],tool_red,RUBBER,12)
    tube((0,-.012,0),(0,.119*length,0),.005,alloy,CHROME,8)
    box(0,.12*length,0,.012,.017,.002,steel,STEEL)
    if length>1: box(0,.12*length,0,.002,.017,.012,steel,STEEL)
    for j in range(3):
        with group(None,yaw=2*pi*j/3):
            box(0,-.081,.018,.018,.069,.004,overmould,RUBBER,.0018)
    placard((0,-.081,.0206),.054,.015,snap,roll=-pi/2)


def mallet():
    lathe(origin,Y,[(-.21,.018),(-.194,.021),(-.082,.018),(.002,.013),(.11,.017)],tool_red,RUBBER,10)
    tube((0,-.19,0),(0,-.081,0),.021,tyre,RUBBER,12,.019)
    lathe((0,.124,0),X,[(-.079,.024),(-.077,.026),(-.055,.026),(-.039,.021),
                        (-.02,.024),(.031,.025),(.094,.012)],steel,STEEL,12)
    tube((-.08,.124,0),(-.073,.124,0),.026,bright,CHROME,14)
    placard((0,-.136,.0216),.084,.022,snap,roll=pi/2)


def sockets(count=10,impact=False):
    # The maker's tab projects out from the rail, clear of the next row.
    width=.043*count+.006
    tab=.064-width/2
    box(0,.003,0,width,.006,.048,tool_red if impact else graphite,PLASTIC,.002)
    box(tab,.004,.032,.112,.007,.033,tool_red,PLASTIC,.002)
    placard((tab,.008,.033),.087,.026,milwaukee if impact else snap,tilt=-pi/2)

    color,finish=(iron,STEEL) if impact else (alloy,CHROME)
    h=.068 if impact else .044
    u,v=axis_frame(Y)
    rim=[u*cos(i*pi/6)+v*sin(i*pi/6) for i in range(12)]
    for i in range(count):
        r=.0115+.0009*i
        x=(i-(count-1)*.5)*.043
        body=[(.006,r),(.012,r),(.014,r*.92),(.018,r*.92),(.02,r)]
        if impact:
            # One continuous wall. The red band shares both boundary rings.
            lathe((x,0,0),Y,body+[(.031,r)],color,finish,12,False)
            tube((x,.031,0),(x,.035,0),r,tool_red,MATTE,12,caps=False)
            body=[(.035,r)]
        lathe((x,0,0),Y,body+[(h-.003,r),(h,r*.927)],color,finish,12,False)
        # Join each pair of outer edges to one flat of the hex recess.
        top=V((x,h,0))
        lip=[top+d*(r*.927) for d in rim]
        bore=[top+d*(r*.74) for d in rim[::2]]
        mesh(lip+bore,[(2*j,2*j+1,(2*j+2)%12,12+(j+1)%6,12+j) for j in range(6)],color,finish)
        bottom=[p-Y*.017 for p in bore]
        strip([bore+bore[:1],bottom+bottom[:1]],ink,MATTE)
        mesh(bottom,[tuple(range(6))],ink,MATTE)


def battery():
    # M18 5.0 pack. Rails on top, a latch on either side, four charge dots.
    box(0,.035,0,.132,.066,.083,overmould,RUBBER,.009)
    box(0,.009,0,.135,.015,.085,tyre,RUBBER,.005)
    box(0,.065,0,.115,.014,.07,tool_red,PAINT,.004)
    for s in (-1,1):
        box(.034,.059,s*.041,.032,.014,.008,tool_red,PLASTIC,.003)
        box(-.006,.075,s*.023,.081,.013,.008,ink,RUBBER,.002)
        placard((-.005,.033,s*.0421),.093,.03,pack,0 if s==1 else pi,kind=DETAIL)
    for i in range(4): box(-.066,.045,-.012+.008*i,.002,.003,.005,red if i<3 else iron,PAINT)


def impact_wrench():
    # Standing on the battery between the tool roll and the heat gun.
    battery()
    box(-.006,.082,0,.105,.032,.07,tool_red,PLASTIC,.008)
    box(.027,.101,0,.026,.008,.036,graphite,RUBBER,.002)
    for j in range(4): box(.028,.106,.007*j-.011,.016,.001,.004,steel,STEEL)
    with group(None,(-.02,.153,0),roll=.157):
        box(0,0,0,.051,.137,.04,tool_red,PLASTIC,.012)
        box(-.007,-.009,0,.046,.113,.044,overmould,RUBBER,.012)
        box(.026,.026,0,.023,.04,.031,tyre,RUBBER,.005)
        box(.003,.051,0,.021,.01,.053,graphite,STEEL,.002)
        for j in range(5): box(-.014,-.044+j*.012,0,.026,.002,.045,0x353538,RUBBER)
    with group(None,(-.012,.228,0)):
        lathe(origin,X,[(-.092,.031),(-.081,.042),(-.068,.046),(-.027,.046),(.009,.041),
                        (.023,.038)],tool_red,PAINT,18)
        lathe(origin,X,[(.014,.042),(.019,.046),(.051,.046),(.073,.037),
                        (.077,.024),(.084,.021)],0x292a2b,SATIN,20)
        ring((.019,0,0),X,.046,.0018,ink,RUBBER,20,5)
        ring((.045,0,0),X,.046,.001,graphite,RUBBER,20,5)
        lathe(origin,X,[(.083,.019),(.09,.018),(.091,.012),(.102,.011)],steel,STEEL,14)
        box(.105,0,0,.022,.014,.014,alloy,CHROME,.001)
        for a in range(3):
            with group(None,tilt=tau*a/3):
                tube((.074,.031,0),(.076,.031,0),.004,cream,GLAZE,9)
        for s in (-1,1):
            box(-.037,.001,s*.043,.086,.036,.009,tool_red,PAINT,.004)
            placard((-.037,.001,s*.048),.076,.027,milwaukee,0 if s==1 else pi)
            for i in range(4): box(-.065+i*.011,.026,s*.036,.006,.008,.006,tyre)
            for j in (-1,1): tube((.019,j*.026,.035*s),(.019,j*.026,.04*s),.003,alloy,CHROME,6)
        tube((-.094,0,0),(-.091,0,0),.03,graphite,RUBBER,16)
        placard((-.095,0,0),.048,.026,fuel,-pi/2,kind=DETAIL)


def heat_gun():
    """Compact heat gun with metal nozzle, switch and strain relief."""
    with group(None,(0,0,.049)):
        lathe(origin,X,[(-.127,.027),(-.108,.044),(-.079,.049),(-.018,.049),
                       (.021,.045),(.066,.044),(.082,.036)],tool_red,PAINT,18)
        lathe(origin,X,[(-.13,.027),(-.118,.041),(-.105,.046),(-.079,.05)],overmould,RUBBER,18)
        tube((.058,0,0),(.088,0,0),.044,overmould,RUBBER,18,.035)
        for k in range(10):
            with group(None,tilt=k*tau/10):
                box(-.025,.048,0,.036,.004,.006,ink)
                box(.101,.031,0,.008,.003,.012,graphite)
        ring((.151,0,0),X,.025,.0018,steel,STEEL,16,5)
        for i in range(4):
            ring((-.111+i*.008,0,0),X,.043+i*.002,.0028,ink,RUBBER,16,5)
        lathe(origin,X,[(.078,.033),(.101,.032),(.104,.025),(.162,.025),(.166,.021)],alloy,CHROME,16)
        tube((.166,0,0),(.168,0,0),.019,ink,STEEL,16)
        with group(None,(-.074,-.087,0),roll=-.126):
            box(0,0,0,.058,.157,.058,tyre,RUBBER,.014)
            box(0,-.075,0,.088,.034,.073,graphite,RUBBER,.009)
            box(.03,.018,0,.019,.058,.031,tool_red,PAINT,.006)
            for j in range(4): box(-.019,-.046+.011*j,0,.021,.005,.056,ink)
        box(-.011,.005,.045,.116,.048,.012,tool_red,PAINT,.004)
        placard((-.011,.005,.052),.099,.035,milwaukee)
        wire=[(-.085,-.16,0),(-.101,-.211,0),(-.167,-.246,-.043),(-.296,-.209,-.043),
              (-.394,-.138,-.043),(-.42,-.016,-.043),(-.377,.08,-.043),
              (-.267,.122,-.043),(-.237,.062,-.043),(-.261,-.073,-.038)]
        for _ in range(2):
            wire=[wire[0]]+[V(a).lerp(V(b),t) for a,b in zip(wire,wire[1:]) for t in (.25,.75)]+[wire[-1]]
        curve(wire,.0053,tyre,RUBBER)
        box(-.262,-.092,-.037,.029,.048,.024,ink,RUBBER,.006)
        for s in (-1,1): box(-.262+s*.007,-.124,-.037,.003,.022,.006,brass,CHROME)


def bottle(x,y,z,paint):
    with group(None,(x,y,z)):
        lathe(origin,Y,[(0,.046),(.184,.046),(.189,.042),(.201,.025),(.236,.027)],paint,STEEL,12)
        tube((0,.048,0),(0,.128,0),.047,choose((cream,ink,indigo)),MATTE,12)
        tube((0,.197,0),(0,.233,0),.046,tyre,STEEL,12)


def chest(w,h,d,paint=cherry,rows=7):
    box(0,h/2,0,w,h,d,paint,PAINT,.016)
    box(0,h/2,d/2,w-.087,h-.04,.019,oxide,STEEL)
    for j in range(rows):
        height=(h-.053)/(rows+1)
        y = .03+height*(1 if not j else 1.5+j)
        if not j: height*=2
        box(0,y,d/2+.019,w-.097,height-.01,.036,paint,PAINT,.005)
        box(0,y+height*.37,d/2+.044,w-.123,.022,.026,tyre,STEEL,.005)
        box(0,y+height*.39,d/2+.056,w-.129,.013,.008,alloy,CHROME)
    for s in (-1,1):
        box((w/2-.022)*s,h/2,d/2+.007,.024,h-.058,.028,tyre,RUBBER)
    tube((0,h-.028,d/2+.037),(0,h-.028,d/2+.043),.012,bright,CHROME,12)
    box(0,h-.028,d/2+.044,.013,.002,.003,iron)
    placard((w*.258,.094,d/2+.038),min(.238,w*.31),.068,snap)
    if w>.9:
        for s in (-1,1):
            placard((s*(w*.5+.001),h*.705,0),d*.523,d*.155,snap,s*pi/2)


def parts_box():
    box(0,.59,0,1.008,1.167,.463,beige,FABRIC,.014)
    for j in range(2):
        box(0,1.18,.117*(1-2*j),1.01,.018,.229,beige,FABRIC,.006)
    box(0,1.191,0,1.017,.005,.068,tint(beige,1.19))
    placard((.107,.488,.234),.32,.154,(1189,1437,372,193),roll=-pi/2)
    placard((.335,.672,.234),.131,.05,(648,1606,380,147),roll=.037)
    for i in range(5):
        h=.102+i*.244
        with group(None,(0,h,0)):
            for s in (-1,1):
                placard((s*.401,0,.235),.2,.059,(648,1440,523,147),roll=.013*s)
                placard((s*.506,0,0),.228,.061,(648,1440,523,147),yaw=s*pi/2)
                placard((s*.506,0,s*.175),.119,.061,(648,1440,263,147),yaw=s*pi/2)
    placard((-.507,1.043,.093),.184,.057,(648,1440,523,147),yaw=-pi/2,roll=pi/2)

def rotor():
    # Curved flank of a triangular rotor and its internal ring gear.
    pts=[]
    for j in range(3):
        a,b = j*tau/3,(j+1)*tau/3
        u,w = V((sin(a),cos(a),0)),V((sin(b),cos(b),0))
        for i in range(14):
            t=i/14
            pts.append(.161*u.lerp(w,t)+.029*4*t*(1-t)*(u+w))
    def loop(s,z): return [v*s+Z*z for v in pts+[pts[0]]]
    def bore(z): return [v.normalized()*.069+Z*z for v in pts+[pts[0]]]
    strip([loop(.953,-.047),loop(1,-.04),loop(1,.044),loop(.955,.047)],graphite,STEEL,True)
    strip([loop(.942,.047),bore(.047)],alloy,CHROME)
    strip([bore(.047),bore(-.044)],iron,STEEL,True)
    for j in range(3):
        with group(None,roll=j*tau/3):
            tube((0,.109,.047),(0,.109,.049),.022,graphite,STEEL,12)
            ring((0,.109,.05),Z,.021,.0029,steel,CHROME,12,4)
    for k in range(28):
        with group(None,roll=k*tau/28):
            box(.067,0,.033,.014,.006,.02,steel,STEEL)


def apex_seals():
    # Folded metal shelf hooked into the pegboard under the two rotors.
    box(0,0,0,.652,.013,.254,steel,STEEL,.003)
    box(0,.015,-.122,.654,.043,.009,steel,STEEL)
    for s in (-1,1):
        x=s*.313
        beam((x,.124,-.124),(x,.005,.089),.008,.012,graphite)
        tube((x,.124,-.14),(x,.124,-.11),.009,alloy,STEEL,7)
    # Kraft stock, paper band and a printed parts label. Leave one packet
    # open, with the three sliding seals from one rotor lying on the lid.
    with group(None,(-.023,.007,.006),-.038):
        box(0,.076,0,.479,.152,.206,beige,MATTE,.003)
        box(0,.156,0,.487,.037,.211,0xd1a674,MATTE,.003)
        box(0,.137,0,.481,.004,.207,0x795b43)
        box(-.176,.176,0,.054,.003,.209,0xb28152)
        box(-.176,.155,.106,.054,.038,.003,0xb28152)
        placard((0,.073,.105),.427,.081,(541,409,428,78),roll=-.009)
        with group(None,(.073,.176,.015),-.216):
            box(0,0,0,.165,.003,.084,cream)
            for i in (-1,0,1):
                box(i*.008,.005,i*.016,.083,.005,.003,graphite,STEEL)


def bench():
    with group('Bench',(6.129,0,-12.493)):
        for x in (-2.72,-1.69,1.77,2.733):
            for z in (-.299,.299):
                box(x,.451,z,.078,.902,.088,graphite,STEEL,.006)
                box(x,.033,z,.102,.056,.104,ink,RUBBER)
        for x in (-2.187,2.26):
            with group(None,(x,.135,0)): chest(.876,.748,.599)
        for z in (-.321,.321):
            box(0,.866,z,5.494,.09,.062,graphite,STEEL)
        box(0,.954,0,5.712,.112,.804,oak,TIMBER,.012)
        box(.041,.122,-.102,3.376,.043,.561,walnut,TIMBER)
        for j in range(5):
            x=(j-2)*.522-.175
            box(x,.288,-.093,.486,.283,.401,choose((ink,blue,indigo)),STEEL,.012)
            box(x,.429,-.093,.501,.043,.415,graphite,STEEL,.003)
            box(x,.341,.11,.178,.044,.008,milk)
        # Perforated panel and switchable task lighting.
        with group(None,(0,0,.068)):
            for x in (-1.753,1.753):
                box(x,1.479,-.332,.042,1.65,.066,iron,STEEL)
            box(0,1.626,-.336,3.502,1.169,.04,0x31383c,PEGBOARD)
            box(0,2.286,-.164,3.653,.086,.374,walnut,TIMBER,.01)
            box(0,2.234,-.057,3.512,.017,.041,0xffe6ba,BULB)
            # A pressed tin sign above the rack. Cut rims stand proud of the print.
            with group(None,(-1.06,2.104,-.306)):
                box(0,0,0,.524,.156,.016,alloy,STEEL,.006)
                box(0,0,.009,.512,.144,.006,cherry,PAINT,.003)
                placard((0,0,.013),.407,.121,snap)
                for x in (-.241,.241):
                    tube((x,0,.011),(x,0,.015),.005,alloy,CHROME,8)
            for j in range(9):
                x = -1.526+.114*j
                with group(None,(x,1.841-j*.006,-.279),roll=pi):
                    spanner(.335-.017*j)
                    y=-.142+.0072*j
                    curve([(0,y,-.041),(0,y,.009),(0,y-.007,.014),(0,y-.015,.014)],.004,steel,STEEL)
            for j in range(5):
                with group(None,(-1.38+j*.134,1.389,-.269),roll=pi):
                    screwdriver(1.43-j*.183)
            box(-1.111,1.388,-.238,.828,.038,.031,cherry,STEEL,.005)
            placard((-.766,1.388,-.221),.109,.031,snap)
            for i in range(6):
                box(-1.447+i*.134,1.389,-.273,.014,.028,.088,cherry,STEEL)
            for x,y in ((-.318,1.853),(-.161,1.853),(-.004,1.853),(.346,1.871),(.614,1.898)):
                for a in (-1,1):
                    u=x+a*.024
                    curve([(u,y,-.317),(u,y,-.239),(u,y+.012,-.232)],.004,steel,STEEL,6)
            for j,style in enumerate(('long','combination','cutters')):
                with group(None,(-.318+j*.157,1.8,-.275)): pliers(style)
            with group(None,(.346,1.769,-.265)): mallet()
            with group(None,(.643,1.81,-.267),roll=.278): ratchet()
            for x in (1.016,1.398):
                with group(None,(x,1.797,-.241)): rotor()
            with group(None,(1.216,1.375,-.19)): apex_seals()
            placard((1.21,2.086,-.298),.58,.116,(1352,1170,291,71))
            box(.58,1.125,-.205,2.067,.018,.223,graphite,STEEL,.003)
            for x in (-.413,.58,1.573):
                beam((x,1.037,-.31),(x,1.116,-.111),.023,.014,steel,STEEL)
            for j in range(6):
                with group(None,(-.28+j*.344,1.218,-.211)):
                    box(0,0,0,.291,.168,.184,indigo,STEEL,.006)
                    box(0,.069,0,.303,.019,.191,steel,STEEL)
                    box(0,.09,0,.28,.009,.158,ink)
                    box(0,.005,.093,.132,.029,.006,cream)
                    placard((0,.005,.097),.118,.026,(1583,801+j*33,85,26),roll=.009*(j-2))
        # Vise, fasteners, power tool, carbon and steel tool rolls.
        with group(None,(-2.51,1.012,.179)):
            tube(origin,(0,.053,0),.137,cherry,PAINT,16)
            box(0,.127,0,.319,.156,.118,cherry,PAINT,.019)
            for s in (-1,1):
                box(.101*s,.214,0,.08,.107,.166,cherry,PAINT,.007)
                box(.091*s,.263,0,.068,.035,.178,steel,STEEL,.006)
            tube((-.252,.144,0),(.154,.144,0),.026,alloy,CHROME)
            tube((-.226,.034,-.063),(-.226,.218,.03),.009,alloy,CHROME)
            placard((0,.128,.061),.153,.043,snap)
            for s in (-1,1):
                for i in range(4):
                    box(s*.055,.25+i*.006,0,.006,.003,.154,iron,STEEL)
                tube((s*.115,.045,0),(s*.115,.065,0),.014,alloy,STEEL,6)
            tube((-.243,.144,0),(-.209,.144,0),.032,steel,STEEL)
            for y,z in ((.034,-.063),(.218,.03)):
                tube((-.226,y-.013,z-.006),(-.226,y+.013,z+.006),.014,bright,CHROME)
        for j in range(6):
            bottle(-2.484+j*.123,1.011,-.207,choose((enamel,cherry,alloy,blue)))
        with group(None,(-1.20,1.026,.061),.106):
            box(0,-.009,0,.797,.014,.413,cherry,FABRIC,.006)
            box(0,-.005,0,.778,.009,.397,tyre,FABRIC,.003)
            placard((.263,.0006,.16),.15,.044,snap,tilt=-pi/2)
            for j in range(5):
                with group(None,(-.281+j*.104,.009,0),-.382+j*.108,-pi/2):
                    spanner(.236+.012*j)
            with group(None,(.268,.021,.051),-.288,-pi/2): pliers()
        with group(None,(-.075,1.012,.066),-.321,-pi/2): heat_gun()
        with group(None,(-.646,1.011,.146),-.31): impact_wrench()
        with group(None,(-.441,1.011,.310),.164): battery()
        with group(None,(.59,1.0105,.132),-.236):
            box(0,.012,0,.555,.025,.303,tyre,RUBBER,.011)
            for j in range(3):
                with group(None,(0,.0245,.085*(j-1))): sockets(11,j==0)
        with group(None,(1.483,1.137,.017),-.21,tilt=-.212): rotor()
        box(1.476,1.038,.017,.308,.056,.199,oak,TIMBER,.009)
        for j in range(5):
            bottle(1.938+.106*j,1.012,uniform(-.189,.079),choose((enamel,cherry,alloy,blue)))
        with group(None,(2.535,1.012,.045)): herbs(.492,cream)
        with group(None,(2.193,1.029,.251),tilt=-pi/2,roll=1.44): ratchet()


def trolley():
    # Tuck behind the control post. The drawers open towards the windows.
    with group(None,centre,angle), group('ToolCart',(1.54,0,-1.14),pi/2):
        for i in (-1,1):
            for j in (-1,1):
                x,z = i*.416,j*.21
                tube((x-.027,.062,z),(x+.027,.062,z),.061,tyre,RUBBER,12)
                tube((x-.031,.062,z),(x+.031,.062,z),.029,steel,CHROME,12)
                box(x,.113,z,.04,.109,.068,graphite,STEEL)
        with group(None,(0,.158,0)):
            chest(.998,.779,.562)
        box(0,.967,0,1.041,.074,.619,0x363539,RUBBER,.014)
        box(0,1.009,0,.974,.016,.562,0x1d1d21,RUBBER)
        curve([(.497,.862,-.195),(.584,.862,-.195),(.589,.862,.196),(.497,.862,.196)],.017,alloy,CHROME)
        for i in range(4): bottle(-.383+.102*i,1.012,-.196,choose((enamel,alloy,cherry)))
        with group(None,(-.164,1.017,.219)): sockets(10,True)
        with group(None,(.308,1.017,-.134),.347): impact_wrench()
        for i in range(3):
            with group(None,(-.233,1.038,.071-.061*i),1.72,-pi/2): spanner(.247+i*.025)
        with group(None,(.092,1.041,.037),-.349,-pi/2): ratchet()
        with group(None,(.298,1.033,.056),.61,-pi/2): pliers()
        # Fold a rag down the corner of the caddy.
        strip([[(.28+i*.025,y+.007*sin(i*1.72),z+.006*cos(i*2.412)) for i in range(8)]
               for y,z in ((1.041,.166),(1.041,.298),(1.016,.321),(.894,.333),(.767,.354))],0x367eb1,FABRIC,True)

def jack():
    # Point the saddle at the opposite rear wheel, clear of the lift arm.
    with group(None,centre,angle), group(None,(-1.39,0,-1.35),pi/2):
        for s in (-1,1):
            box(s*.117,.09,0,.028,.108,.672,cherry,PAINT,.007)
            placard((s*.132,.091,.012),.21,.055,snap,s*pi/2)
            for y,z in ((.123,-.211),(.119,.152),(.07,.225)):
                tube((s*.13,y,z),(s*.144,y,z),.014,alloy,CHROME,6)
            beam((s*.115,.169,-.152),(s*.101,.123,.19),.019,.025,alloy,STEEL)
            for x,z,r in ((.126,.297,.049),(.138,-.264,.038)):
                tube((x*s-.019,r,z),(x*s+.019,r,z),r,iron,STEEL,10)
            beam((s*.115,.104,-.309),(s*.115,.217,-.134),.031,.057,cherry,PAINT)
        box(0,.097,-.098,.213,.086,.293,tyre,RUBBER)
        beam((0,.176,-.183),(0,.105,.209),.134,.064,cherry,PAINT)
        tube((0,.107,.232),(0,.152,.232),.071,tyre,STEEL,14)
        tube((0,.112,-.245),(0,.91,-.662),.017,cherry,PAINT)
        tube((0,.215,-.298),(0,.57,-.484),.023,ink,RUBBER)
        tube((0,.09,-.243),(0,.157,.041),.029,alloy,CHROME)
        tube((-.113,.17,-.168),(.113,.17,-.168),.027,steel,STEEL)
        ring((0,.151,.232),Y,.065,.008,graphite,RUBBER,16,6)
        tube((0,.734,-.569),(0,.975,-.694),.02,ink,RUBBER)
        tube((0,.055,-.171),(0,.258,-.283),.028,tyre,RUBBER)


def toolbox():
    with group(None,(8.09,.007,-9.6),-1.87):
        box(0,.054,0,.629,.103,.371,cherry,PAINT,.016)
        box(0,.109,0,.583,.016,.32,tyre,RUBBER)
        box(0,.054,.209,.204,.039,.049,ink,STEEL,.007)
        for x in (-.225,.225):
            box(x,.086,.19,.047,.061,.018,alloy,CHROME,.004)
            box(x,.088,.202,.036,.029,.006,graphite,STEEL)
            box(x,.082,.207,.04,.027,.005,bright,CHROME)
        placard((0,.056,.235),.108,.029,snap)
        with group(None,(0,.244,-.253),tilt=-.384):
            box(0,0,0,.629,.332,.068,cherry,PAINT,.008)
            box(0,0,.038,.601,.292,.031,tyre)
            placard((0,0,-.035),.437,.121,snap,pi)
            placard((.073,.115,.054),.164,.045,snap)
            for j in range(7):
                x=-.213+.069*j
                box(x,0,.055,.033,.031,.009,cherry,RUBBER,.004)
                with group(None,(x,0,.06)):
                    spanner(.234-j*.016)
        with group(None,(.036,.138,-.051),1.69,-pi/2): ratchet()
        with group(None,(0,.117,.081)): sockets(12)
        for i in range(3):
            with group(None,(.411+i*.092,.011,.078),-.71+.195*i,-pi/2): spanner(.257+.031*i)


def spare():
    lathe(origin,Y,[(-.095,.197),(-.109,.23),(-.103,.283),(-.092,.303),(-.067,.318),
                     (.069,.318),(.091,.309),(.108,.283),(.11,.23),(.103,.201),(-.091,.199)],tyre,RUBBER,28,False)
    for j in range(4):
        ring((0,(j-1.5)*.043,0),Y,.317,.004,0x151515,RUBBER,26,4)
    for r in (.216,.303):
        ring((0,.104,0),Y,r,.0023,iron,RUBBER,28,4)


def shelving():
    # Keep windows visible behind open storage. The step-beams sit on
    # slotted steel uprights and carry stacks of wheels, cans and bins.
    with group('Shelving',(8.936,0,-6.508),-pi/2):
        for i in (-1,1):
            for j in (-1,1):
                box(1.466*i,1.14,.299*j,.063,2.28,.071,indigo,STEEL,.009)
        for y in (.127,.988,1.624,2.246):
            box(0,y,-.002,2.971,.05,.654,0xb4ada1,STEEL)
            box(0,y-.018,.32,2.98,.081,.038,0xd95619,STEEL)
        # Keep two rotary orders at eye level. Stack the smaller parcels
        # next to the tyres, leaving room for the open stock up here.
        for x,y,z,angle,h in ((-1.144,1.013,-.053,.046,.44),(-.658,1.013,.018,-.028,.44),
                              (.053,.152,-.041,-.021,.312),(.539,.152,-.057,.011,.312),
                              (.288,.464,-.039,.089,.261)):
            with group(None,(x,y,z),angle):
                box(0,h/2,0,.449,h,.437,tint(beige,uniform(.93,1.21)),FABRIC,.006)
                box(0,h-.054,0,.455,.108,.453,beige,FABRIC,.004)
                box(0,h+.001,0,.045,.002,.451,0x96673b,MATTE)
                placard((0,h-.111,.229),.441,.099,(648,1440,523,147))
                placard((-.093,.058,.22),.154,.056,(648,1606,380,147))
        spares()
        for i in range(4):
            x=(-1.5+i)*.649
            box(x,1.808,0,.581,.312,.491,0x33404b,STEEL,.026)
            box(x,1.979,0,.612,.048,.501,iron,RUBBER,.014)
            box(x,1.89,.245,.18,.063,.015,ink)
        for i in range(4):
            with group(None,(-1.06+i*.25,.479,.03),roll=pi/2): spare()
        for i in range(3):
            x=.882+.216*i
            box(x,.365,.127,.189,.416,.197,choose((cherry,enamel,blue)),PAINT,.016)
            box(x,.392,.232,.149,.181,.019,cream,PAINT)
            placard((x,.39,.244),.124,.083,(1360,1255,238,93))
            tube((x+.036,.548,.123),(x+.036,.621,.123),.038,ink)
        for x in (-.973,.972):
            box(x,1.89,.254,.136,.038,.002,choose((cherry,enamel,blue)))
        for j in range(3):
            with group(None,(1.943,.114+.222*j,0)): spare()
        with group(None,(-2.141,0,-.013),-.27): parts_box()
        # Long Snap-on torque wrench clipped to the rack.
        tube((-1.51,.251,.387),(-1.51,1.416,.387),.012,bright,CHROME)
        tube((-1.51,.291,.387),(-1.51,.58,.387),.025,ink,RUBBER)
        for h in (.291,.338,.568):
            tube((-1.51,h,.387),(-1.51,h+.017,.387),.026,cherry,RUBBER)
        placard((-1.51,.449,.413),.117,.035,snap,roll=pi/2)
        box(-1.51,1.371,.351,.07,.029,.099,cherry,STEEL,.004)
        tube((-1.51,1.417,.384),(-1.51,1.417,.423),.047,alloy,CHROME,14)
        tube((-1.51,1.417,.423),(-1.51,1.417,.437),.025,graphite,STEEL,14)
        box(-1.51,1.417,.446,.022,.022,.033,alloy,STEEL,.002)


def floor_tools():
    with group('BayFloor'):
        toolbox()
        jack()
        # Tools on a rubber kneeling mat at the front left fender.
        with group(None,(1.386,.004,-3.339),-.621):
            box(0,.012,0,.936,.022,.552,0x272d31,RUBBER,.012)
            for j in range(4):
                with group(None,(-.341+j*.077,.037,.019),-.512+j*.117,-pi/2):
                    spanner(.313-j*.019)
            with group(None,(-.012,.041,-.015),.179,-pi/2): ratchet()
            with group(None,(.177,.043,.039),-.42,-pi/2): pliers()
            with group(None,(.329,.046,-.036),.336,-pi/2): screwdriver()
            with group(None,(-.061,.023,-.213)): sockets(12)
            placard((.296,.024,.208),.251,.065,snap,tilt=-pi/2)
        # Angled ends of faded service bay markings.
        with group(None,centre,angle):
            for i in (-1,1):
                for j in (-1,1):
                    box(i*2.206,.003,j*2.315,.039,.005,.984,0xdbc186)
                    box(i*1.798,.003,j*2.787,.801,.005,.039,0xdbc186)
                    for k in range(3):
                        box(i*(1.106+k*.082),.003,j*2.785,.028,.005,.081,0xdbc186)


def build_workshop():
    bench()
    shelving()
    floor_tools()
    trolley()
