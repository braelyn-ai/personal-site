"""Bar end weights, levers, hydraulics, switchgear and TFT instruments."""
from mesh import *


def grip(s,ktm):
    # Local X runs along the bar. Both bikes have weights in the open
    # ends of the grips, with a small hex socket through the centre.
    axis=s*X
    lathe(origin,axis,[(0,.025),(.006,.026),(.009,.021),(.018,.018),
          (.099,.019),(.111,.0185),(.114,.021),(.118,.021),(.12,.018)],tyre,RUBBER,18)
    for j in range(10):
        d=Y*cos(tau*j/10)+Z*sin(tau*j/10)
        v=axis.cross(d)*.0028
        a=axis*(.018 if ktm else .067)+d*.018
        b=axis*.107+d*.0184
        curve([a-v, a.lerp(b,.6)+v, b-v],.00084,0x101013,RUBBER,4)
    if ktm:
        # KTM's cross-hatched rubber grip.
        for j in range(8):
            tube(axis*(.02+j*.011),axis*(.021+j*.011),.01875,0x36363b,RUBBER,12,caps=False)
    else:
        for x in (.023,.049,.054):
            tube(axis*x,axis*(x+.0016),.0186,ink,RUBBER,16,caps=False)
    lathe(origin,axis,[(.117,.017),(.12,.017),(.123,.0195),(.147,.0195),(.152,.016),
          (.152,.0085),(.15,.007)],ink,STEEL,16)
    tube(axis*.151,axis*.1526,.007,graphite,STEEL,10)
    tube(axis*.1526,axis*.153,.004,0x08090a,RUBBER,6)


def switchgear(s,ktm):
    axis=s*X
    housing=0x1b1c21
    start=0xff4005 if ktm else 0xc91922
    def key(x,y,z,w,h,d,color,legend=None,angle=.39):
        with group(None,(x*s,y,z),tilt=angle):
            box(0,0,0,w,h,d,color,PLASTIC,.002)
            if legend is not None:
                placard((0,0,-d*.5-.00035),w*.81,min(h*.6,w*.253),
                        (549+82*legend,1411,77,29),pi,kind=DETAIL)
    lathe(origin,axis,[(-.048,.023),(-.044,.033),(-.017,.034),(-.012,.03),
                (-.009,.024),(-.003,.022),(0,.018)],housing,PLASTIC,14)
    box(-.032*s,0,-.013,.044,.069,.037,housing,PLASTIC,.009)
    if s<0:
        # Right rocker, starter paddle, and a hazard key.
        key(-.031,.031,-.024,.027,.02,.018,start,4,.72)
        key(-.031,.016,-.034,.028,.016,.009,start if not ktm else graphite,5)
        key(-.031,-.006,-.035,.021,.017,.012,start if ktm else ink,2)
        key(-.037,-.024,-.032,.024,.01,.01,start if ktm else graphite)
        with group(None,(-.031*s,.042,-.011),tilt=.64):
            box(0,0,0,.014,.006,.008,start,PLASTIC,.001)
            for x in (-.003,0,.003):
                box(x,.0033,0,.001,.0008,.006,paper,PAINT)
    else:
        key(-.032,.032,-.023,.031,.015,.017,graphite,3,.94)
        if ktm:
            # Circular joystick under the rider's left thumb.
            p=V((-.03,.001,-.034))
            tube(p,p-.005*Z,.017,iron,PLASTIC,16)
            tube(p-.005*Z,p-.009*Z,.008,ink,RUBBER,12)
            ring(p-.009*Z,Z,.007,.0008,steel,STEEL,12,4)
            for j in range(4):
                d=X*cos(j*pi/2)+Y*sin(j*pi/2)
                a=d.cross(Z)
                q=p+d*.012-Z*.0057
                mesh([q+d*.002,q-d*.0016+a*.003,q-d*.0016-a*.003],[(0,1,2)],paper,PAINT)
        else:
            for j in (0,1):
                key(-.043,.014-.018*j,-.034,.019,.016,.009,graphite,j)
                key(-.019,.014-.018*j,-.034,.018,.016,.009,ink,2+j)
        key(-.031,-.023,-.032,.02,.009,.014,ink)
        for t in (-1,1):
            box(-.031+t*.015,-.022,-.032,.005,.0015,.001,milk)
        key(-.044,-.035,-.02,.022,.013,.014,graphite)
    # Clamp, reach adjuster and lever pivot.
    box(-.067*s,.002,.013,.032,.041,.067,ink,STEEL,.006)
    lathe(-.067*axis,X,[(-.012,.017),(-.009,.022),(.009,.022),(.012,.017)],iron,STEEL,12)
    for y in (-.014,.016):
        p=V((-.067*s,y,-.021))
        tube(p,p-.005*Z,.005,alloy,STEEL,8)
        tube(p-.005*Z,p-.006*Z,.0026,ink,MATTE,6)
    p=V((-.042*s,.008,.047))
    tube(p-Y*.031,p+Y*.007,.013,ink,STEEL,10)
    tube(p+Y*.007,p+Y*.009,.008,steel,STEEL,6)
    tube(p+Y*.009,p+Y*.0098,.004,iron,STEEL,6)
    tube(p-X*.031*s,p+X*.002*s,.012,ink,STEEL,10)
    for j in range(3):
        q=p+X*(s*.022)+Y*.004+Z*.018
        tube(q+Y*(.0028*j),q+Y*(.0028*j+.002),.008,iron if j==1 else 0x171719,STEEL,10)
    lever=0x363538 if ktm else 0x1c1c22
    curve([(-.046*s,0,.047),(-.027*s,-.002,.063),(-.019*s,-.004,.074),
           (.004*s,-.009,.078),(.048*s,-.014,.078),(.099*s,-.021,.067),
           (.122*s,-.021,.067)],[.01,.012,.009,.007,.0065,.005,.006],lever,STEEL,9)
    ball((.126*s,-.021,.067),(.011,.009,.009),lever,STEEL,9,5)


