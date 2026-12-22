"""Ellie and her laptop. Local +Z faces the record player, +X is her left."""
from math import exp
from mesh import *

skin, rose, nail = 0xe9b596, 0xcb806c, 0xf1c2ae
coffee, umber, russet, cocoa = 0x311c1c, 0x492824, 0x603329, 0x432124
tee, denim, stitch, onyx = 0x302a2b, 0x212835, 0x918879, 0x121117
silver, midnight, hide = 0xd5ccbe, 0x192c48, 0x1a161b
neck = (0,1.194,.211)


def spline(points,subdivisions):
    """Catmull-Rom interpolation of the profile rails, including radii."""
    out=[]
    for i,(p,q) in enumerate(zip(points,points[1:])):
        r,s=points[max(0,i-1)],points[min(len(points)-1,i+2)]
        for j in range(subdivisions):
            t=j/subdivisions
            out.append(tuple(a+.5*t*(b-c+t*((2*c-5*a+4*b-d)+t*(3*(a-b)+d-c)))
                             for a,b,c,d in zip(p,q,r,s)))
    return out+[points[-1]]


def shape(rows,color,kind=MATTE,cap=True):
    strip(rows,color,kind,True)
    if cap:
        end=tuple(range(len(rows[0])-1))
        mesh(rows[0],[tuple(reversed(end))],color,kind)
        mesh(rows[-1],[end],color,kind)


def form(sections,color,kind=MATTE,n=24,side=0,factor=1):
    """Horizontal oval sections given by (height, half width, depth, centre z)."""
    def roundoff(x):
        return (-1 if x<0 else 1)*abs(x)**factor
    rows=[[(side+w*roundoff(sin(a)),y,z+d*roundoff(cos(a))) for a in (i*tau/n for i in range(n+1))]
          for y,w,d,z in spline(sections,2)]
    shape(rows,color,kind)
    return rows


def path(profiles,axis=X,n=16,subdivisions=2):
    # Carry a continuous radial frame through bends at the elbows, knees
    # and wrists. Each row has a duplicate seam for wrapping ink or cloth.
    points=spline(profiles,subdivisions)
    center=[V(p[:3]) for p in points]
    rings=[]
    for j,(cx,cy,cz,w,d) in enumerate(points):
        tangent=(center[min(len(center)-1,j+1)]-center[max(0,j-1)]).normalized()
        axis=(axis-axis.dot(tangent)*tangent).normalized()
        second=tangent.cross(axis)
        rings.append([center[j]+axis*(w*cos(a))+second*(d*sin(a)) for a in (i*tau/n for i in range(n+1))])
    return rings


def sweep(profiles,color,kind=MATTE,axis=X,n=16,subdivisions=2):
    rows=path(profiles,axis,n,subdivisions)
    shape(rows,color,kind)
    return rows


def locks(points,color,axis=X,flat=.63,n=8):
    sweep([(*p,r,r*flat) for *p,r in points],color,HAIR,axis,n,3)


def denim_leg(s):
    # Relaxed, wide-leg denim. Keep the two planted feet slightly staggered.
    x=.123*s
    z=.607 if s>0 else .645
    foot=x+.049*s
    leg=sweep([(.083*s,.601,.107,.079,.077),(.084*s,.606,.204,.095,.104),
               (.088*s,.604,.319,.092,.096),(.098*s,.597,.451,.084,.085),
               (x,.583,.542,.072,.077),(x,.559,.581,.075,.069),
               (x,.499,.601,.068,.071),(x,.452,.604,.077,.072),
               (x,.394,.596,.08,.081),(x+.021*s,.321,z,.077,.081),
               (foot,.245,z,.082,.078),(foot,.204,z+.011,.086,.084),
               (foot,.17,z-.005,.093,.083),(foot,.134,z,.085,.081)],
               denim,FABRIC,n=16)
    for k in ((0,1) if s>0 else (7,8)):
        curve([r[k] for r in leg[2:]],.00155,stitch,FABRIC,4)
    for j in (14,22,25):
        curve(leg[j][:9],.003,0x353c49,FABRIC,4)
    with group(None,(foot,.02,z),.14*s):
        # Lugged black sneakers with contrast eyelets.
        for j in range(7):
            box(0,.021,-.077+.041*j,.136,.04,.031,onyx,RUBBER,.007)
        form([(.033,.064,.148,.061),(.058,.075,.154,.059),(.074,.073,.15,.058),
              (.099,.068,.136,.05),(.131,.065,.09,.019),(.169,.067,.085,.008)],
             hide,HIDE,16,factor=.68)
        for t in (1,-1):
            curve([(.062*t,.068,-.059),(.074*t,.068,.039),(.069*t,.068,.164),
                   (.035*t,.068,.204),(0,.068,.209)],.004,steel,RUBBER,5)
            for i in range(4):
                p=(.036*t,.108+i*.008,.163-i*.02)
                ring(p,(0,.85,.53),.006,.002,steel,CHROME,7,4)
                curve([p,(0,.126+i*.007,.164-i*.019),(-.036*t,.114+i*.008,.146-i*.02)],.003,onyx,FABRIC,4)


