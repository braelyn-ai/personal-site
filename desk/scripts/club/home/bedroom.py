"""The private room beyond the landing, in metres above the loft floor."""
from math import exp
from mesh import *
from interior import pad, book, bone
from plants import trailing
from bedroom_art import decorations
from wardrobe import wardrobe
from ellie import spline

plaster, cream, wood = 0xe38780, 0xf1dfcd, 0x714939
velvet, scarlet = 0x914751, 0x9e4551
cast, jet, ebon, coal = 0x161317, 0x0d0a11, 0x251a20, 0x302831
gilt = 0xb38a51


def link(x,y,z,rx,ry,r,paint=cast,kind=STEEL,angle=0,n=16):
    curve([(x+rx*cos(a)*cos(angle),y+ry*sin(a),z-rx*cos(a)*sin(angle))
           for a in (i*tau/n for i in range(n+1))],r,paint,kind,6)


def scroll(path,z,r,side=1,paint=cast):
    curve([(x*side,y,z) for x,y in path],r,paint,STEEL)


def pendant():
    # A pair of tapered hexagons meeting at a raised belt. Each face
    # carries the same mirrored iron curls as the photographed lantern.
    lathe((0,3.073,0),Y,[(0,.018),(.021,.036),(.074,.10),(.091,.112),(.108,.11)],cast,STEEL,20)
    for i in range(6):
        link(0,3.055-.044*i,0,.017,.031,.0045,angle=(i%2)*pi/2,n=10)
    lathe((0,2.668,0),Y,[(0,.078),(.021,.077),(.038,.041),(.093,.016),(.113,.023)],cast,STEEL,16)
    link(0,2.8,0,.019,.031,.005)
    lathe((0,2.101,0),-Y,[(0,.074),(.02,.07),(.044,.027),(.076,.021),
                          (.084,.036),(.095,.034),(.11,.031),(.164,.006)],cast,STEEL,12)
    # From the narrow cap to the waist, in fractions of a half pane.
    curls = [
        [(.14,.125),(.33,.096),(.47,.13),(.44,.174),(.24,.212),(0,.287)],
        [(0,.287),(.25,.37),(.5,.403),(.58,.367),(.48,.319),(.32,.33),(.32,.359)],
        [(0,.287),(0,.438),(.21,.473),(.53,.493),(.638,.548),(.566,.607),
         (.367,.627),(.195,.586),(.241,.549),(.372,.551),(.398,.578)],
        [(0,.868),(.16,.781),(.47,.714),(.53,.654),(.422,.59),(.19,.616),(0,.694)],
    ]
    waist, half, cap, radius = 2.393, .292, .087, .162
    for i in range(6):
        with group(None,(0,waist,0),i*tau/6-.093):
            for side in (-1,1):
                def point(u,v,relief=0):
                    r = cap+(radius-cap)*v
                    return (r*u/2,side*half*(1-v),r*.866025+relief)
                pane = [point(x,y,-.003) for x,y in [(-1,0),(1,0),(1,1),(-1,1)]]
                mesh(pane,[(0,1,2,3) if side<0 else (3,2,1,0)],0xff2117,LANTERN)
                tube(point(-1,0),point(-1,1),.01,cast,STEEL,6)
                for v in (.022,.972):
                    tube(point(-1,v),point(1,v),.006,cast,STEEL,6)
                for sign in (-1,1):
                    tube(point(sign*.78,.051),point(sign*.858,.95),.003,iron,STEEL,5)
                    for path in curls:
                        curve(spline([point(sign*x,v,.0035) for x,v in path],3),.0037,cast,STEEL,5)
                for v in (.072,.927):
                    tube(point(-.82,v),point(.82,v),.003,cast,STEEL,5)
                ball(point(0,.289,.004),(.007,.01,.006),cast,STEEL,6,3)
                # The six scrolls sweep in towards the suspension and finial.
                curve(spline([(0,side*(half+h),r) for h,r in ((.074,.018),(.099,.047),(.089,.075),
                       (.067,.082),(.053,.07),(.065,.058),(.085,.062))],3),.006,cast,STEEL,6)
                curve(spline([(0,side*(half+h),r) for h,r in ((.004,.061),(.03,.095),(.055,.107),
                       (.063,.094),(.055,.085))],3),.008,cast,STEEL,6)
            tube(point(-1,1),point(1,1),.011,cast,STEEL,8)
            ball((0,0,.152),(.008,.015,.008),iron,STEEL,7,4)