def reservoir(s,ktm):
    # Clutch cup on the Duke, front brake fluid on both. Retaining
    # tab, ribs and a dark meniscus below the moulded cap.
    with group(None,(s*.185,1.108,.408),scale=.81 if s>0 else 1):
        lathe(origin,Y,[(-.012,.012),(-.004,.025),(.001,.027),(.035,.027),
               (.039,.026),(.043,.023)],0x48342a if ktm else 0x411d17,GLAZE,16)
        lathe(origin,Y,[(0,.0271),(.029,.0271),(.03,.026)],
              0x7d4a15 if ktm else 0x59251d,GLAZE,16,caps=False)
        lathe(origin,Y,[(.035,.028),(.037,.03),(.048,.03),(.05,.028)],ink,PLASTIC,18)
        for i in range(16):
            p=(X*sin(i*tau/16)+Z*cos(i*tau/16))*.0295
            tube(p+Y*.037,p+Y*.048,.0012,iron,RUBBER,5)
        for k in (.007,.026):
            box(0,k,-.027,.013,.001,.001,0xb19c79,GLAZE)
        box(-.013*s,.014,-.024,.004,.046,.006,graphite,STEEL,.001)
        tube((-.013*s,.044,0),(-.013*s,.051,0),.004,steel,STEEL,6)
        beam((0,-.011,0),(.025*s,-.03,-.034),.013,.005,graphite,STEEL)
        curve([(0,-.008,0),(0,-.022,.003),(.019*s,-.038,.004),(.033*s,-.04,-.006)],
              .005,ink,RUBBER,7)


def bars(s,ktm):
    curve([(.049*s,1.026,.394),(.112*s,1.026,.39),(.146*s,1.035,.382),
           (.191*s,1.063,.369),(.214*s,1.071,.366),(.354*s,1.08,.332)],
          [.015,.015,.014,.013,.011,.011],0x212228,STEEL,12)
    with group(None,(s*.263,1.074,.358),yaw=s*.173,roll=s*.068):
        grip(s,ktm)
        switchgear(s,ktm)
    # Smooth control cable loops on the inside of the fork legs. The
    # clutch line and brake line have different lengths and anchors.
    if s<0 or ktm:
        reservoir(s,ktm)
    curve([(.225*s,1.065,.391),(.201*s,1.049,.424),(.172*s,1.04,.444),
           (.127*s,1.004,.46),(.11*s,.951,.461),(.089*s,.872,.443)],.0042,tyre,RUBBER,7)
    curve([(.227*s,1.048,.357),(.2*s,1.035,.351),(.17*s,1.029,.344),
           (.111*s,.983,.361),(.069*s,.972,.369),(.048*s,.919,.418)],.0043,ink,RUBBER,7)
    for z in (.351,.437):
        tube((.176*s,1.036,z),(.165*s,1.032,z+.004),.007,graphite,STEEL,8)


def display(ktm):
    # Shallow, swept corners on the MT. A thicker rectangular bezel and
    # a taller orange LCD above the KTM's top clamp.
    with group(None,(0,1.045,.475),tilt=-.789,yaw=pi):
        outline=[(.081,-.046),(.084,-.04),(.084,.046),(.078,.055),(.062,.056),
                 (-.056,.056),(-.065,.06),(-.078,.06),(-.084,.051),(-.084,-.04),(-.079,-.046)] if ktm else [
                 (.08,-.038),(.086,-.032),(.085,-.004),(.069,.034),(.063,.038),
                 (-.062,.038),(-.069,.033),(-.085,-.004),(-.086,-.032),(-.08,-.038)]
        inner=.987 if ktm else .964
        rows=[[(x*f,y*f,z) for x,y in outline+[outline[0]]] for f,z in
              ((.843,-.027),(.947,-.019),(1,.009),(1,.021),(inner,.024))]
        strip(rows,0x191b21,PLASTIC)
        mesh(rows[0][:-1],[tuple(reversed(range(len(outline))))],ink,STEEL)
        mesh(rows[-1][:-1],[tuple(range(len(outline)))],0x27272b if ktm else 0x0d1016,GLAZE)
        w,h=(.119,.072) if ktm else (.096,.058)
        box(0,.002,.024,w+.004,h+.004,.002,0x0b0c11,GLAZE,.001)
        placard((0,.002,.0256),w,h,(802 if ktm else 548,1246,240,146),kind=DETAIL)
        if ktm:
            placard((0,-.039,.0248),.034,.0048,(879,1466,158,29),kind=DETAIL)
        else:
            for x,y,color in ((-.068,-.019,0x35bb65),(-.073,-.003,0xcf211b),(.069,-.019,0xb27b26)):
                tube((x,y,.0241),(x,y,.025),.0032,color,LAMP,9)
        for s in (-1,1):
            tube((s*.062,-.081,-.014),(s*.062,.008,-.027),.01,iron,STEEL,8)
