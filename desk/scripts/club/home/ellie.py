"""Ellie and her laptop. Local +Z faces the record player, +X is her left."""
from math import exp
from mesh import *

skin, rose, nail = 0xe9b596, 0xcb806c, 0xe6a392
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
               (x,.394,.596,.078,.079),(x+.028*s,.329,z,.075,.078),
               (foot,.296,z+.006,.083,.086),(foot,.271,z-.008,.079,.078),
               (foot,.26,z+.002,.068,.07),(foot,.233,z,.061,.061)],
              denim,FABRIC,n=20)
    for k in ((0,1) if s>0 else (9,10)):
        curve([r[k] for r in leg[2:]],.0014,stitch,FABRIC,4)
    for j in (14,20,22):
        curve(leg[j][:11],.0025,0x353c49,FABRIC,4)
    with group(None,(foot,.02,z),.14*s):
        combat_boot(s)


def combat_boot(s):
    # A heavier heel with separate tread blocks under the ball of the foot.
    # Run the leather backstay to a pull loop above the folded denim.
    welt, quarters, lace = 0x312c2e, 0x28252a, 0x100f12
    for j in range(8):
        z=-.07+j*.037
        h=.02 if j in (3,4) else 0
        width=[.111,.128,.126,.112,.129,.143,.135,.099][j]
        for t in (-1,1):
            with group(None,(t*width*.24,h,z),t*(.22 if j>3 else -.18)):
                box(0,.016,0,width*.48,.032,.027,onyx,RUBBER,.004)
    form([(.019,.065,.067,-.019),(.035,.068,.069,-.019),(.043,.069,.069,-.019)],
         onyx,RUBBER,20,factor=.62)
    form([(.02,.068,.073,.129),(.034,.074,.081,.127),(.044,.075,.085,.121)],
         onyx,RUBBER,24,factor=.78)
    rim=form([(.03,.067,.136,.05),(.043,.074,.151,.059),(.055,.075,.152,.059),
              (.06,.074,.151,.059),(.064,.07,.149,.059)],welt,RUBBER,28,factor=.69)
    for j in (2,4,6):
        curve(rim[j],.0018,onyx,RUBBER,4)
    form([(.061,.069,.145,.058),(.076,.07,.148,.059),(.094,.069,.145,.057),
          (.109,.065,.133,.05),(.119,.061,.109,.032),(.139,.061,.092,.015),
          (.162,.061,.08,.001),(.185,.063,.078,.003),(.216,.068,.079,.001),
          (.238,.07,.079,.001),(.246,.066,.074,.001)],hide,HIDE,24,factor=.72)
    # Padded cuff, tongue and double seam across the toe.
    form([(.223,.07,.081,.001),(.237,.074,.084,.001),(.249,.072,.082,.001),
          (.253,.066,.075,.001)],quarters,HIDE,22,factor=.79)
    tongue=[(.117,.136),(.128,.116),(.148,.095),(.168,.085),
            (.193,.082),(.219,.084),(.24,.087),(.252,.084)]
    strip([[(.04*k,y+.001*(1-k*k),z-.008*k*k) for k in (-1,-.5,0,.5,1)] for y,z in tongue],
          quarters,HIDE,True)
    curve([(0,.174,-.077),(0,.224,-.084),(0,.267,-.094),
           (0,.279,-.084),(0,.256,-.073),(0,.239,-.067)],.006,onyx,FABRIC,6)
    for gap in (0,.005):
        curve([(.0685*sin(t),.066+.052*cos(t),.136+gap+.03*cos(t)) for t in
               ((k-9)*pi/18 for k in range(19))],.0013,welt,HIDE,5)
    holes=[(.121,.13),(.136,.109),(.15,.093),(.167,.081),
           (.186,.079),(.206,.079),(.227,.082),(.243,.083)]
    for t in (-1,1):
        rail=[(t*.031,y,z) for y,z in holes]
        smooth=spline(rail,2)
        strip([[p,(t*.049,p[1]-.009,p[2]-.01),(t*.061,p[1]-.013,p[2]-.033)]
              for p in smooth],quarters,HIDE,True)
        curve(smooth,.0025,welt,HIDE,5)
        for i,p in enumerate(rail):
            ring(p,(t*.29,max(.08,1.3-.42*i),1),.0053,.00145,alloy,STEEL,9,4)
            if i:
                y=(rail[i-1][1]+p[1])*.5
                z=(rail[i-1][2]+p[2])*.5+.011+.002*t
                curve([(t*.031,p[1],p[2]+.002),(0,y+.004,z),
                       (-t*.031,rail[i-1][1],rail[i-1][2]+.003)],.0026,lace,FABRIC,5)
        curve([(t*.063,.07,-.057),(t*.061,.122,-.04),(t*.06,.155,.018),
               (t*.067,.222,.036)],.00165,welt,HIDE,4)
    # Zip on the medial side, with a folded steel pull.
    curve([(-s*.065,.078,-.01),(-s*.063,.14,-.014),(-s*.065,.196,-.013),
           (-s*.071,.234,-.009)],.0035,steel,STEEL,5)
    box(-s*.072,.221,-.01,.003,.022,.009,steel,STEEL,.001)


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
          (1.091,.148,.08,.173),(1.118,.115,.071,.172),(1.138,.061,.053,.17),
          (1.182,.048,.045,.193),(1.249,.055,.05,.22)],skin,SKIN,32)
    # Rib-knit crop, fitted at the waist, with the collar above the two chains.
    profile=[(.744,.145,.114,.141),(.759,.144,.115,.141),(.769,.139,.11,.143),
             (.782,.136,.107,.145),(.828,.135,.108,.154),(.869,.144,.112,.156),
             (.913,.16,.13,.168),(.972,.169,.146,.175),(1.009,.168,.132,.178),
             (1.056,.158,.11,.173),(1.089,.157,.091,.171),(1.115,.136,.078,.172),
             (1.128,.096,.068,.174),(1.136,.069,.061,.177)]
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
        segment=[(.071*s,1.141,.163),(.088*s,1.126,.21),(.086*s,1.106,.247),
                 (.071*s,1.086,.266),(.054*s,1.068,.285),(.028*s,1.05,.297),(0,1.043,.3)]
        chain=spline(segment,6)
        curve(chain,.00125,steel,CHROME,5)
        for i in range(1,len(chain)-1):
            axis=(V(chain[i+1])-V(chain[i-1])).normalized()
            ring(chain[i],Z.cross(axis) if i%2 else X.cross(axis),.003,.00093,silver,CHROME,8,4)
        curve(spline([(.056*s,1.156,.184),(.059*s,1.144,.216),(.045*s,1.131,.241),
                      (0,1.122,.254)],4),.0028,silver,CHROME,6)
    # Little connecting rod, recessed wrist pin and grooved piston.
    with group(None,(0,1.041,.307),tilt=-.67):
        ring(origin,Z,.006,.0016,silver,CHROME,14,5)
        ring((0,0,-.004),X,.0047,.0011,silver,CHROME,10,5)
        tube((0,-.005,0),(0,-.025,0),.0036,silver,CHROME,12,r2=.0052)
        lathe((0,-.023,0),-Y,[(0,.009),(.001,.01),(.011,.01),(.012,.009),
              (.013,.009),(.014,.01),(.017,.01),(.018,.0095)],silver,CHROME,18)
        for y in (.0117,.0146):
            ring((0,-.023-y,0),Y,.00965,.00075,graphite,STEEL,17,4)
        tube((0,-.029,.009),(0,-.029,.0101),.003,graphite,STEEL,10)
        ring((0,-.029,.01),Z,.003,.0008,bright,CHROME,10,4)