def jeans():
    form([(.493,.108,.073,.153),(.519,.184,.128,.145),(.602,.196,.146,.132),
          (.653,.181,.14,.133),(.687,.159,.119,.133),(.695,.157,.111,.133)],denim,FABRIC)
    for s in (-1,1):
        denim_leg(s)
    form([(.656,.181,.137,.129),(.666,.18,.137,.129),(.706,.171,.124,.129),
          (.714,.168,.122,.129)],hide,HIDE,32)
    for i in range(-10,11):
        a=i*.171
        for y in (.675,.695):
            z=.129+.138*cos(a)
            ring((.18*sin(a),y,z),(sin(a),0,cos(a)),.0069,.0019,silver,CHROME,8,4)
    ring((.008,.686,.269),Z,.033,.004,alloy,CHROME,17,5)
    ring((.036,.678,.27),Z,.021,.004,silver,CHROME,13,5)
    curve([(.03,.676,.27),(.106,.617,.292),(.168,.607,.283),(.199,.656,.175)],.004,steel,CHROME)

def torso():
    form([(.674,.158,.104,.135),(.724,.145,.105,.139),(.781,.123,.093,.15),
          (.829,.13,.097,.155),(.949,.145,.11,.165),(1.028,.138,.093,.157),
          (1.091,.161,.08,.173),(1.118,.128,.071,.172),(1.138,.061,.053,.17),
          (1.182,.048,.045,.193),(1.249,.055,.05,.22)],skin,SKIN,32)
    # Rib-knit crop, fitted at the waist, with the collar above the two chains.
    profile=[(.744,.145,.114,.141),(.759,.144,.115,.141),(.769,.139,.11,.143),
             (.782,.136,.107,.145),(.828,.135,.108,.154),(.869,.144,.112,.156),
             (.913,.16,.13,.168),(.972,.169,.146,.175),(1.009,.168,.132,.178),
             (1.056,.164,.11,.173),(1.089,.181,.091,.171),(1.115,.155,.078,.172),
             (1.128,.104,.068,.174),(1.136,.069,.061,.177)]
    rows=[]
    for y,w,d,z in spline(profile,3):
        row=[]
        for i in range(49):
            a=(i-24)*tau/48
            x=w*sin(a)
            u=cos(a)
            drape=(.009+.004*cos(x*69+y*36))*exp(-((y-.888)/.126)**2)*(sin(a)**2)
            depth=d*u+.034*exp(-((abs(x)-.073)/.051)**2-((y-.97)/.076)**2)*max(0,u)+drape*u
            row.append(V((x,y-.004*cos(7*a)*exp(-((y-.75)/.08)**2),z+depth)))
        rows.append(row)
    strip(rows,tee,RIB,True)
    curve(rows[1],.005,onyx,FABRIC,5)
    curve(rows[-1],.006,onyx,FABRIC,5)
    # The print follows the front of the shirt.
    pts=[p+V((0,0,.0013)) for row in rows[15:28] for p in row[17:32]]
    mesh(pts,quads(13,15),0xffffff,DETAIL,True,
         [(1830+200*i/14,1766+200*(1-j/12)) for j in range(13) for i in range(15)])
    for s in (-1,1):
        segment=[(.095*s,1.135,.172),(.106*s,1.111,.222),(.097*s,1.08,.258),
                 (.086*s,1.053,.286),(.079*s,1.023,.318),(.049*s,.995,.345),(0,.973,.344)]
        curve(spline(segment,3),.0025,silver,CHROME,5)
        for i in range(1,len(segment)-1):
            ring(segment[i],V(segment[i+1])-V(segment[i-1]),.003,.0014,silver,CHROME,7,4)
        curve(spline([(.059*s,1.154,.18),(.067*s,1.134,.221),(.046*s,1.119,.25),
                      (0,1.108,.258)],4),.004,silver,CHROME,6)
    ring((0,.969,.344),Z,.008,.0018,silver,CHROME,11,4)
    lathe((0,.966,.344),-Y,[(0,.005),(.023,.006),(.027,.011),(.039,.011)],silver,CHROME,10)


