"""Furniture for the listening area and the upstairs room."""
from mesh import *
from kitchen import cup
from plants import herbs, trailing, paradise, ficus

indigo, olive, moss, saffron = 0x203035, 0x696230, 0x526755, 0xf3a94a
tobacco, linen, bone, terracotta = 0xad4f23, 0xe7d2af, 0xebe2ce, 0xb24426


def pad(p, size, color, soft=.36, piping=False, kind=FABRIC, n=20):
    """Plump the cushion towards its middle and add a welt along the seam."""
    radii = [v/2 for v in size]
    x,y,z = p
    def shape(a):
        return (-1 if a<0 else 1)*abs(a)**soft
    def loop(t):
        k=shape(cos(t))
        return [(x+shape(cos(a))*radii[0]*k,y+shape(sin(t))*radii[1],z-shape(sin(a))*radii[2]*k)
                for a in (i*tau/n for i in range(n))]
    pts = [point for i in range(11) for point in loop((i/10-.5)*pi*.99999)]
    mesh(pts, [(k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i) for k in range(0,n*10,n)
               for i in range(n)], color,kind,True)
    if piping:
        edge=loop(.427)
        curve(edge+[edge[0]],.0048,tint(color,1.125),kind,5)


def book(x,y,z,w,h,d,paint,yaw=0):
    with group(None,(x,y,z),yaw):
        box(0,h/2,0,w,h-.005,d-.005,tint(linen,uniform(.8,1.09)),FABRIC)
        for t in (0,h):
            box(0,t,0,w+.006,.003,d,paint)
        box(-w*.5,h/2,0,.006,h,d,paint)
        box(-w*.5-.004,h/2,-.067,.002,h*.49,d*.187,tint(linen,.87))


def lantern(p, mount, r, h):
    with group(None,p):
        tube((0,h*.36,0),(0,mount,0),.006,ink,STEEL,6)
        profile = [(h*.55*sin(a),r*cos(a)) for a in (1.147*(i/6-1) for i in range(13))]
        lathe(origin,Y,profile,0xffd294,LAMP,26)
        for y,w in profile:
            ring((0,y,0),Y,w,.004,0xb38b59,STEEL,24,4)
        for y in (h*.506,-h*.506):
            ring((0,y,0),Y,r*.415,.009,walnut,TIMBER,24,5)


def rug(x,y,z,w,d):
    box(x,y+.009,z,w,.017,d,indigo,FABRIC,.008)
    with group(None,(x,y+.018,z),tilt=-pi/2):
        panel(0,0,0,w,d,0xffffff,WEAVE,28,32)
    for s in (-1,1):
        for j in range(98):
            with group(None,(x+(j/98-.5)*w,y+.006,z+(d*.5+.018)*s),uniform(-.306,.254)):
                box(0,0,0,.021,.009,uniform(.047,.094),linen,FABRIC)


def settee():
    # A tan three-seat low sofa centred between the two monitors.
    with group(None,(-4.81,0,-3.14),-pi/2):
        for i in (-1,1):
            for j in (-1,1):
                tube((i*1.262,.017,.387*j),(i*1.216,.268,.335*j),.027,walnut,TIMBER,9,.049)
                tube((i*1.262,.015,.387*j),(i*1.254,.064,.378*j),.03,brass,CHROME,9)
            pad((i*1.322,.451,0),(.227,.483,1.024),tobacco,.242,True)
        box(0,.201,0,2.878,.093,.956,walnut,TIMBER,.024)
        pad((0,.284,0),(2.681,.157,1.026),tobacco,.22,True)
        pad((0,.551,-.373),(2.653,.591,.258),tobacco,.183)
        for i in (-1,0,1):
            pad((i*.807,.417,.108),(.815,.206,.844),0xb75826,.288,True)
            with group(None,(i*.804,.727,-.213),tilt=-.201):
                pad(origin,(.821,.554,.277),tobacco,.35,True)
        for x,y,z,angle,hue in ((-.944,.723,.112,-.268,moss),(-.637,.679,.231,.237,bone),
                                (1.008,.708,.125,.434,saffron),(.661,.657,.21,-.254,indigo)):
            with group(None,(x,y,z),-.31*x,-.29,angle):
                pad(origin,(.46,.454,.221),hue,.49,True)
        # Loose blanket folded over the end, flowing over the front seam.
        rows = []
        for j in range(13):
            y,z = [(.559,-.013),(.552,.024),(.545,.16),(.544,.26),(.541,.433),
                   (.52,.507),(.472,.539),(.403,.548),(.322,.531),(.262,.529),
                   (.192,.53),(.152,.541),(.133,.555)][j]
            rows.append([(.293+.018*i+.047*sin(j*.26),y+.013*sin(1.047*i)+.013*sin(j+i*.39),
                          z+sin(i*1.88+j*.19)*.009) for i in range(23)])
        strip(rows,0xe3bc76,FABRIC,True)
        for row in (rows[-2],rows[-4]):
            curve(row,.0045,terracotta,FABRIC,5)


