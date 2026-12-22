"""Upholstery, books and listening room furniture."""
from mesh import *
from kitchen import cup
from plants import herbs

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
                pad(origin,(.46,.454,.221),hue,.59,True)
        # Loose blanket folded over the end, flowing over the front seam.
        rows = []
        for j in range(13):
            y,z = [(.559,-.013),(.555,.024),(.554,.16),(.552,.26),(.549,.433),
                   (.532,.521),(.478,.55),(.403,.548),(.322,.531),(.262,.529),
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
        with group(None,(-5.044,0,-1.383)):
            lathe(origin,Y,[(0,.214),(.034,.219),(.052,.17),(.069,.08)],ink,STEEL,18)
            tube((0,.032,0),(0,1.762,0),.019,brass,CHROME,9)
            curve([(0,1.762,0),(0,1.965,0),(-.02,2.092,-.019),(-.096,2.195,-.104),
                   (-.191,2.23,-.248),(-.309,2.191,-.377),(-.365,2.102,-.448)],.017,brass,CHROME,10)
            with group(None,(-.365,2.103,-.448),tilt=.333,roll=-.164):
                lathe(origin,Y,[(-.213,.252),(-.171,.255),(-.073,.203),(.009,.027)],0x1f4948,STEEL,24)
                tube((0,-.214,0),(0,-.216,0),.242,0xffd58f,BULB,20)
                ball((0,-.219,0),(.069,.058,.069),0xffda96,BULB)
        for j in range(2):
            with group(None,(-4.898+j*.786,2.296,-.043),pi):
                box(0,0,0,.691,.888,.034,iron,STEEL)
                placard((0,0,.019),.663,.856,(1754,598+j*356,268,345))