def arm(s):
    # Right arm is a blackwork sleeve. The geometric and botanical
    # patterns go on the left, above a black watch.
    profiles=[(.131*s,1.085,.16,.04,.034),(.169*s,1.071,.158,.06,.06),
              (.201*s,1.026,.155,.053,.054),(.214*s,.977,.157,.052,.054),
              (.225*s,.904,.164,.05,.049),(.237*s,.858,.172,.042,.044),
              (.237*s,.82,.194,.038,.039),(.233*s,.8,.217,.04,.043),
              (.221*s,.789,.259,.042,.042),(.201*s,.776,.3,.04,.038),
              (.177*s,.76,.345,.034,.033),(.151*s,.745,.385,.029,.026),
              (.134*s,.736,.409,.026,.023)]
    sleeve=path(profiles,-X*s,24,3)
    start=280 if s<0 else 772
    rows=sleeve[4:]
    mesh([p for row in rows for p in row],quads(len(rows),25),0xffffff,DETAIL,True,
         [(start+478*j/(len(rows)-1),1760+256*(i/24 if s>0 else 1-i/24))
          for j in range(len(rows)) for i in range(25)])
    hem=sweep([(.118*s,1.071,.167,.046,.054),(.161*s,1.068,.173,.066,.079),
               (.184*s,1.057,.162,.065,.073),(.195*s,1.036,.159,.059,.067)],
              tee,RIB,-X*s,20)
    curve(hem[-1],.003,onyx,FABRIC,5)
    axis=V((-.51*s,-.306,.81)).normalized()
    if s>0:
        tube((.154,.746,.379),(.142,.739,.399),.032,onyx,RUBBER,18)
        with group(None,(.149,.77,.395),.593,tilt=-.34):
            box(0,0,0,.043,.012,.038,ink,STEEL,.006)
            box(0,.006,0,.036,.003,.032,0x151d27,GLAZE,.001)
            tube((.023,0,0),(.025,0,0),.004,steel,CHROME,7)
    else:
        for i,color in enumerate((silver,onyx)):
            ring((-.153+.009*i,.747-.005*i,.38+.014*i),axis,.032,.0037,color,CHROME if i==0 else RUBBER,15,5)
    hand(s)


def hand(s):
    with group(None,(s*.133,.735,.411),-.53*s,tilt=.136):
        sweep([(0,0,-.013,.026,.022),(.002,0,.019,.036,.02),
               (0,-.005,.047,.042,.017),(-.003,-.004,.065,.035,.014)],skin,SKIN,n=14)
        sweep([(-s*.024,-.004,.023,.014,.014),(-s*.043,-.01,.04,.012,.013),
               (-s*.051,-.01,.062,.01,.009),(-s*.054,-.02,.08,.005,.006)],skin,SKIN,n=9)
        for i in range(4):
            x=s*(i-1.6)*.019
            length=(.06,.067,.061,.044)[i]
            with group(('TypeLeft' if s>0 else 'TypeRight') if i<2 else None,(x,-.004,.059),x*4):
                sweep([(0,0,0,.011,.011),(0,.004,.021,.01,.009),
                       (0,0,length*.7,.009,.009),(0,-.011,length,.008,.008),
                       (0,-.015,length+.005,.004,.004)],skin,SKIN,n=9)
                ball((0,-.002,length-.005),(.006,.004,.007),nail,PAINT,7,4)
                if i==1 and s>0:
                    ring((0,.003,.018),Z,.011,.002,silver,CHROME,10,5)
        if s<0:
            curve([(-.016,.016,-.016),(-.028,.019,.021),(-.029,.015,.045),(-.017,.009,.059)],.0036,0x402e31)