def wrist(s):
    return (s*.133,.7445,.411),-.53*s,.107


def arm(s):
    # Right arm is a blackwork sleeve. The geometric and botanical
    # patterns go on the left, above a black watch.
    profiles=[(.116*s,1.085,.16,.04,.034),(.145*s,1.07,.158,.054,.056),
              (.165*s,1.031,.153,.049,.051),(.175*s,.983,.157,.048,.052),
              (.193*s,.907,.161,.047,.048),(.204*s,.851,.177,.04,.043),
              (.209*s,.818,.196,.037,.039),(.209*s,.797,.223,.038,.041),
              (.201*s,.785,.259,.042,.043),(.19*s,.775,.301,.038,.038),
              (.174*s,.763,.345,.033,.032),(.151*s,.753,.385,.028,.025),
              (.134*s,.745,.409,.026,.022)]
    # Carry the surface right over the wrist so the tattoo on the back of
    # her hand doesn't slide when the knuckles bend over the keyboard.
    hand_pose=pose(*wrist(s))
    for x,y,z,w,d in [(.002,0,.019,.034,.02),(.001,-.002,.039,.039,.017),
                      (-.001,-.002,.054,.04,.0145),(-.002,-.004,.063,.036,.01),
                      (-.003,-.005,.069,.031,.006)]:
        profiles.append((*hand_pose @ V((s*x,y,z)),w,d))
    n=32
    rows=path(profiles,-X*s,n,3)[4:]
    start=280 if s<0 else 772
    # Arc length gives the pattern the same scale along the upper arm,
    # through the crook of the elbow and across the forearm.
    center=[sum(row[:n],V())/n for row in rows]
    distance=[0]
    for a,b in zip(center,center[1:]):
        distance.append(distance[-1]+(b-a).length)
    u=[413*d/distance[32] if j<=32 else 413+65*(d-distance[32])/(distance[-1]-distance[32])
       for j,d in enumerate(distance)]
    # Average the normals across the inside seam as well. Unlike a label
    # the sleeve is the arm itself, and casts a shadow on the laptop.
    normals=[]
    for j,row in enumerate(rows):
        for i in range(n+1):
            around=row[(i+1)%n]-row[(i-1)%n]
            along=rows[min(len(rows)-1,j+1)][i]-rows[max(j-1,0)][i]
            normals.append(around.cross(along).normalized())
    with group('EllieInk'):
        mesh([p for row in rows for p in row],quads(len(rows),n+1),0xffffff,DETAIL,True,
             [(start+u[j],1760+256*(i/n if s>0 else 1-i/n))
              for j in range(len(rows)) for i in range(n+1)],normals,weld=True)
    mesh(rows[-1],[tuple(range(n))],skin,SKIN)
    hem=sweep([(.106*s,1.071,.167,.039,.054),(.13*s,1.069,.17,.061,.072),
               (.154*s,1.052,.161,.057,.068),(.164*s,1.025,.156,.054,.061)],
              tee,RIB,-X*s,24)
    curve(hem[-1],.003,onyx,FABRIC,5)
    if s>0:
        watch()
    else:
        axis=V((.51,-.242,.81)).normalized()
        for i,color in enumerate((silver,onyx)):
            ring((-.153+.009*i,.755-.004*i,.38+.014*i),axis,.032,.0033,color,CHROME if i==0 else RUBBER,26,7)
    hand(s)