def gauze():
    """A single sheer scarf droops between two suspended rails. Let
    its tails flutter out at the hem and the folds relax under tension."""
    span = 1.074
    for s in (-1,1):
        for z in (-1.145,-.057):
            x = s*span
            tube((x,2.631,z),(x,3.17,z),.004,steel,STEEL,7)
            tube((x,3.112,z),(x,3.166,z),.029,cast,STEEL)
            ball((x,2.63,z),(.024,.024,.024),cast,STEEL,8,4)
        tube((s*span,2.63,-1.176),(s*span,2.63,-.026),.012,cast,STEEL,12)
    # Distance along the cloth, with extra sections as it rounds each rod.
    rails = [(-1,j/16) for j in range(16,0,-1)]
    rails += [(0,j/28) for j in range(29)] + [(1,j/16) for j in range(1,17)]
    cloth = []
    for side,t in rails:
        row = []
        for j in range(33):
            u = j/32
            phase = tau*(3.74*u+.105*sin(16*u))
            z = -1.087+u*.927
            if side:
                a = phase+side*.37*t+sin(7*u+side*2)*t
                fall = 1-(1-t)**4
                x = side*(span+.04*fall+.069*sin(a)*fall+.073*t*t-.024*sin(7*t))
                y = 2.67-t*(2.364+.134*side+.053*sin(a+.7))
                z += fall*(.021*cos(a)-.076*t+.057*t*sin(9*u+side))
            else:
                x = span*(2*t-1)
                sag = (4*t*(1-t))**.81
                y = 2.67-sag*(.305+.124*u+.093*cos(phase)+.043*sin(23*u+t*4))
                z += sag*(.037*cos(phase*.47)-.047*cos(5*t))
            row.append((x,y,z))
        cloth.append(row)
    strip(cloth,0x15151c,VOILE,True)
    # Thread-fine folded edges give definition to the translucent fabric.
    for j in (0,-1):
        curve([row[j] for row in cloth],.0037,0x3e3238,FABRIC,4)
        curve(cloth[j],.004,coal,FABRIC,4)