def laptop():
    # A midnight 15-inch MacBook on the lap. The keyboard faces Ellie
    # and the die-cut turtle on the outer lid faces the speakers.
    with group(None,(0,.696,.476),tilt=.071):
        box(0,0,0,.356,.014,.235,midnight,STEEL,.006)
        box(0,.006,.034,.317,.005,.126,onyx,RUBBER,.002)
        for j in range(6):
            for i in range(14):
                if j==0 and 4<=i<=9: continue
                box((i-6.5)*.0219,.009,-.018+j*.0205,.019,.004,.017,0x151720,MATTE,.001)
                box((i-6.5)*.0219,.0112,-.018+j*.0205,.003,.0004,.002,0xb7bac2)
        box(0,.009,-.018,.129,.004,.017,0x151720,MATTE,.001)
        box(0,.007,-.072,.141,.001,.076,0x0c1421,STEEL)
        box(0,.0075,-.072,.139,.001,.074,0x263850,STEEL)
        tube((-.152,.008,.112),(.152,.008,.112),.008,0x151921,STEEL,10)
        for z in (.036,.058,.081):
            box(.178,0,z,.001,.004,.012,ink)
        with group(None,(0,.007,.112),tilt=.308):
            box(0,.108,0,.353,.222,.008,midnight,STEEL,.0038)
            box(0,.108,-.004,.347,.217,.002,0x0f1018,PAINT,.0009)
            placard((0,.109,-.0056),.339,.207,(1496,1766,320,200),pi,kind=DETAIL)
            box(0,.209,-.006,.032,.009,.001,onyx)
            tube((0,.21,-.006),(0,.21,-.0067),.0025,0x35526a,GLAZE,8)
            placard((0,.115,.0047),.106,.096,(1268,1767,216,196),kind=DETAIL)


# Chin to crown. The nose, cheeks and sockets share a continuous surface.
skull=[(-.009,.016,.05,.021),(-.005,.029,.048,.03),(.003,.04,.045,.037),
       (.012,.052,.04,.043),(.022,.061,.038,.045),(.042,.069,.026,.057),(.063,.075,.016,.066),
       (.077,.077,.01,.071),(.093,.076,.008,.071),(.113,.078,.007,.074),
       (.135,.079,.003,.076),(.158,.077,0,.074),(.184,.07,-.002,.067),
       (.202,.051,-.002,.048),(.213,.028,-.002,.029),(.218,.006,0,.01)]


def face_z(x,y):
    i=next((k-1 for k,p in enumerate(skull) if p[0]>y),len(skull)-2)
    a,b=skull[max(0,i)],skull[max(0,i)+1]
    t=(y-a[0])/(b[0]-a[0])
    _,w,z,d=(v+(b[j]-v)*t for j,v in enumerate(a))
    def spot(cx,cy,dx,dy):
        return exp(-((abs(x)-cx)/dx)**2-((y-cy)/dy)**2)
    form=.011*spot(.039,.065,.019,.024)-.006*spot(.032,.096,.022,.012)
    form+=.013*spot(.0,.081,.009,.033)+.014*spot(.001,.061,.011,.008)
    form+=.006*spot(.012,.058,.006,.004)+.004*spot(.006,.034,.029,.012)
    return z+d*max(0,1-(x/w)**2)**.39+form


def face_point(x,y,offset=.0012):
    return (x,y,face_z(x,y)+offset)