def watch():
    # Local Z runs down the forearm. The silicone band is oval in
    # section and sits below the back of the rounded black case.
    with group(None,(.149,.752,.389),-.564,.25):
        band=[]
        for z,r in [(-.011,-.003),(-.011,-.0006),(-.010,0),(.010,0),(.011,-.0006),(.011,-.003)]:
            band.append([((.0305+r)*cos(a),(.027+r)*sin(a),z) for a in (i*tau/32 for i in range(33))])
        strip(band,onyx,RUBBER,True)

        def bezel(y,r):
            row=[]
            for j in range(4):
                x=.013 if j in (0,3) else -.013
                z=-.0105 if j<2 else .0105
                for i in range(5):
                    a=(j+i*.25)*pi/2
                    row.append((x+r*cos(a),y,z-r*sin(a)))
            return row+[row[0]]

        shape([bezel(.022,.005),bezel(.024,.008),bezel(.031,.008),
               bezel(.033,.007)],0x21242a,STEEL)
        shape([bezel(.033,.007),bezel(.0339,.0065),
               bezel(.0345,.005)],0x11151c,GLAZE)
        tube((.008,.028,.018),(.008,.028,.021),.0032,graphite,CHROME,14)
        box(-.006,.028,.0185,.01,.0025,.0011,steel,STEEL,.0005)