def bedding():
    # Low walnut platform, a single upholstered headboard and rumpled cotton.
    box(0,.122,0,1.706,.191,1.843,ebon,TIMBER,.021)
    box(0,.219,0,2.046,.164,2.233,wood,TIMBER,.024)
    pad((0,.388,0),(1.953,.288,2.144),bone,.224,True,n=30)
    pad((0,.654,-1.083),(2.017,.979,.149),coal,.19,kind=FABRIC,n=32)
    for s in (-1,1):
        with group(None,(s*.455,.795,-.783),-.042*s,-.468+.07*s,-.017*s):
            pad(origin,(.898,.57,.239),cream,.481,True,n=26)
        with group(None,(s*.421,.705,-.55),-.077*s,-.359,.035*s):
            pad(origin,(.798,.394,.238),0xbe696a if s<0 else 0xbb5757,.43,True,n=24)
    with group(None,(.104,.731,-.354),.13,-.189,-.062):
        pad(origin,(.764,.286,.232),0x6a2c3b,.54,True,n=22)
        for i in range(-2,3):
            x=.119*i
            curve([(x-.045,.003,.117),(x,.069,.11),(x+.045,.003,.117),
                   (x,-.06,.112),(x-.045,.003,.117)],.004,0xc1896c,FABRIC,4)
    # The returned edge of the duvet sits just in front of the pillows.
    # Integrate the fall over all three sides so the corner is continuous.
    def cover(u,t):
        x,z = 1.29*u,-.453+1.872*t+.022*sin(5*u+.7)+.029*cos(3*u-11*t)
        side,end = max(0,abs(x)-.915),max(0,z-.997)
        ripple = (.014*sin(14*u+9*t)+.012*cos(21*u-6*t)+.006*sin(41*u+17*t)
                  +.005*sin(23*u+35*t)+.016*sin(6*u-16*t))
        h = .643-.89*(sqrt(side**2+end**2+.009)-.095)+ripple+.061*max(0,1-abs(t-.046)*14)
        x -= (side-.166*(1-exp(-side/.166)))*(1 if u>0 else -1)
        z -= end-.175*(1-exp(-end/.175))
        return V((x,h,z))
    quilt = [[cover(i/25-1,j/32) for i in range(51)] for j in range(33)]
    strip(quilt[::-1],0xecdccc,FABRIC,True)
    # Close the duvet edge over the fitted sheet.
    for sign in (-1,1):
        edge = [row[0 if sign<0 else -1] for row in quilt]
        strip([edge,[p-X*(.037*sign)+Y*.016 for p in edge]],0xc8afa3,FABRIC,True)
    strip([quilt[0],[p-Y*.109-Z*.035 for p in quilt[0]]],cream,FABRIC,True)
    strip([quilt[-1],[p+Y*.018-Z*.044 for p in quilt[-1]]],0xb8a397,FABRIC,True)
    # One loose, faded black knitted throw, folded lengthwise at the foot.
    throw = []
    for j in range(16):
        row=[]
        for i in range(51):
            u,t = i/25-1,j/15
            p = cover(u,.493+t*.309+.048*u+.019*cos(4*u))
            p.x += u**9*(.037+.046*sin(t*4+.81))
            p.y += .04+.008*sin(u*15+t*21)+.011*cos(t*15+u)
            row.append(p)
        throw.append(row)
    strip(throw[::-1],0x332d35,FABRIC,True)
    for row in (throw[0],throw[-1]):
        curve(row,.008,coal,FABRIC,5)
    for s in (-1,1):
        for i,row in enumerate(throw):
            p=row[0 if s<0 else -1]
            stem=p+V((.009*s,-.031,.003))
            curve([p,stem,stem+V((-.004,-.05-.021*sin(i*3),.007*cos(i)))],.006,coal,FABRIC,4)
    for row in (throw[2],throw[-4],throw[-3]):
        curve([p+Y*.006 for p in row],.006,0xa78376,FABRIC,5)
    # A bent paperback on the duvet. Lift the open pages away from
    # the spine, with a cloth bookmark trailing into the fold.
    with group(None,(-.367,.675,.196),-.46,.041,.046):
        for s in (-1,1):
            box(s*.081,.006,0,.159,.012,.22,scarlet,TIMBER,.003)
            box(s*.08,.017,0,.152,.022,.21,bone)
            pages=[(s*x,y) for x,y in ((.002,.027),(.023,.055),(.062,.064),(.148,.041),(.155,.028))]
            strip([[(x,y,z) for x,y in pages] for z in (-.105,.105)],cream,MATTE,True)
            for i in range(10):
                z=.069-.014*i
                curve([(x,y+.003,z) for x,y in pages[1:4]],.002,0x765957,MATTE,4)
        curve([(0,.034,-.04),(0,.035,.105),(.021,.014,.194)],.006,scarlet,FABRIC,4)


def bedside(s):
    # A teacup, paperbacks, warm bedside light and a trailing plant.
    for i in (-1,1):
        for j in (-1,1):
            tube((i*.233,0,j*.191),(i*.215,.227,j*.178),.017,cast,STEEL)
    box(0,.331,0,.573,.27,.468,wood,TIMBER,.013)
    box(0,.329,.238,.524,.211,.024,0x8f6049,TIMBER,.008)
    tube((0,.337,.245),(0,.337,.271),.021,gilt,CHROME,10)
    box(0,.482,0,.607,.036,.511,wood,TIMBER,.009)
    if s<0:
        book(.138,.501,.049,.169,.034,.211,ebon,.119)
        book(.133,.535,.059,.163,.027,.221,0xab554c,-.069)
        lathe((-.111,.501,-.006),Y,[(0,.096),(.025,.101),(.049,.058),(.161,.035),
              (.207,.044),(.231,.078)],0x876b52,STEEL)
        lathe((-.111,.703,-.006),Y,[(0,.163),(.034,.17),(.091,.155),(.13,.116),
              (.149,.069),(.151,.003)],0xffd5a5,LAMP,26)
    else:
        trailing((.132,.5,-.102),.318,.114,0xe5d1b4)
        lathe((-.096,.5,.082),Y,[(0,.042),(.091,.051),(.092,.044),(.069,.042)],cream,GLAZE,18)
        link(-.142,.551,.083,.029,.031,.006,cream,GLAZE)
        tube((-.096,.572,.082),(-.096,.576,.082),.044,0x653a21,GLAZE,20)