def listening_area():
    with group('Lounge'):
        rug(-5.906,0,-3.181,3.994,3.896)
        settee()
        with group(None,(-6.43,.013,-3.16),-.087):
            pad((0,.32,0),(.744,.09,1.532),0x93552d,.64,False,TIMBER)
            for x,z in ((.172,.427),(-.174,.356),(.023,-.444)):
                tube((x*1.19,0,z*1.19),(x,.291,z),.066,walnut,TIMBER,11,.079)
            for i,hue in enumerate((terracotta,indigo,ash)):
                book(.028,.365+i*.039,.331,.277,.038,.313,hue,uniform(-.22,.14))
            placard((.028,.483,.331),.194,.197,(660,782,640,640),tilt=-pi/2)
            book(.037,.365,-.175,.28,.009,.29,ink,.12)
            tube((.037,.376,-.175),(.037,.382,-.175),.133,tyre,GLAZE,32)
            tube((.037,.382,-.175),(.037,.385,-.175),.048,clay,MATTE,24)
            cup(.189,.365,.061,0x346458,.81)
            with group(None,(-.056,.353,-.508)): herbs(.237,milk)
        # Reading lamp in the gap between the record crates and the plants.
        with group(None,(-5.253,0,-1.272)):
            lathe(origin,Y,[(0,.214),(.034,.219),(.052,.17),(.069,.08)],ink,STEEL,18)
            tube((0,.032,0),(0,1.652,0),.019,brass,CHROME,9)
            curve([(0,1.52,0),(0,1.723,0),(-.02,1.85,-.019),(-.096,1.953,-.104),
                   (-.191,1.988,-.248),(-.309,1.949,-.377),(-.365,1.86,-.448)],.017,brass,CHROME,10)
            with group(None,(-.365,1.861,-.448),tilt=.333,roll=-.164):
                lathe(origin,Y,[(-.213,.252),(-.171,.255),(-.073,.203),(.009,.027)],0x1f4948,STEEL,24)
                tube((0,-.214,0),(0,-.216,0),.242,0xffd58f,BULB,20)
                ball((0,-.219,0),(.069,.058,.069),0xffda96,BULB)
        for j in range(2):
            with group(None,(-4.898+j*.786,2.296,-.043),pi):
                box(0,0,0,.691,.888,.034,iron,STEEL)
                placard((0,0,.019),.663,.856,(1754,598+j*356,268,345))