def fingernail(rows):
    # Wrap the nail around the same surface as the last joint. The cuticle
    # rounds into the skin and the pale free edge follows the fingertip.
    plate=[]
    for j,width in enumerate((.58,.91,1,1,.97,.86,.61)):
        row=rows[j]
        center=sum(row[:-1],V())/16
        arc=[]
        for i in range(-2,3):
            u=4+i*width
            p=row[int(u)].lerp(row[int(u)+1],u-int(u))
            arc.append(p+(p-center).normalized()*.00046)
        plate.append(arc)
    strip(plate[:-1],nail,SKIN,True)
    strip(plate[-2:],0xffdfc5,SKIN,True)


def hand(s):
    with group(None,*wrist(s)):
        thumb=sweep([(-s*.018,-.003,.022,.015,.013),(-s*.032,-.006,.032,.014,.013),
                     (-s*.043,-.008,.046,.011,.01),(-s*.048,-.011,.058,.01,.0095),
                     (-s*.051,-.012,.063,.0095,.009),(-s*.052,-.014,.068,.009,.008),
                     (-s*.053,-.017,.074,.008,.007),(-s*.054,-.02,.079,.007,.005),
                     (-s*.054,-.021,.081,.003,.002)],skin,SKIN,V((.72,s*.69,0)),16)
        fingernail(thumb[8:15])
        # Taper from the knuckle to a rounded finger pad. The index and
        # middle fingers have separate pivots for alternating keystrokes.
        for i,(x,length,width,drop) in enumerate((
                (-.029,.062,1,.014),(-.01,.066,1.03,.014),(.009,.058,.96,.015),(.026,.043,.82,.014))):
            side='Left' if s>0 else 'Right'
            joint='Ellie'+side+('Index','Middle')[i] if i<2 else None
            with group(joint,(x*s,-.004,.056),x*s*3.4):
                bend=length-.013
                profile=[(0,0,-.007,.0108,.010),(0,.001,.005,.0101,.01),
                         (0,.004,bend*.37,.0085,.0085),(0,.004,bend*.54,.0092,.0088),
                         (0,.002,bend*.72,.0084,.008),(0,-.0015,bend*.87,.0078,.0076),
                         (0,-drop+.008,length-.013,.008,.0078),(0,-drop+.005,length-.008,.0078,.0075),
                         (0,-drop+.002,length-.002,.0076,.007),(0,-drop,length+.002,.0066,.0057),
                         (0,-drop-.001,length+.0045,.004,.0038),(0,-drop-.001,length+.0055,.0018,.0018)]
                finger=sweep([(x,y,z,w*width,d*width) for x,y,z,w,d in profile],skin,SKIN,n=16)
                fingernail(finger[12:19])
                if i==1 and s>0:
                    ring((0,.003,.017),Z,.0103,.00165,silver,CHROME,18,6)


def laptop():
    # A midnight 15-inch MacBook on the lap. The keyboard faces Ellie
    # and the die-cut turtle on the outer lid faces the speakers.
    with group(None,(0,.696,.476),tilt=.071):
        box(0,0,0,.356,.014,.235,midnight,STEEL,.006)
        box(0,.006,.034,.317,.005,.126,onyx,RUBBER,.002)
        # Fifteen units across, including the staggered modifier keys.
        # The legends share a spare strip of the detail sheet with the ink.
        layout=[(1,1,1,1.25,5.5,1.25,1,1,1,1), (2.25,)+(1,)*10+(2.75,),
                (1.75,)+(1,)*11+(2.25,), (1.5,)+(1,)*12+(1.5,),
                (1,)*13+(2,), (1.5,)+(1,)*12+(1.5,)]
        for j,row in enumerate(layout):
            start=7.5
            z=-.018+j*.0205
            for i,w in enumerate(row):
                x=(start-w/2)*.02055
                start-=w
                box(x,.009,z,.02055*w-.002,.004,.0185,0x1d2129,MATTE,.0009)
                if j==0 and i==4:
                    continue
                region=(10+36*(i+14*(j//3)),260+36*(j%3),30,30)
                placard((x,.01124,z),.015,.015,region,pi,-pi/2,kind=DETAIL)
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
    with group('EllieEyes'):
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