def face():
    sections=[]
    colors=[]
    n=64
    for a,b in zip(skull,skull[1:]):
        count=6 if .017<a[0]<.106 else 3
        for i in range(count):
            y,w,z,d=(v+(b[j]-v)*i/count for j,v in enumerate(a))
            ring_points=[]
            for j in range(n+1):
                u=(j-n//2)*tau/n
                x=w*sin(u)
                if cos(u)>0:
                    depth=face_z(x,y)
                else:
                    depth=z+(d+.025)*cos(u)
                ring_points.append((x,y,depth))
                if j<n:
                    blush=exp(-((abs(x)-.042)/.021)**2-((y-.062)/.021)**2)*max(0.,cos(u))
                    colors.append(0xe90000+(int(181-31*blush)<<8)+int(150-16*blush))
            sections.append(ring_points)
    shape(sections,colors,SKIN)
    # A slightly open smile, defined lids, nose wings and pierced ears.
    for s in (-1,1):
        ball((.076*s,.078,.006),(.012,.023,.014),skin,SKIN,10,7)
        ball((.081*s,.081,.013),(.007,.012,.008),rose,SKIN,10,5)
        ring((.079*s,.052,.016),(.83*s,0,.42),.009,.00155,silver,CHROME,14,5)
        ball((.079*s,.06,.02),(.003,.003,.003),silver,CHROME,8,4)
        nostril=[face_point(x*s,y,.0009) for x,y in [(.005,.056),(.008,.055),(.012,.056),(.013,.057)]]
        curve(nostril,[.0004,.0012,.00115,.0004],0x92594d,MATTE,5)
        eye(s)
    smile=[]
    for i in range(29):
        t=i/14-1
        x=t*.028
        y=.031+.0054*t*t
        width=(1-t*t)**.68
        smile.append([face_point(x,y+dy*width,.0016+dz*width) for dy,dz in [
            (.0062+.0018*exp(-((abs(t)-.23)/.17)**2),0),(.004,.003),
            (.0026,.0019),(-.001,.0014),(-.0026,.0012),(-.005,.0032),(-.008,.0003)]])
    for k,color in enumerate((0xbf7167,0x9b4950,0xf6e1d3,0x82423e,0xc96a63,0xda8776)):
        strip([row[k:k+2] for row in smile],color,SKIN,True)
    with group('EllieLids'):
        for s in (-1,1):
            # Top lid and a fine black wing, with the movable eye below.
            lid=[(.014,.089,.0002),(.019,.094,.0011),(.029,.098,.0017),(.039,.098,.0018),
                 (.046,.096,.00185),(.051,.093,.00195),(.055,.094,.0013),(.06,.097,.0001)]
            lid=spline(lid,3)
            curve([face_point(s*x,y,.0038) for x,y,_ in lid],[r for _,_,r in lid],onyx,MATTE,6)


def eye(s):
    # The lower lash and the brow stay in place during the blink.
    brow=spline([(.014,.109,.002),(.023,.113,.0031),(.037,.116,.003),
                 (.048,.114,.0022),(.06,.108,.0004)],3)
    curve([face_point(s*x,y) for x,y,_ in brow],[r for _,_,r in brow],coffee,MATTE)
    eyelid=[(.014,.089),(.02,.087),(.031,.085),(.043,.086),(.052,.092)]
    curve([face_point(s*x,y,.0021) for x,y in eyelid],[.00035,.00055,.0007,.0007,.0011],0x724637,MATTE)
    with group('EllieLids'):
        white=[]
        for x,lower,upper in spline([(.014,.089,.089),(.02,.087,.094),(.031,.085,.097),
                                     (.043,.086,.096),(.052,.092,.092)],3):
            offset=.0018+.0025*(1-((x-.033)/.019)**2)
            white.append([face_point(s*x,lower,offset),face_point(s*x,upper,offset)])
        strip(white,0xead8c7,MATTE,True)
        for r,z,col in ((.0072,.0052,0x35201c),(.0058,.0056,0x644233),(.0041,.0062,0x191414)):
            pts=[face_point(s*.032+r*cos(a),max(.0856,min(.096,.091+r*sin(a))),z)
                 for a in (i*tau/20 for i in range(20))]
            mesh(pts+[face_point(s*.032,.091,z+.0004)],[(i,(i+1)%20,20) for i in range(20)],col,MATTE,True)
        ball(face_point(.032*s-.0028,.093,.0072),(.0017,.0017,.001),paper,LAMP,7,5)

def hair():
    # A softly parted fringe, longer at the temples. The cut varies from
    # cheek length in front to the collar at the nape.
    crown=[]
    for j in range(13):
        row=[]
        for i in range(49):
            a=tau*(i/48-.5)
            limit=1.48+1.191*(1-exp(-(a/.91)**4))
            t=.012+(limit-.012)*j/12
            row.append((.092*sin(a)*sin(t),.13+.106*cos(t),-.008+.111*cos(a)*sin(t)))
        crown.append(row)
    strip(crown,coffee,HAIR,True)
    for i in range(16):
        a=(i/15-.5)*3.54
        x,z=sin(a),-cos(a)
        end=-.191-.034*sin(3.43*i)
        wave=[(.02*x,.215,.041*z,.02),(.066*x,.191,.079*z,.028),
               (.088*x,.087,.095*z,.034),(.099*x,.012,.097*z,.035),
               (.104*x+.013*sin(i),-.067,.107*z,.039),
               (.116*x+.011*cos(2*i),-.139,.109*z+.027*x*x,.031),
               (.113*x,end,.11*z+.055*x*x,.006)]
        locks(wave,(umber,coffee,cocoa,coffee)[i%4],V((cos(a),0,sin(a))),.81)
        if i%3!=1:
            strand=[(u+r*x*.84,y,v+r*z*.84,.0026*r/.034) for u,y,v,r in wave]
            locks(strand,russet if i%3 else cocoa,V((cos(a),0,sin(a))),.51,5)
    for s in (-1,1):
        for i in range(4):
            k=i/3
            # Swept waves dropping over the collarbones.
            pts=[(.012*s,.222,.036-.047*k,.016),(.064*s,.191,.066-.071*k,.022),
                 ((.077+.007*k)*s,.119,.062-.067*k,.021),
                 ((.071+.026*k)*s,.065,.037-.047*k,.013+.008*k),
                 ((.083+.014*k)*s,-.003,.043+.01*k,.019),
                 ((.077+.032*k)*s,-.071,.074-.018*k,.024),
                 ((.113+.023*k)*s,-.118,.094-.028*k,.019),
                 ((.126-.015*k)*s,-.161-.025*k,.097-.019*k,.012),
                 ((.102+.031*k)*s,-.192-.031*k,.119-.018*k,.001)]
            locks(pts,(umber,coffee,cocoa,coffee)[i],V((s*.44,0,-.8)))
            strand=spline([(x+s*.004,y,z+r*.938) for x,y,z,r in pts],3)
            curve(strand,[.0007+.0012*sin(pi*i/(len(strand)-1)) for i in range(len(strand))],russet,HAIR,4)
        locks([(.062*s,.16,.071,.003),(.081*s,.1,.049,.004),
               (.072*s,.049,.046,.002),(.077*s,.016,.063,.0005)],russet)
        locks([(.086*s,.081,.049,.003),(.068*s,-.003,.057,.0035),
               (.059*s,-.041,.079,.003),(.091*s,-.103,.1,.003),
               (.127*s,-.147,.106,.002),(.121*s,-.208,.12,.0003)],cocoa)
        for i in range(6):
            k=i/5
            x0=(.006+k*.017)*s+.004
            end=.125-.014*sin(i*.94)+.007*s-.016*k
            locks([(x0,.224,.036,.008),((.008+k*.039)*s,.192,.086-.024*k,.016),
                   ((.008+k*.056)*s,.154,.107-.036*k,.015),
                   ((.019+k*.051)*s,.129,.103-.047*k,.012),
                   ((.023+k*.055)*s,end,.095-.051*k,.0009)],
                  (cocoa,umber,russet,coffee,umber,cocoa)[i],X,.56)
        locks([(.004*s,.221,.044,.006),(.016*s,.165,.105,.006),
               (.006*s,.126,.103,.0035),(.011*s,.111-.008*s,.099,.0006)],umber)


def guest():
    # These separate batches correspond to the pivots in home/ellie.ts.
    with group('Ellie',(-4.81,0,-3.14),-pi/2):
        jeans()
        torso()
        laptop()
        for s in (-1,1):
            arm(s)
        with group('EllieHead',neck):
            face()
            hair()