def bed():
    box(0,.134,0,1.997,.236,2.074,walnut,TIMBER,.021)
    box(0,.244,0,2.332,.189,2.373,oak,TIMBER,.021)
    pad((0,.441,0),(2.177,.339,2.21),bone,.191,True,n=28)
    pad((0,.636,.249),(2.263,.223,1.819),linen,.314,True,n=32)
    # Headboard and two integrated nightstands.
    box(0,.668,-1.125,3.911,1.238,.197,oak,TIMBER,.023)
    for i in range(43):
        box((i-21)*.089,.761,-1.02,.067,1.008,.076,0xa96841,TIMBER,.008)
    pad((0,.905,-.94),(2.325,.774,.125),0x6f3a24,.229,True)
    for s in (-1,1):
        for j in range(2):
            with group(None,(s*.511,.866-.068*j,-.685+.249*j),s*.034,-.432+.11*j,.06*s):
                pad(origin,(.974,.568,.284),bone if j==0 else linen,.401,True)
        with group(None,(s*.524,.91,-.201),s*.095,-.18,s*.012):
            pad(origin,(.502,.492,.264),moss,.459,True)
        box(s*1.521,.424,-.73,.741,.311,.523,walnut,TIMBER,.018)
        box(s*1.521,.445,-.455,.713,.188,.041,oak,TIMBER,.009)
        tube((s*1.521,.449,-.429),(s*1.521,.449,-.404),.022,brass,CHROME)
        with group(None,(s*1.627,.581,-.79)):
            lathe(origin,Y,[(0,.089),(.052,.126),(.134,.132),(.247,.034),(.307,.031)],clay,GLAZE)
            tube((0,.26,0),(0,.57,0),.194,0xffcf88,LAMP,18,.138)
            for y,r in ((.26,.194),(.57,.138)): ring((0,y,0),Y,r,.007,brass,CHROME)
        for i in range(2): book(s*1.329,.584+i*.035,-.638,.166,.032,.24,choose((ink,clay,olive)),uniform(-.35,.35))
    pad((0,.84,-.044),(.788,.315,.211),saffron,.357,True)
    # Drape a blanket down at either side and around the end of the duvet.
    folds = []
    for j in range(18):
        t = j/17
        row = []
        for i in range(41):
            u = (i-20)/20
            x = 1.418*u
            over = max(0,abs(x)-1.049)
            z = .31+t*1.155+.025*sin(4*u-t*2)
            drop = max(0,z-1.131)
            h = .791-.851*over**1.18 - .823*drop + .012*sin(11*u+7*t)+.012*sin(36*u+3*t)
            row.append((x-.51*over**1.1*(1 if u>0 else -1),h,z-.734*drop))
        folds.append(row)
    strip(folds,moss,FABRIC,True)
    for j in (1,3,14,15): curve([V(p)+Y*.004 for p in folds[j]],.008,linen,FABRIC,6)


def bedroom():
    with group('Bedroom',(0,3.52,0)):
        rug(-4.035,0,-15.268,4.412,3.884)
        with group(None,(-4.035,0,-15.363)): bed()
        lantern((-4.08,2.39,-14.75),.861,.565,.629)
        # Curtains turn part of the clerestory into soft indirect light.
        for x,w in ((-8.416,1.719),(-5.347,.848),(-1.361,1.14)):
            rows = []
            for j in range(6):
                rows.append([(x+w*(i/24-.5)*(1-.026*j),.051+j*.576+.023*sin(i*1.178),
                              -17.882+.084*cos(2.42*i+.116*j)) for i in range(25)])
            strip(rows,0xe6d4b8,FABRIC,True)
        for x,z,h,fn,paint in ((-1.465,-14.108,1.879,paradise,milk),(-6.735,-16.313,2.26,ficus,clay),
                               (-1.32,-15.209,1.08,paradise,clay)):
            with group(None,(x,0,z)): fn(h,paint)
        # A low credenza with books and a ceramic vessel under the far sash.
        box(-3.13,.384,-17.421,3.725,.564,.524,walnut,TIMBER,.01)
        for s in (-1,1):
            box(-3.13+s*1.694,.099,-17.421,.16,.193,.385,iron,STEEL)
        for i in range(18):
            h = uniform(.183,.323)
            box(-4.21+i*.057,.669+h*.5,-17.395,.05,h,.223,choose((olive,indigo,linen,clay,walnut,saffron)))
        with group(None,(-2.575,.666,-17.471)): herbs(.497,milk)
        lathe((-1.943,.666,-17.393),Y,[(0,.081),(.127,.151),(.239,.146),(.361,.041),(.523,.041)],terracotta,GLAZE)
        with group(None,(-8.916,0,-15.921),pi/2):
            for i in range(5):
                box((i-2)*.732,1.264,0,.722,2.528,.71,oak,TIMBER,.013)
                box((i-2)*.732+.242,1.121,.372,.03,.69,.038,brass,CHROME,.005)
        trailing((-6.18,1.931,-13.75),1.033,.173,milk,1.233)
        with group(None,(-.911,1.736,-16.579),-pi/2):
            box(0,0,0,1.07,1.392,.028,walnut,TIMBER)
            placard((0,0,.016),1.031,1.351,(1754,1310,268,345))