def cosmetics():
    # A lit tabletop, with a brush pot, open eye palette, compact,
    # atomisers and three different lipstick colours.
    gold=0xc89974
    tube((-.516,0,.065),(-.516,.134,.065),.06,jet,PAINT,16)
    ring((-.516,.133,.065),Y,.061,.004,gold,CHROME,16)
    for i in range(10):
        a=i*tau/10
        stem=V((-.516,.08,.065))
        p=stem+V((.098*cos(a),.188+(i%3)*.035,.068*sin(a)))
        d=(p-stem).normalized()
        tube(stem,p,.006,cast,PAINT,6)
        tube(p-d*.048,p,.009,gold,CHROME,7)
        lathe(p,d,[(0,.009),(.022,.021),(.045,.018),(.057,.003)],(0x9a6d61,coal,0xcdb297)[i%3],FABRIC,7)
    for j,color in enumerate((0x54162b,0x990c26,0xcd4541)):
        x=-.412+j*.054
        tube((x,0,.129),(x,.058,.129),.019,ebon,PAINT,9)
        tube((x,.058,.129),(x,.089,.129),.015,gold,CHROME,9)
        tube((x,.089,.129),(x,.112-.008*j,.129),.011,color,PAINT,9)
    with group(None,(-.072,0,.094),-.17):
        box(0,.012,0,.27,.024,.138,jet,PAINT,.005)
        shades=(0x211218,0x92494b,0xb47c65,0xd18d66,0xf5c4af,0x28182f,0x421234,0x652a40,0x933844,0xc55d51)
        for i,col in enumerate(shades):
            tube(((i%5-2)*.049,.021,(i//5-.5)*.056),((i%5-2)*.049,.029,(i//5-.5)*.056),.022,col,FABRIC,10)
        with group(None,(0,.02,-.067),tilt=-.413):
            box(0,.061,0,.267,.124,.013,cast,PAINT,.004)
            box(0,.061,.008,.247,.098,.005,0xb5998f,CHROME)
    tube((.166,0,.141),(.166,.036,.141),.071,gold,CHROME,16)
    tube((.166,.036,.141),(.166,.039,.141),.058,0xbb6d66,FABRIC,16)
    for i,(w,h,color) in enumerate(((.068,.17,0x641428),(.048,.258,0xd6815b),(.061,.139,0x26171e))):
        x,z=.343+i*.145,.047+.078*cos(i*2.7)
        lathe((x,0,z),Y,[(0,w*.71),(.027,w),(h*.71,w),(h*.84,w*.43),(h,.023)],color,GLAZE,8,True,False)
        tube((x,h,z),(x,h+.029,z),.023,gold,CHROME,10)
        ball((x,h+.044,z),(.041,.032,.035),0xb6988b if i==0 else jet,GLAZE,8,4)
        box(x,h*.444,z+w,.052,h*.382,.002,0xeccd9c)


def vanity():
    # Curved apron, tapered cabriole legs, cast oval and double bead rim.
    for s in (-1,1):
        for z in (-.173,.202):
            scroll([(.699,.016),(.648,.176),(.613,.38),(.662,.501),(.647,.614)],
                   z,[.032,.024,.031,.061,.076],s)
            ball((s*.69,.03,z),(.061,.034,.054),jet,STEEL,9,4)
        box(s*.487,.617,0,.471,.231,.492,ebon,TIMBER,.012)
        for j in (0,1):
            box(s*.485,.574+.094*j,.25,.432,.084,.043,jet,TIMBER,.005)
            ball((s*.485,.574+.094*j,.286),(.026,.021,.022),gilt,CHROME,8,5)
    box(0,.714,0,.512,.077,.477,jet,TIMBER,.012)
    box(0,.778,0,1.581,.097,.579,cast,TIMBER,.023)
    box(0,.818,0,1.6,.037,.58,jet,PAINT,.013)
    box(0,.779,.295,1.5,.008,.006,gilt,STEEL)
    with group(None,(0,.837,0)):
        cosmetics()
    with group(None,(0,1.463,-.203)):
        for s in (-1,1):
            lathe((s*.517,-.63,0),Y,[(0,.059),(.055,.041),(.093,.052),(.168,.026),(.494,.022),
                  (.575,.051),(.648,.039),(.729,.028),(.786,.044),(.849,.002)],jet,STEEL,10)
            tube((s*.401,0,0),(s*.556,0,0),.032,gilt,CHROME,10)
        boundary=[(.391*cos(tau*i/44),.496*sin(tau*i/44),0) for i in range(44)]
        # A separate surface allows one small off-axis reflection pass.
        with group('LookingGlass'):
            mesh(boundary,[tuple(range(44))],0xb8a7ae,CHROME)
        link(0,0,.002,.412,.527,.064,jet,TIMBER,n=44)
        link(0,0,.033,.362,.48,.009,gilt,CHROME,n=44)
        link(0,0,.023,.47,.583,.016,cast,STEEL,n=44)
        for j in range(17):
            a=.5*pi+(j-8)*tau/19
            x,y=.416*cos(a),.538*sin(a)
            tube((x,y,.046),(x,y,.081),.029,cast,STEEL,9)
            ball((x,y,.092),(.033,.033,.032),0xffdaae,BULB,9,5)
    with group(None,(.084,0,.698),.25):
        lathe((0,.336,0),Y,[(0,.244),(.026,.259),(.065,.25)],cast,TIMBER,24)
        pad((0,.448,0),(.553,.151,.553),scarlet,.636,True,n=24)
        ring((0,.433,0),Y,.275,.007,gilt,STEEL,24)
        for i in range(4):
            with group(None,origin,(i+.5)*pi/2):
                scroll([(.27,0),(.233,.102),(.171,.184),(.201,.311),(.196,.374)],
                       0,[.019,.026,.023,.034,.042])

def bathroom():
    # A lit en suite seen through a half-open panel door. Offset the
    # basin so it is in view from the stair landing on the right.
    for s,edge in ((-1,-2.31),(1,.951)):
        x=(s*.624+edge)/2
        w=abs(edge)-.624
        box(x,1.595,0,w,3.19,.175,plaster,STUCCO)
        box(x,.063,.099,w,.126,.041,cream,TIMBER,.007)
        box(.611*s,1.048,.08,.096,2.095,.138,jet,TIMBER,.008)
    box(0,2.638,0,1.254,1.111,.174,plaster,STUCCO)
    box(0,2.109,.082,1.306,.101,.142,jet,TIMBER,.008)
    fan=[(.599*cos(a),2.14+.563*sin(a),.101) for a in (pi*i/22 for i in range(23))]
    mesh(fan,[tuple(range(len(fan)))],0xfed7ac,LAMP)
    curve(fan,.036,cast,TIMBER)
    for i in range(1,6):
        tube((0,2.14,.11),fan[round(i*22/6)],.012,cast,STEEL,6)
    with group(None,(.615,0,-.076),-1.238):
        box(-.608,1.044,0,1.216,2.08,.067,ebon,TIMBER,.008)
        for x in (-.909,-.304):
            for y,h in ((.45,.63),(1.428,1.066)):
                box(x,y,.031,.459,h,.046,jet,TIMBER,.021)
                box(x,y,.051,.365,h-.081,.024,coal,TIMBER,.009)
        box(-1.133,1.027,.058,.068,.254,.028,gilt,STEEL,.007)
        ball((-1.133,1.049,.101),(.051,.059,.042),gilt,CHROME,9,5)
    box(.867,1.597,-1.022,.153,3.194,2.044,plaster,STUCCO)
    box(-.74,1.579,-2.036,3.11,3.18,.091,0x353036,STUCCO)
    for j in range(10):
        for i in range(11):
            x=-2.115+i*.278
            box(x,.143+j*.284,-1.987,.272,.278,.026,0xc0babe if j!=4 else ebon,GLAZE)
    for j in range(7):
        for i in range(11):
            box(-2.127+i*.276,.014,-.154-j*.278,.273,.026,.275,coal if (j+i)%2 else 0xc8bcb2,GLAZE)
    x=-.361
    with group(None,(x,0,-1.708)):
        lathe(origin,Y,[(0,.223),(.091,.184),(.644,.091),(.7,.117),(.753,.219)],bone,GLAZE,18)
        pad((0,.761,0),(.828,.113,.474),bone,.329,kind=GLAZE)
        pad((0,.837,0),(.875,.089,.51),milk,.34,kind=GLAZE)
        pad((0,.884,.008),(.707,.011,.351),0x897e7d,.583)
        curve([(0,.869,-.166),(0,1.003,-.166),(0,1.073,-.111),(0,1.073,.003),(0,1.017,.041)],.018,steel,CHROME,9)
        for s in (-1,1):
            tube((s*.128,.856,-.17),(s*.128,.961,-.17),.019,steel,CHROME,10)
            box(s*.128,.962,-.17,.102,.017,.024,alloy,CHROME,.005)
            ball((s*.504,1.702,-.092),(.081,.081,.081),0xffead5,BULB,10)
            tube((s*.504,1.702,-.113),(s*.504,1.702,-.281),.021,gilt,STEEL)
        lathe((0,1.609,-.231),Z,[(0,.432),(.023,.421)],0x596573,CHROME,34)
        ring((0,1.609,-.206),Z,.44,.03,cast,STEEL,36)
    tube((-1.467,1.594,-1.838),(-.935,1.594,-1.838),.021,cast,STEEL,8)
    pad((-1.223,1.224,-1.834),(.417,.821,.078),velvet,.171)
    box(-1.223,.922,-1.786,.417,.033,.005,jet,FABRIC)
    box(-1.223,.88,-1.786,.417,.014,.005,gilt,FABRIC)
    box(-1.621,.602,-1.832,.543,.704,.21,milk,GLAZE,.04)
    pad((-1.621,.267,-1.517),(.534,.392,.719),milk,.62,kind=GLAZE)
    pad((-1.621,.472,-1.51),(.595,.1,.678),cast,.637,kind=GLAZE)


def print_above_bed():
    # A small woodcut in a wide paper mount.
    box(0,0,0,1.016,.711,.039,jet,TIMBER,.008)
    box(0,0,.022,.968,.665,.006,bone)
    box(0,0,.026,.841,.538,.006,0xd4a28b)
    tube((.207,.093,.028),(.207,.093,.034),.124,0xbc422b,MATTE,28)
    for i,tone in enumerate((0x8c4c49,0x542a37,0x261e28)):
        ridge = []
        for j in range(52):
            x = .42*(2*j/51-1)
            y = .011-i*.092+.046*sin(8*x+3*i)+.013*sin(23*x+i)+.009*cos(114*x)+.028*cos(11*x+4*i)
            ridge.append([(x,-.266,.036+.004*i),(x,y,.036+.004*i)])
        strip(ridge,tone,MATTE)


def chamber():
    box(-5.09,3.197,-15.58,8.514,.034,5.113,cream,STUCCO)
    for i in range(41):
        box(-9.28+i*.208,-.008,-15.58,.206,.041,5.096,tint(wood,.85+(i*7%5)*.055),TIMBER)
    for s in (-1,1):
        with group(None,(-5.103+s*4.211,0,-15.613),-s*pi/2):
            box(0,1.589,0,5.096,3.178,.048,plaster,STUCCO)
            box(0,.062,.047,5.096,.125,.061,cream,TIMBER,.005)
    # The original factory window is recessed behind a deep painted sill.
    box(-4.312,1.59,-17.983,3.787,3.18,.18,plaster,STUCCO)
    box(-1.081,1.59,-17.983,.399,3.18,.18,plaster,STUCCO)
    box(-1.851,.489,-17.983,1.155,.978,.18,plaster,STUCCO)
    box(-1.851,2.878,-17.983,1.155,.611,.18,plaster,STUCCO)
    box(-1.856,.977,-17.939,1.265,.046,.414,cream,TIMBER,.009)
    box(-3.519,.062,-17.863,5.209,.125,.058,cream,TIMBER,.005)
    for s in (-1,1):
        box(-1.851+s*.558,1.786,-17.955,.059,1.61,.192,jet,TIMBER,.004)
    for i in range(15):
        with group(None,(-1.851,2.568-i*.052,-17.847),tilt=-.381):
            box(0,0,0,1.225,.014,.089,0xc3a087,TIMBER,.004)
    with group(None,(-4.267,1.762,-17.874)):
        print_above_bed()
    # Woven wool with knotted fringe. Match the upper rug in carpet().
    box(-4.267,.024,-15.661,3.397,.022,2.983,0x54413c,FABRIC,.008)
    with group(None,(-4.267,.036,-15.661),tilt=-pi/2):
        panel(0,0,0,3.387,2.974,bone,WEAVE,28,30)
    for i in range(64):
        x=-5.92+i*.0523
        tube((x,.025,-14.178),(x+.013*cos(7*i),.02,-14.119+.009*sin(2*i)),.006,bone,FABRIC,4)


def bedroom():
    with group('Bedroom',(0,3.52,0)):
        chamber()
        with group(None,(-7.029,0,-15.987)): bathroom()
        wardrobe()
        with group(None,(-1.564,0,-14.954),-1.263): vanity()
        with group(None,(-4.267,.036,-16.469)):
            bedding()
            gauze()
            for s in (-1,1):
                with group(None,(1.463*s,-.023,-.733)):
                    bedside(s)
        with group(None,(-3.88,0,-14.36)):
            pendant()
        decorations()
