"""Motorcycle spares and rotary supplies on the window rack, in metres."""
from mesh import *

orange, vermilion, turquoise = 0xff5b0d, 0xc71b23, 0x008160

# Labels are printed sideways in the gaps between decals on the workshop
# sheet. The two long strips are the fronts of the cases.
premix, motorex = (1312,1642,204,128), (1532,1642,204,128)
ktm, yamaha = (1572,1358,76,264), (1660,1358,76,264)
rotary_case, moto_case = (12,205,244,44), (272,205,244,44)


def oil_bottle(moto):
    """Blow moulded litre and quart bottles, with offset pouring necks."""
    paint = 0xc7c8c0 if moto else 0x26262b
    neck = .026
    # The Motorex waist narrows, while the premix has a long sloping shoulder.
    def row(y, x, w, d):
        b = min(.009,d*.38)
        return [(x+u,y,v) for u,v in (
            (b-w,d),(w-b,d),(w,d-b),(w,b-d),(w-b,-d),(b-w,-d),(-w,b-d),(-w,d-b),(b-w,d))]
    rings = [row(0,0,.05,.028), row(.006,0,.055,.033), row(.016,0,.057,.034)]
    if moto:
        rings += [row(.087,.004,.053,.034),row(.163,.008,.049,.034),
                  row(.181,.009,.048,.032),row(.19,.008,.046,.029)]
    else:
        rings += [row(.148,0,.055,.034),row(.187,0,.058,.034),row(.197,.002,.055,.031),
                  row(.218,neck,.026,.025),row(.227,neck,.021,.022)]
    strip(rings,paint,PLASTIC)
    mesh(rings[-1][:-1],[tuple(range(8))],paint,PLASTIC)
    if moto:
        # A corrugated spout folded into the recess at the top of the can.
        strip([row(.181,-.026,.018,.03),row(.233,-.03,.012,.026),
               row(.241,-.028,.009,.021)],paint,PLASTIC)
        box(-.028,.241,0,.018,.001,.041,paint,PLASTIC)
        arc = [(x,.19+.035*sin(a),0) for i in range(15) for a in [i*pi/28]
               for x in [-.003+.035*cos(a)]]
        curve(arc,[.015 if i%2 else .018 for i in range(15)],alloy,STEEL,10)
        lathe((0,.225,0),X,[(-.021,.018),(-.009,.019),(-.006,.016),(-.003,.016)],steel,STEEL,10)
        placard((.01,.102,.0353),.15,.071,motorex,roll=pi/2)
    else:
        cap = 0x9f1327
        lathe((neck,.227,0),Y,[(0,.021),(.005,.021),(.006,.019),(.008,.022),(.028,.022),(.031,.019)],cap,PLASTIC,14)
        for i in range(12):
            with group(None,(neck,.245,0),i*tau/12):
                box(0,0,.0217,.002,.017,.0018,cap,PLASTIC)
        placard((-.003,.104,.0353),.159,.078,premix,roll=pi/2)
        for i in range(8):
            box(.046,.044+i*.011,.034,.007,.002,.002,graphite,PLASTIC)


def parts_carton(x,y,z,w,h,d,moto,yaw=0):
    paint = orange if moto else vermilion
    with group(None,(x,y,z),yaw):
        box(0,h/2,0,w,h,d,paint,MATTE,.003)
        box(0,h-.008,0,w+.006,.021,d+.005,paint,MATTE,.002)
        box(0,h+.003,0,.033,.001,d,0xca4715 if moto else 0xad1920)
        placard((0,h*.46,d/2+.002),min(w*.274,h-.03),w-.012,ktm if moto else yamaha,roll=pi/2)
        for s in (-1,1):
            placard((s*(w/2+.002),h*.46,0),min(d*.27,h-.03),d-.014,ktm if moto else yamaha,
                    yaw=s*pi/2,roll=pi/2)


def cartridge(x,y,z):
    # A single fluted surface between the pressed steel end plates.
    def pleats(h):
        return [(x+r*sin(i*tau/48),y+h,z+r*cos(i*tau/48))
                for i in range(49) for r in [.033 if i%2 else .04]]
    strip([pleats(.006),pleats(.092)],0xeea236,MATTE)
    lathe((x,y,z),Y,[(0,.037),(.002,.041),(.008,.041)],alloy,STEEL,18)
    lathe((x,y,z),Y,[(.09,.041),(.096,.041),(.098,.039),(.098,.017),(.091,.017)],alloy,STEEL,18)
    tube((x,y+.09,z),(x,y+.092,z),.016,ink,RUBBER,14)


def sprocket():
    # A dished carrier with open windows and a steel tooth ring.
    with group(None,(0,.148,0),tilt=-.22):
        def band(z,r,teeth=False):
            return [(d*cos(a),d*sin(a),z) for i in range(145) for a in [tau*i/144]
                    for d in [r-.008 if teeth and i%3==0 else r]]
        for z,side in ((.005,1),(-.005,-1)):
            strip([band(z,.151,True),band(z,.124)][::side],alloy,STEEL)
        strip([band(-.005,.151,True),band(.005,.151,True)],steel,STEEL)
        for radius,width in ((.124,.01),(.062,.014)):
            lathe(origin,Z,[(-.007,radius-width),(-.007,radius),(.007,radius),
                            (.007,radius-width),(-.007,radius-width)],0x144592,PAINT,36,False,False)
        for j in range(6):
            with group(None,roll=j*tau/6):
                box(0,.084,0,.027,.076,.011,0x184ca2,PAINT,.003)
                tube((0,.062,.004),(0,.062,.009),.007,ink,STEEL,10)
                ring((0,.062,.009),Z,.007,.0016,alloy,CHROME,10,4)


def spares():
    # Drop one bottle back and turn a couple towards the window.
    for i,logo in enumerate((rotary_case,moto_case)):
        x = -.206+i*.409
        paint = 0x272b30 if not i else turquoise
        box(x,1.099,.044,.397,.172,.434,paint,MATTE,.004)
        box(x,1.175,.044,.401,.026,.438,paint,MATTE,.002)
        placard((x,1.103,.265),.37,.074,logo)
        for j in range(3):
            with group(None,(x+.129*(j-1),1.188,.192-(.086 if j==i*2 else 0)),(.12,-.07,-.18)[j]):
                oil_bottle(bool(i))

    parts_carton(.658,1.013,.018,.438,.164,.422,False)
    parts_carton(.671,1.18,-.086,.375,.145,.22,False,-.054)
    with group(None,(.655,1.18,.065),.08): sprocket()
    parts_carton(1.134,1.013,.007,.451,.186,.466,True)
    parts_carton(1.118,1.202,.04,.364,.13,.338,True,.078)
    for j in range(2):
        cartridge(1.034+.111*j,1.335,.076-j*.028)
    ring((1.228,1.339,.116),Y,.046,.004,ink,RUBBER,22,6)
