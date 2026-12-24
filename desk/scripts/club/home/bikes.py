"""Two street bikes, modelled from the rider's photographs in metres."""
from math import ceil
from mesh import *
from helmets import helmet
from exhaust import gp2, evolution
from bike_controls import bars, display

orange, flame = 0xff5100, 0xfd3004
yamaha, cobalt = 0x112f93, 0x122666
titanium, carbon = 0x908679, 0x252730
golddust = 0xe7a624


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


def side_faces(points,faces,s):
    """Keep mirrored shells facing outwards during the occlusion bake."""
    result=[]
    for face in faces:
        a,b,c,d=[V(points[i]) for i in face]
        normal=(c-a).cross(d-b)
        result.append(face[::-1] if s*normal.x<0 else face)
    return result


def cheek(points, color, kind=PAINT):
    """Folded, mirrored body panels defined along their crease."""
    for side in (-1,1):
        p = [V((x*side,y,z)) for x,y,z in points]
        centre = sum(p,origin.copy())/len(p)+X*.018*side
        faces=[]
        for i in range(len(p)):
            j=(i+1)%len(p)
            a,b=p[i]-centre,p[j]-centre
            faces.append((j,i,len(p)) if a.cross(b).x*side<0 else (i,j,len(p)))
        mesh(p+[centre],faces,color,kind)


def fairing(corners,color,trim,mark=None,rect=(.08,.18,.91,.74),sheet=DETAIL,finish=PAINT,inlays=(),
            rivets=(),bulge=.005,depth=.013,vertical=False):
    """Fold a panel from rear to nose. Keep its transfer on the same ruled surface."""
    a,b,c,d=map(V,corners)
    for s in (-1,1):
        def panel_point(u,v,offset):
            p=a.lerp(b,u).lerp(d.lerp(c,u),v)
            return ((p.x+offset+bulge*sin(pi*u)*sin(pi*v))*s,p.y,p.z)
        face=[panel_point(i/10,j/6,0) for j in range(7) for i in range(11)]
        mesh(face,side_faces(face,quads(7,11),s),color,finish,True)
        liner=[panel_point(i/4,j/3,-depth) for j in range(4) for i in range(5)]
        mesh(liner,side_faces(liner,quads(4,5),-s),trim,MATTE,True)
        loop=[a,b,c,d,a]
        if (b-a).cross(d-a).x*s<0:
            loop.reverse()
        # The moulded return edge is painted before it turns under.
        strip([[((p.x+delta)*s,p.y,p.z) for p in loop] for delta in (-.003,0)],color,finish)
        strip([[((p.x+delta)*s,p.y,p.z) for p in loop] for delta in (-depth,-.003)],trim,PLASTIC)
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
            stripe=[panel_point(u,v,.0014+.00078*i) for row in path for u,v in row]
            mesh(stripe,side_faces(stripe,quads(len(path),2),s),tint,PAINT,True)
        if mark is not None:
            x,y,w,h=mark
            u0,v0,u1,v1=rect
            cells=[(i/8,j/4) for j in range(5) for i in range(9)]
            points=[panel_point(u0+(u1-u0)*u,v0+(v1-v0)*v,.0023+.00078*len(inlays)) for u,v in cells]
            if vertical:
                points=[panel_point(u0+(u1-u0)*u+.04*v,v0+(v1-v0)*v,.0023+.00078*len(inlays)) for u,v in cells]
                cells=[(v,1-u) for u,v in cells]
            mesh(points,side_faces(points,quads(5,9),s),0xffffff,sheet,True,
                 [(x+(1-u if s>0 else u)*w,y+v*h) for u,v in cells])



def studs(p,axis,r,n=6,size=.005):
    a,b=axis_frame(V(axis).normalized())
    for i in range(n):
        angle=i*tau/n
        q=V(p)+(a*cos(angle)+b*sin(angle))*r
        tube(q,q+V(axis)*.004,size,alloy,CHROME,6)


def spokes(front,ktm,paint):
    # Sections along a spoke are (radius, dish, half depth, half width, sweep).
    # On the Duke the web stops short of the rim, leaving a window between
    # the two cast ribs. The MT has a thinner, swept five-point star.
    if ktm:
        if front:
            stations=[(.029,0,.026,.022,0),(.06,0,.018,.017,.001),
                      (.121,0,.014,.013,.002),(.177,0,.016,.012,.001),
                      (.188,0,.019,.013,0),(.2,0,.027,.02,0)]
        else:
            stations=[(.028,-.028,.029,.026,0),(.05,-.027,.026,.023,0),
                      (.108,-.019,.02,.017,.002),(.176,-.009,.017,.014,.002),
                      (.185,-.004,.021,.015,.001),(.201,0,.033,.023,0)]
        edge=[(.17,.43),(.91,.55),(1,.78),(.8,1),(-.8,1),(-1,.8),(-1,.6),(-.34,.43)]
    else:
        stations=[(.028,0,.025,.023,0),(.065,0,.019,.017,.003),
                  (.121,0,.014,.013,.009),(.174,0,.016,.011,.014),
                  (.198,0,.028,.018,.015)]
        edge=[(.7,.44),(1,.69),(.78,1),(-.78,1),(-1,.69),(-.7,.44)]
    profile=[(u,-v) for u,v in edge]+edge[::-1]
    def section(station,shape):
        r,x,w,d,z=station
        return [(x+u*w,r,z+v*d) for u,v in shape]
    for i in range(5):
        with group(None,tilt=i*tau/5+(.02 if ktm else -.352)):
            rows=[section(p,profile+[profile[0]]) for p in (stations[:-2] if ktm else stations)]
            strip(rows,paint,PAINT,True)
            if ktm:
                k=len(edge)
                mesh([rows[-1][j] for j in (0,k-1,k,2*k-1)],[(0,1,2,3)],paint,PAINT)
                for side in (-1,1):
                    rail=[(u,side*v) for u,v in edge+[edge[0]]][::-side]
                    strip([section(p,rail) for p in stations[-3:]],paint,PAINT,True)


def brake_track(x,inner,outer,count):
    """Two staggered rows of holes drilled right through a 5 mm rotor."""
    pitch=tau/count
    # Two angular steps per pitch. Each six-sided cell shares its
    # perimeter with its neighbours, including across the middle track.
    points=[]
    faces=[]
    edges=[]
    for j in range(3):
        r=inner+(outer-inner)*j/2
        for i in range(2*count):
            a=pitch*(i/2+.34*j)
            points.append((r*cos(a),r*sin(a)))
    for i in range(2*count):
        k=(i+1)%(2*count)
        edges.extend([(k,i),(i+4*count,k+4*count)])
    for j in range(2):
        r=inner+(outer-inner)*(j+.5)/2
        for i in range(count):
            a=pitch*(i+.5+.34*(j+.5))
            lo=[2*j*count+(i*2+k)%(2*count) for k in range(3)]
            cell=[k+2*count for k in lo]+lo[::-1]
            base=len(points)
            for k in range(6):
                b=a+(k-1)*tau/6
                points.append((r*cos(a)+.0033*cos(b),r*sin(a)+.0033*sin(b)))
                h=(k+1)%6
                faces.append((cell[k],cell[h],base+h,base+k))
                edges.append((base+h,base+k))
    n=len(points)
    plates=[face[::-1] for face in faces]+[tuple(k+n for k in face) for face in faces]
    walls=[(i,j,j+n,i+n) for i,j in edges]
    mesh([(x+dx,y,z) for dx in (-.0025,.0025) for y,z in points],plates+walls,
         [alloy]*len(plates)+[steel]*len(walls),STEEL,[False]*len(plates)+[True]*len(walls))


def tone_ring(x,s,r):
    # Stamped steel ABS encoder with open slots, facing the pickup.
    points=[]
    faces=[]
    steps=72
    for i in range(steps):
        a=tau*i/steps
        points.extend((x,q*cos(a),q*sin(a)) for q in (r-.016,r-.013,r-.003,r))
        for j in ((0,1,2) if i%2 else (0,2)):
            k=i*4+j
            m=(k+4)%(4*steps)
            faces.append((k,k+1,m+1,m)[::s])
    mesh(points,faces,graphite,STEEL)
    # Tabs pressed into the mounting flange.
    for i in range(5):
        with group(None,(x,0,0),tilt=i*tau/5):
            beam((-s*.003,.034,0),(0,r-.015,0),.0025,.012,graphite,STEEL)


def rotor(x,s,front,*,rear_radius=.11,abs_ring=True):
    if front:
        brake_track(x,.121,.16,28)
        a,b,count=.105,.122,8
        finish=0x252629
    else:
        brake_track(x,.084,rear_radius,20)
        a,b,count=.076,.085,6
        finish=steel
    lathe((x,0,0),X,[(-.002,a),(-.002,b),(.002,b),(.002,a),(-.002,a)],finish,STEEL,4*count,False,False)
    for i in range(count):
        with group(None,(x,0,0),tilt=(i+.28)*tau/count):
            path=[(.029,.016,0),(.057,.013,0),(a-.016,.008,-.009),(a+.004,.014,-.013)]
            strip([[(dx,r,z+t*w) for dx,t in ((.0016,-1),(-.0016,-1),(-.0016,1),(.0016,1),(.0016,-1))]
                   for r,w,z in path],finish,STEEL)
            if front:
                # Recessed floating buttons.
                lathe((0,.115,-.013),s*X,[(.001,.0105),(.005,.0105),(.005,.005),(.001,.005)],
                      alloy,STEEL,8,False,False)
    if abs_ring and (not front or s>0):
        tone_ring(x+s*.006,s,.063 if front else .076)


def caliper(s,ktm):
    # Mounts on the lower fork leg, with the two bolts aligned radially
    # behind the axle. Only the KTM has the silver Brembo monobloc.
    body=0xc8c6bc if ktm else 0x28282d
    with group(None,(s*.075,.021,-.141),tilt=.148):
        box(0,0,0,.065,.105,.044,body,STEEL,.01)
        for t in (-1,1):
            p=V((s*.005,t*.053,.024))
            tube(p-Z*.046,p+Z*.018,.013,body,STEEL,9)
            tube(p-Z*.05,p-Z*.046,.009,steel,STEEL,6)
            tube(p+Z*.018,V((s*.024,t*.03,.131)),.012,ink,STEEL,8,.017)
            q=V((s*.025,t*.022,-.005))
            tube(q,q+X*s*.012,.019,body,STEEL,12)
            if not ktm:
                tube(q+X*s*.012,q+X*s*.014,.015,alloy,STEEL,10)
                tube(q+X*s*.014,q+X*s*.015,.009,graphite,STEEL,6)
                tube(q+X*s*.015,q+X*s*.016,.005,steel,STEEL,6)
        if ktm:
            box(s*.037,0,.003,.009,.085,.028,body,STEEL,.004)
            placard((s*.042,0,.003),.066,.016,(208,1245,301,72),s*pi/2,
                    roll=-s*pi/2,color=0xe23234,kind=DETAIL)
        tube((s*.029,.042,-.011),(s*.029,.069,0),.007,steel,STEEL,8)


def wheel(front, ktm):
    r,w=(.303,.061) if front else (.318,.098 if ktm else .095)
    paint=0xff6107 if ktm else 0x1944c9
    with group(None,(0,r,.735 if front else -.726)):
        # Mould the bead ridge into the sidewall.
        side=[(.77,0),(.92,.17),(.944,.188),(.934,.208),(1,.45),(.956,.65),(.81,.788),(.54,.919)]
        wall=[(w*x,.216+(r-.216)*v) for x,v in side]
        lathe(origin,X,[(-x,y) for x,y in wall]+[(0,r)]+wall[::-1],0x222227,RUBBER,56,False)
        # Directional grooves alternate a long cut and a short one.
        for i in range(24):
            for s in (-1,1):
                groove=[]
                for x,loss,t,b in ((.119,.018,0,.001),(.34,.051,.056,.006),(.54,.081,.131,.009),
                                   (.7,.159,.178,.009),(.81,.212,.193,.002)):
                    rad=r-(r-.216)*loss+.00053
                    angle=(i+s*.18)*tau/24+t
                    groove.append([(s*w*x,rad*cos(a),rad*sin(a)) for a in (angle-s*b,angle+s*b)])
                strip(groove[i%2:],0x09090b,RUBBER)
        # Run the profile back along the inside of the barrel so the
        # bead seats and drop centre face out during the occlusion bake.
        lip=[(.75,.225),(.84,.226),(.85,.221),(.801,.213),(.65,.211),(.59,.203),(.35,.196)]
        lathe(origin,X,[(w*x,a) for x,a in lip]+[(-w*x,a) for x,a in lip[::-1]],paint,PAINT,48,False)
        valve=2.25 if front else -.31
        with group(None,tilt=valve if ktm else valve-.3):
            tube((0,.199,0),(0,.184,0),.0057,tyre,RUBBER,7)
            tube((0,.185,0),(-.017,.182,0),.004,steel,STEEL,7)
            tube((-.017,.182,0),(-.024,.182,0),.005,ink,RUBBER,7)
        spokes(front,ktm,paint)
        if ktm and not front:
            # Exposed hollow spindle on the single-sided arm. Both the
            # rotor and encoder sit behind the spokes, facing the wheel.
            lathe(origin,X,[(-.058,.036),(-.049,.042),(-.033,.046),(.025,.039),(.057,.042)],paint,PAINT,24)
            tube((.046,0,0),(.106,0,0),.037,iron,STEEL,16)
            tube((-.057,0,0),(-.061,0,0),.035,steel,STEEL,24)
            tube((-.061,0,0),(-.071,0,0),.034,alloy,STEEL,6)
            lathe(origin,-X,[(.071,.029),(.075,.029),(.076,.026),(.08,.026),(.08,.023),(.071,.023)],
                  steel,STEEL,24,False,False)
            tube((-.071,0,0),(-.073,0,0),.0235,ink,RUBBER,18)
            for t in (-1,1):
                ring((-.0736,.0178*t,-.004*t),X,.0047,.00085,alloy,STEEL,10,4)
            rotor(.055,-1,False,rear_radius=.12)
            box(.067,.098,.035,.045,.054,.074,graphite,STEEL,.013)
            tube((.058,.098,.035),(.04,.098,.035),.019,iron,STEEL,10)
            beam((.084,.093,.041),(.099,.032,.011),.024,.027,graphite,STEEL)
            return
        d=.054 if front else .078
        lathe(origin,X,[(-d,.046),(-.032,.048),(0,.041),(.032,.048),(d,.046)],paint,PAINT,20)
        for s in (-1,1):
            if front or s<0:
                rotor(s*d,s,front)
                tube((s*d,0,0),(s*(d+.004),0,0),.043,iron,STEEL,18)
                for i in range(5):
                    with group(None,tilt=i*tau/5):
                        tube((s*(d+.004),.036,0),(s*(d+.009),.036,0),.0067,alloy,STEEL,6)
            tube((s*d,0,0),(s*.134,0,0),.018,steel,STEEL,12,caps=False)
            if front:
                caliper(s,ktm)
                with group(None,(s*.104,0,0),tilt=-.415):
                    lathe(origin,Y,[(-.038,.038),(-.029,.039),(.034,.037),(.052,.036)],ink,STEEL,12)
                    tube((s*.039,.035,0),(s*.041,.035,0),.008,steel,STEEL,6)
                    tube((s*.041,.035,0),(s*.042,.035,0),.004,ink,STEEL,6)
                    tube((s*.025,0,0),(s*.04,0,0),.024,iron,STEEL,16)
                    tube((s*.04,0,0),(s*.042,0,0),.018,alloy,STEEL,16)
                    tube((s*.042,0,0),(s*.043,0,0),.013,ink,STEEL,12)
            elif s<0:
                box(-.088,.057,-.083,.058,.068,.071,ink,STEEL,.015)
                tube((-.11,.058,-.085),(-.122,.058,-.085),.02,iron,STEEL,12)
                beam((-.108,.043,-.082),(-.113,.016,-.016),.021,.025,iron,STEEL)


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
    # Sprocket, exposed chain and guard. On the Duke the drive sits
    # outside the arm. The Yamaha's sprocket is inside the left spar.
    with group(None,(.169 if ktm else .106,.318,-.726)):
        lathe(origin,X,[(-.005,.071),(-.005,.101),(.005,.101),(.005,.071),(-.005,.071)],
              iron,STEEL,42,False,False)
        # Model only the exposed half of the 42-tooth sprocket.
        pitch=tau/42
        for i in range(21):
            with group(None,tilt=.019+i*pitch):
                box(0,.101,0,.008,.011,.007,iron,STEEL)
        if ktm:
            lathe(origin,X,[(-.004,.076),(.007,.076),(.007,.065),(.011,.059),(.011,.032),(.016,.029)],
                  graphite,STEEL,24,True,False)
            tube((.016,0,0),(.022,0,0),.025,alloy,STEEL,6)
            tube((.022,0,0),(.023,0,0),.016,ink,RUBBER,16)
            ring((.022,0,0),X,.017,.0018,steel,STEEL,16,4)
        else:
            tube((-.024,0,0),(.006,0,0),.047,iron,STEEL,18)
        studs((.005,0,0),X,.08,6,.0076)
        for i in range(6):
            with group(None,tilt=pi/12+i*tau/6):
                if ktm:
                    tube((.008,.052,0),(.017,.052,0),.014,steel,STEEL,9)
                    tube((.017,.052,0),(.022,.052,0),.01,alloy,STEEL,6)
                    tube((.022,.052,0),(.023,.052,0),.005,graphite,STEEL,6)
                else:
                    beam((0,.042,.005),(0,.078,-.01),.012,.022,iron,STEEL)
        # One continuous chain. Sweep the side plates past each pin,
        # around the sprocket, then forward along the lower run.
        turn=[V((0,.106*cos(a),.106*sin(a))) for a in (-.056-i*pitch for i in range(22))]
        run=[V((0,.142,.64)).lerp(turn[0],i/41) for i in range(41)]+turn
        # The return run hangs below the rider's footrest.
        for i in range(1,42):
            t=i/41
            run.append(turn[-1].lerp(V((0,.034,.64)),t)-Y*(.104*t*(1-t)))
        links=[]
        colors=[]
        for i,p in enumerate(run):
            direction=run[min(i+1,len(run)-1)]-run[max(i-1,0)]
            normal=X.cross(direction).normalized()
            sections=[(p,.0065)]
            if i+1<len(run):
                sections.append((p.lerp(run[i+1],.5),.0046))
                plate=0x9a9892 if i%2 else 0xbebcb7
                colors.extend((iron,plate,iron,plate)*2)
            for q,w in sections:
                links.append([q+X*dx+normal*(t*w) for dx,t in
                              ((.008,-1),(-.008,-1),(-.008,1),(.008,1),(.008,-1))])
            mesh([p+X*.0086+Y*(.0028*cos(a))+Z*(.0028*sin(a)) for a in (j*tau/5 for j in range(5))],
                 [(0,1,2,3,4)],iron,STEEL)
        strip(links,colors,STEEL)
        beam((0,.134,-.066),(0,.172,.51),.038,.014,ink,PLASTIC)
        beam((0,.166,.414),(-.033,.132,.434),.018,.032,iron,STEEL)
    # Offset adjustable rear shock.
    with group(None,(.035 if ktm else -.018,.565,-.353),tilt=.526):
        tube((0,-.153,0),(0,.157,0),.019,steel,CHROME,12)
        tube((-.021 if ktm else -.103,-.147,0),(.086,-.147,0),.018,graphite,STEEL,10)
        tube((0,-.032,0),(0,.116,0),.026,graphite,STEEL,12)
        coil=[(.039*cos(tau*i/12),-.088+i*.0018,.039*sin(tau*i/12)) for i in range(97)]
        curve(coil,.0065,0xe4e1d9 if ktm else 0xffc131,PAINT,5)
        for y in (-.108,.085):
            lathe((0,y,0),Y,[(0,.043),(.003,.047),(.014,.047),(.018,.04)],iron,STEEL,14)
            ring((0,y+.008,0),Y,.047,.0018,steel,STEEL,14,4)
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
    # The Duke's stand pivots outside the chain and shift lever.
    hinge=V((.207 if ktm else .142,.372,-.161))
    tube((.127,.372,-.161),hinge+X*.012,.016,iron,STEEL,10)
    tube(hinge+X*.012,hinge+X*.016,.008,steel,STEEL,6)
    tube(hinge,(.305,.024,-.244),.012,steel,STEEL,8)
    with group(None,(.305,.0225,-.244),roll=.067):
        box(0,0,0,.066,.01,.067,ink,STEEL,.004)
        tube((-.008,.005,0),(.029,.032,0),.005,steel,STEEL,7)
        tube((.029,.032,0),(.049,.032,0),.005,steel,STEEL,7)


def engine_cover(s,y,z,r,ktm,large):
    # Die-cast side covers with a stepped seal flange, raised bosses and
    # recessed fasteners. The right-hand clutch is wider than the pump.
    base = V((s*.143,y,z))
    axis = s*X
    finish = 0x38393a if ktm else 0x292a30
    lathe(base,axis,[(0,r),(.027,r),(.029,r*1.03),(.033,r*1.03),(.035,r*.97),
                    (.044,r*.932),(.052,r*.831),(.058,r*.79),(.062,r*.714),(.063,r*.536)],
          finish,PLASTIC,26)
    ring(base+axis*.035,axis,r*.985,.0022,0x15161a,RUBBER,28,5)
    lathe(base,axis,[(.061,r*.591),(.065,r*.573),(.069,r*.53),(.071,r*.438)],
          0x414044 if ktm else 0x282931,PAINT if ktm else PLASTIC,24)
    if large:
        ring(base+axis*.067,axis,r*.558,.0017,graphite,STEEL,28,4)
        width = .076 if ktm else .067
        region = (812,534,287,100) if ktm else (898,672,289,63)
        placard(base+axis*.0719,width,.023 if ktm else .014,region,s*pi/2,
                color=0xff9944 if ktm else 0x919195)
    else:
        tube(base+axis*.07,base+axis*.073,r*.226,graphite,STEEL,12)
        tube(base+axis*.073,base+axis*.074,r*.119,ink,RUBBER,6)
    count=9 if large else 6
    for i in range(count):
        a=(i+.28)*tau/count
        d=Y*cos(a)+Z*sin(a)
        p=base+r*.955*d
        tube(p+axis*.029,p+axis*.049,.011,finish,PLASTIC,9)
        tube(p+axis*.049,p+axis*.053,.0067,alloy,STEEL,6)
        tube(p+axis*.053,p+axis*.0539,.0038,ink,RUBBER,6)
        beam(p+axis*.038,p-d*r*.216+axis*.054,.008,.006,finish,PLASTIC)
    if large and s<0:
        if ktm:
            placard(base+axis*.0719-Y*.023,.031,.011,(739,1458,117,47),-pi/2,kind=DETAIL)
        else:
            with group(None,base+axis*.063+Y*.077-Z*.02,-pi/2,tilt=-.485):
                box(0,0,-.006,.054,.021,.013,ink,STEEL,.002)
                placard((0,0,.0012),.042,.011,(548,1461,171,47),kind=DETAIL)
        q=base+Y*.078+Z*.047
        tube(q+axis*.032,q+axis*.064,.019,ink,STEEL,14)
        beam(q+axis*.065-Y*.011-Z*.006,q+axis*.065+Y*.011+Z*.006,.006,.008,graphite,STEEL)


def header(points,r):
    # Sweep through the weld stations, with a continuous tangent at
    # each elbow. Short sleeves show a band of heat tint either side.
    path=[]
    p=list(map(V,points))
    for j,(a,b) in enumerate(zip(p,p[1:])):
        c,d=p[max(0,j-1)],p[min(j+2,len(p)-1)]
        for t in (0,1/3,2/3):
            path.append(a+.5*t*(b-c+t*(2*c-5*a+4*b-d+t*(3*(a-b)+d-c))))
    path.append(p[-1])
    curve(path,r,0x94734e,CHROME,14)
    start=(path[1]-path[0]).normalized()
    tube(p[0]-start*.028,p[0]+start*.018,r*1.32,graphite,STEEL,12)
    for j in (2,4,5):
        a=path[j*3]
        axis=(path[j*3+1]-path[j*3-1]).normalized()
        lathe(a,axis,[(-.013,r*.99),(-.009,r+.0007),(.002,r+.001),(.009,r*.992)],
              0x89756e,STEEL,14,False)
        ring(a,axis,r+.001,.0016,0xbca890,CHROME,14,5)
    tube(path[-4],path[-1],r*1.08,steel,CHROME,12)


def lines(s,ktm):
    # Clamped coolant return, breather and the insulated sensor loom.
    path=[(.172*s,.392,.15),(.206*s,.421,.177),(.212*s,.447,.216),
          (.207*s,.465,.251),(.191*s,.502,.297),(.17*s,.524,.355)]
    curve(path,.016,0x202126,RUBBER,10)
    for j in (1,4):
        axis=(V(path[j+1])-V(path[j-1])).normalized()
        q=V(path[j])
        tube(q-axis*.004,q+axis*.004,.0173,steel,CHROME,12)
        box(q.x+s*.017,q.y,q.z,.006,.014,.008,alloy,STEEL,.001)
    for dr in (.004,.012):
        curve([(.15*s,.338,.202),(.188*s,.276,.149),(.184*s,.239+dr,.057),
               (.17*s,.231+dr,-.046),(.151*s,.279+dr,-.137),(.162*s,.402,-.17)],
              .005,0x17181c,RUBBER,6)
    if ktm:
        # Filler neck tucked behind the trellis and its hydraulic line.
        curve([(.132*s,.552,-.148),(.146*s,.497,-.168),(.161*s,.46,-.142),
               (.192*s,.41,-.119)],.009,ink,RUBBER,8)
    else:
        # Alloy webbing forward of the CP4 cover.
        for j in range(3):
            beam((.18*s,.392+j*.018,.14),(.184*s,.45+j*.018,.211),.009,.008,0x393a41)
        tube((.181*s,.437,.193),(.192*s,.437,.193),.008,alloy,CHROME,6)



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
        engine_cover(s,.37,-.057,.122 if s<0 else .109,ktm,True)
        engine_cover(s,.403 if ktm else .343,.11,.071 if ktm else .054,ktm,False)
        lines(s,ktm)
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
                tube(p,q,.017,color,PAINT,13)
                axis=(V(q)-V(p)).normalized()
                ring(V(p)+axis*.016,axis,.0168,.002,0xec4904,PAINT,10,4)
            for p in (a,c,e):
                tube(V(p)-s*X*.026,V(p)+s*X*.018,.021,orange,PAINT,14)
                tube(V(p)+s*X*.018,V(p)+s*X*.02,.014,graphite,STEEL,14)
                tube(V(p)+s*X*.02,V(p)+s*X*.023,.009,steel,CHROME,6)
            tube((s*.179,.707,.065),(s*.12,.762,-.226),.021,orange,PAINT)
        else:
            for a,b,w in (((.152*s,.419,-.194),(.171*s,.652,-.104),.075),
                          ((.171*s,.649,-.104),(.152*s,.794,.274),.114)):
                beam(a,b,.055,w,graphite,STEEL)
            curve([(.175*s,.428,-.193),(.198*s,.609,-.102),(.179*s,.731,.188)],.016,steel,STEEL)
    # The LC8 runs both primaries around the front of the sump.
    if ktm:
        evolution()
    else:
        for i in range(4):
            x=(i-1.5)*.069
            header([(x,.561,.244),(x,.547,.322),(x,.455,.355),(x,.358,.35),
                    (x*.99,.28,.326),(x*.88,.226,.277),(x*.75,.195,.214),(x*.69,.186,.079)],.022)
        box(0,.204,-.026,.251,.123,.331,titanium,STEEL,.03)
        gp2()
        cowl([(-.208,.103,.155,.205),(.117,.165,.143,.254),(.238,.166,.158,.246),(.298,.146,.197,.235)],0x111830)
    # Side cover hardware, coolant returns, upper frame junctions.
    for s in (-1,1):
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
        for i in range(33):
            box(0,(i-16)*.0076,.043,.358,.002,.004,graphite,STEEL)
        for i in range(12):
            box((i-5.5)*.029,0,.043,.002,.244,.004,iron,STEEL)
        for h in (-.134,.134):
            box(0,h,.04,.388,.013,.019,0x151720,STEEL,.003)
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
    # The sharper LC8 tank has a ridge running back from the cap. The SP
    # rolls gently into a pair of scoops either side of the steering head.
    if ktm:
        shoulder=[(.89,.043),(.982,.28),(1,.58),(.96,.716),(.837,.86),
                  (.807,.881),(.46,.977),(.246,.995)]
        stations=[(-.18,.076,.719,.834),(-.138,.108,.693,.862),(-.095,.141,.69,.898),
                  (-.015,.169,.694,.96),(.084,.195,.716,.991),(.145,.195,.739,.993),
                  (.207,.179,.754,.974),(.284,.123,.793,.931),(.325,.087,.815,.9)]
    else:
        shoulder=[(.89,.043),(.982,.28),(1,.57),(.991,.733),(.921,.818),
                  (.724,.913),(.49,.976),(.207,.995)]
        stations=[(-.18,.076,.719,.834),(-.138,.108,.693,.862),(-.095,.148,.69,.906),
                  (-.015,.183,.694,.96),(.084,.209,.716,.991),(.145,.213,.739,.993),
                  (.207,.201,.754,.978),(.284,.146,.793,.94),(.325,.085,.815,.9)]
    profile=[(-.67,0),(.67,0),*shoulder,(0,1),*[(-x,y) for x,y in reversed(shoulder)],(-.67,0)]
    rows=bolster(stations,profile,0xbfbebc if ktm else 0xe2e5e9,PAINT)

    def skin(i,k,s,height):
        # Trace rubber grips, transfers and intake mouldings on the curved
        # tank. The co-ordinates i and k run along and up its cross sections.
        r,c=min(int(i),len(rows)-2),min(int(k),9)
        a,b=[V(rows[r][j]).lerp(V(rows[r+1][j]),i-r) for j in (c,c+1)]
        p=a.lerp(b,k-c)
        n=(b-a).cross(V(rows[r+1][c])-V(rows[r][c])).normalized()
        p+=n*height
        return V((s*p.x,p.y,p.z))
    for s in (-1,1):
        def patch(rails,shade,finish,lift):
            # Each section is (longitudinal station, lower and upper edge).
            path=[[skin(i,a+(b-a)*t/10,s,lift) for t in range(11)] for i,a,b in rails]
            points=[p for row in path for p in row]
            mesh(points,side_faces(points,quads(len(rails),11),s),shade,finish,True)
            return path
        if ktm:
            patch([(i,3.8,5.2) for i in range(2,8)],0x262524,RUBBER,.002)
            cells=[(i/8,j/4) for j in range(5) for i in range(9)]
            mark=[skin(13.45+u*3.1,6.6-.61*v-.12*u,s,.003) for u,v in cells]
            mesh(mark,side_faces(mark,quads(5,9),s),0x21232a,PRINT,True,
                 [(821+(1-u if s>0 else u)*266,538+91*v) for u,v in cells])
        else:
            pad=patch([(2.6,4.4,5.36),(3,4,5.97),(4,3.99,6.5),(5,4,6.48),
                       (6,4,6.38),(7,4.04,6.28),(8,4.17,5.69),(8.2,4.26,4.75)],0x16171b,RUBBER,.0028)
            curve([row[-1] for row in pad],.00145,iron,RUBBER,5)
            curve([skin(i,k,s,.0046) for i,k in ((3.4,5.94),(4.1,6.19),(5,6.15),
                   (5.8,6.1),(6.19,5.92),(6.27,5),(6.25,4.65))],.0025,0xbdb9af,PLASTIC,6)
            # The black shoulder rises clear of the tank skin to leave
            # room for the narrow recessed inlet above the side cover.
            trim=[(8.7,6.48,6.54),(9,5.8,6.96),(9.5,4.92,7.23),(10,4.2,7.35),
                  (10.5,3.98,7.43),(11,3.86,7.49),(12,3.7,7.54),(13,3.64,7.59),
                  (14,3.64,7.66),(14.5,3.65,7.71),(15,3.68,7.77),(16,3.69,7.91),
                  (17,3.7,8),(18,3.67,8.09),(19,3.49,8.16),(20,3.15,8.24),
                  (21,2.93,8.3),(22,2.7,8.37),(23,2.63,8.38),(24,2.61,8.4)]
            slot={10:(6.23,6.23),10.5:(5.97,6.43),11:(5.81,6.44),12:(5.69,6.34),
                  13:(5.61,6.21),14:(5.59,6.13),14.5:(5.66,6.03),15:(5.82,5.82)}
            axis=V((s*.79,.61,0))
            def hood(section,k,lift=0):
                i,lo,hi=section
                rise=.014*sin(pi*(k-lo)/(hi-lo))*min(1,(i-8.7)*.81)
                p=skin(i,k-.15,s,0).lerp(skin(i,k+.15,s,0),.5)
                return p+axis*(.004+rise+lift)
            surface=[]
            for section in trim:
                i,lo,hi=section
                a,b=slot.get(i,((lo+hi)*.5,)*2)
                surface.append([hood(section,lo+(a-lo)*j/6) for j in range(7)]+
                               [hood(section,b+(hi-b)*j/6) for j in range(7)])
            # Leave a gap between the two rails for the silver insert.
            faces=[f[::s] for f in quads(len(trim),14) if f[0]%14!=6]
            mesh([p for row in surface for p in row],faces,0x0c1016,PAINT,True,weld=True)
            border=[r[-1] for r in surface]+[r[0] for r in reversed(surface)]
            border.append(border[0])
            strip([[p-axis*.008 for p in border],border][::s],ink,RUBBER)
            stripe=[]
            for j,r in enumerate(trim[1:14]):
                width=.065+.384*(1-j/12)**.82
                stripe.append([hood(r,r[2]-k,.0015) for k in (.055+width,.055)])
            strip(stripe[::s],0x1944e1,PAINT,True)
            opening=[row[6:8] for r,row in zip(trim,surface) if r[0] in slot]
            lip=[r[0] for r in opening]+[r[1] for r in opening[-2:0:-1]]
            mid=sum(lip,origin.copy())/len(lip)
            rims=[[p.lerp(mid,f)-axis*d for p in lip+[lip[0]]]
                  for f,d in ((0,0),(.09,.002),(.21,.004),(.37,.005))]
            strip(rims[:2][::-s],0x10141b,PAINT,True)
            strip(rims[1:3][::-s],0x99999a,STEEL,True)
            strip(rims[2:][::-s],0xd0d0cf,SATIN,True)
            base=rims[-1][:-1]
            n=len(base)
            end=n//2
            faces=[(0,1,n-1),(end-1,end,end+1)]
            faces.extend((i,i+1,n-1-i,n-i) for i in range(1,end-1))
            mesh(base,[f[::-s] for f in faces],0x93989f,SATIN,True)

    def crown(i,x,offset):
        row=rows[i]
        p=next(V(a).lerp(V(b),(abs(x)-a[0])/(b[0]-a[0]))
               for a,b in zip(row[10:5:-1],row[9:4:-1]) if b[0]>=abs(x))
        return V((x,p.y+offset,p.z))
    if ktm:
        strip([[crown(i,j*w/6,.004) for j in range(6,-7,-1)] for i,w in (
              (13,.046),(14,.063),(15,.075),(16,.074),(17,.063),(18,.056),
              (19,.05),(20,.047),(21,.052),(22,.06),(23,.062),(24,.058))],ink,PLASTIC,True)
    else:
        for a,b,w in ((2,4,.042),(4,6,.035),(6,8,.029),(8,10,.041)):
            rails=[]
            for i,width in ((a,w*.69),(a+1,w),(b,w*.91)):
                rails.append([crown(i,j*width/4,.0026) for j in range(4,-5,-1)])
            strip(rails,0x19191b,CARBON,True)
            for s in (-1,1):
                curve([rail[4+2*s] for rail in rails],.00115,0x3c3a3b,RUBBER,5)
        cells=[(i/8,j/3) for j in range(4) for i in range(9)]
        mesh([crown(10,.091*(.5-u),.0019).lerp(crown(11,.091*(.5-u),.0019),.94-v*.607)
              for u,v in cells],[q[::-1] for q in quads(4,9)],0xffffff,DETAIL,True,
              [(1037+330*u,1671+66*v) for u,v in cells])
        mesh([crown(8,.051*(.5-u),.0042).lerp(crown(9,.051*(.5-u),.0042),.9-v*.45)
              for u,v in cells],[q[::-1] for q in quads(4,9)],0xffffff,DETAIL,True,
              [(1436+580*u,1542+105*v) for u,v in cells])

    # Black keyless cap on the KTM, polished retaining ring on the SP.
    with group(None,(0,.996,.126)):
        lathe(origin,Y,[(-.021,.078),(-.009,.078),(.001,.071),(.004,.064)],ink,RUBBER,32)
        lathe(origin,Y,[(.003,.064),(.005,.061),(.005,.043),(.003,.042)],0x252629 if ktm else alloy,STEEL,32)
        tube((0,.002,0),(0,.006,0),.041,iron if ktm else graphite,STEEL,28)
        box(0,.009,-.005,.034,.007,.033,alloy if not ktm else ink,STEEL,.003)
        box(0,.013,-.009,.021,.002,.003,graphite)
        for i in range(6):
            p=.052*(sin(i*tau/6)*X+cos(i*tau/6)*Z)
            tube(p+.004*Y,p+.006*Y,.0048,steel,STEEL,10)
            tube(p+.006*Y,p+.0066*Y,.0024,ink,MATTE,6)


def duke_shrouds():
    # The silver saddle of the tank shows through above the orange knee
    # panels. A sharply folded second blade clears the hot radiator face.
    cheek([(.123,.801,-.188),(.19,.896,.019),(.209,.849,.245),
           (.194,.569,.348),(.185,.683,-.023),(.117,.749,-.162)],0x151619,CARBON)
    fairing([(.101,.794,-.207),(.22,.92,.031),(.224,.787,.085),(.149,.736,-.147)],
            orange,0x972309,bulge=.014,depth=.009,rivets=[(.828,.45,.006)],
            inlays=[([[(.062,.479),(.064,.493)],[(.516,.629),(.55,.769)],
                       [(.937,.825),(.94,.864)]],0xc63008)])
    # Lower spear. The two ink lines and the aluminium lightning bolt
    # bend around the same fold rather than ending on the flat of the tank.
    fairing([(.194,.872,-.018),(.25,.865,.264),(.238,.532,.449),(.234,.666,.203)],
            0xff5803,0x831808,bulge=.016,depth=.008, inlays=[
                ([[(.011,.089),(.029,.074)],[(.182,.457),(.356,.451)],
                  [(.247,.854),(.372,.706)],[(.88,.914),(.878,.858)],
                  [(.996,.994),(.993,.978)]],0x12161a),
                ([[(.007,.137),(.016,.143)],[(.045,.526),(.192,.5)],
                  [(.03,.885),(.227,.792)],[(.695,.94),(.726,.902)],
                  [(.982,.985),(.987,.976)]],0xd4d8d6),
                ([[(.934,.085),(.977,.061)],[(.582,.554),(.77,.506)],
                  [(.634,.765),(.771,.723)],[(.985,.968),(.995,.981)]],0x181a1d),
                ([[(.831,.339),(.935,.238)],[(.841,.543),(.966,.523)],
                  [(.974,.831),(.977,.868)]],0xbf2402)])
    # A thin, dark intake is visible in the gap between the two blades.
    fairing([(.244,.841,.167),(.267,.828,.249),(.258,.647,.407),(.25,.739,.224)],
            0x141619,ink,finish=RUBBER,depth=.008)
    fairing([(.207,.937,.021),(.274,.857,.245),(.28,.679,.401),(.233,.812,.142)],
            orange,0xb02a00,bulge=.017,depth=.011,rivets=[(.26,.26,.0065),(.845,.347,.006)],
            inlays=[
                ([[(.034,.515),(.044,.478)],[(.284,.689),(.366,.455)],
                  [(.595,.496),(.699,.282)],[(.919,.773),(.929,.766)]],0x352e30),
                ([[(.125,.605),(.122,.583)],[(.347,.73),(.393,.613)],
                  [(.576,.584),(.572,.45)],[(.831,.458),(.861,.407)]],0xb3ada2)])
    for s in (-1,1):
        outer=[(.151,.852,-.083),(.214,.918,.03),(.245,.879,.172),(.273,.856,.246)]
        inner=[(.105,.848,-.083),(.143,.929,.03),(.158,.912,.172),(.113,.854,.246)]
        strip([[(s*x,y,z) for x,y,z in edge] for edge in (outer,inner)][::-s],0xe74304,PAINT,True)
        strip([[(s*x,y,z) for x,y,z in edge] for edge in
              [inner,[(.077,.808,z) for _,_,z in inner]]][::-s],ink,RUBBER)
        # Exposed, folded-over lip on the scoop and the two hidden braces.
        curve([(s*.264,.848,.242),(s*.261,.771,.332),(s*.258,.661,.414),
               (s*.236,.532,.467)],.006,ink,RUBBER)
        for z,y in ((.312,.71),(.344,.605)):
            tube((s*.178,y,z),(s*.243,y,z),.009,iron,STEEL,8)


def carbon_guard():
    """MT-10 SP cooler shroud. The trim follows the convex carbon shell."""
    # A rolled edge, clipped top corner and a lip over the main spar.
    contour=[(-.092,.651),(-.067,.686),(.086,.744),(.151,.79),(.207,.796),
             (.255,.776),(.3,.745),(.314,.706),(.316,.657),(.281,.568),
             (.234,.532),(.178,.525),(.066,.57),(-.067,.627)]
    for s in (-1,1):
        def point(z,y,depth=0):
            x=.234+.038*(z-.09)-.61*(z-.124)**2-.48*(y-.66)**2
            return V((s*(x+depth),y,z))
        def loop(r,depth):
            return [point(.138+(z-.138)*r,.663+(y-.663)*r,depth)
                    for z,y in contour+[contour[0]]]
        rings=[loop(r,h) for r,h in ((1,-.027),(1,-.006),(.976,-.0017),(.927,0))]
        strip([row[::s] for row in rings],0x15191e,PLASTIC,True)
        rows=[loop(r,0) for r in (.93,.75,.56,.37,.18,.016)]
        faces=quads(len(rows),len(rows[0]))
        pts=[p for row in rows for p in row]
        mesh(pts,side_faces(pts,faces,s),0x454954,CARBON,True)
        mesh(rows[-1][:-1],[tuple(range(len(contour)))[::s]],0x454954,CARBON)
        mesh(rings[0][:-1],[tuple(range(len(contour)))[::-s]],0x141519,PLASTIC)
        def band(z0,z1,top,bottom,hue):
            vertices=[]
            for i in range(13):
                t=i/12
                z=z0+t*(z1-z0)
                for y in (top,bottom):
                    vertices.append(point(z,y(t),.0023))
            mesh(vertices,side_faces(vertices,quads(13,2),s),hue,PAINT,True)
        # Cobalt wrap with the little white bar and point below the nose.
        band(.066,.292,lambda t:.649+.014*t-.016*max(0,1-t*6),
             lambda t:.622+.01*t+.012*max(0,1-t*6)-.05*max(0,t*8-7),0x1354bb)
        band(.105,.261,lambda t:.621+.007*t,lambda t:.611+.007*t,0xe9ebea)
        cells=[(i/8,j) for j in (0,1) for i in range(9)]
        pts=[point(.132+.129*u,.629+.007*u+.017*v,.0032) for u,v in cells]
        mesh(pts,side_faces(pts,quads(2,9),s),0xffffff,DETAIL,True,
             [(1436+580*(1-u if s>0 else u),1542+105*(1-v)) for u,v in cells])
        for z,y in ((-.02,.667),(.195,.753),(.192,.558)):
            p=point(z,y)
            for depth,r,col in ((.002,.013,ink),(.004,.0084,steel),(.005,.004,tyre)):
                tube(p-X*s*.004,p+X*s*depth,r,col,STEEL,6 if r<.005 else 12)


def mt_intake(s):
    """The upper side cover is the outer wall of the flared air duct."""
    # Lower and upper edges (z,y) part over the two mounting screws,
    # then sweep down to the sloping mouth above the radiator.
    rails=[(.003,.873,.003,.878),(.021,.863,.021,.897),
           (.048,.845,.047,.916),(.071,.825,.072,.925),
           (.108,.803,.106,.928),(.15,.788,.147,.925),
           (.192,.78,.186,.919),(.239,.775,.225,.913),
           (.289,.773,.266,.907),(.335,.773,.303,.9),
           (.374,.773,.332,.894),(.402,.773,.346,.889),
           (.423,.774,.356,.879)]
    def point(z,y):
        w=.263-.925*(z-.244)**2-2.65*(y-.854+.118*(z-.194))**2
        return V((s*w,y,z))
    def section(rail,v,inset):
        a,b,c,d=rail
        y=b+(d-b)*v
        z=a+(c-a)*v
        p=point(z,y)
        return p.lerp(V((.148*s,y,z-.016)),inset)
    # Round off both shoulders and roll the underside into the tank.
    profile=[(.084,1),(.025,.926),(.003,.82),(0,.49),(.003,.16),
             (.012,.079),(.034,.029),(.07,.006),(.125,0),(.23,0),
             (.36,0),(.51,0),(.66,0),(.78,0),(.86,0),(.919,.008),
             (.961,.027),(.989,.068),(1,.142),(.989,.306),(.948,.564),
             (.887,.824),(.815,.958),(.719,1),(.084,1)]
    stations=list(map(V,rails))
    rows=[]
    for i,a in enumerate(stations):
        rows.append([section(a,v,r) for v,r in profile])
        if i+1<len(stations):
            b=stations[i+1]
            mid=(a+b)*.5625-(stations[max(0,i-1)]+stations[min(len(stations)-1,i+2)])*.0625
            rows.append([section(mid,v,r) for v,r in profile])
    strip(rows[::s],0x0d1117,PAINT,True)
    mesh(rows[0][:-1],[tuple(range(len(profile)-1))[::-s]],ink,PLASTIC)

    # Roll the lip back inside the opening. The grille sits in the
    # shadow of this return and follows the same rake as the leading edge.
    mouth=rows[-1]
    centre=section(rails[-1],.5,.51)
    def inset(p,r,depth):
        return p.lerp(centre,r)-Z*depth
    rim=[[inset(p,r,d) for p in mouth] for r,d in
         ((0,0),(.038,-.002),(.083,-.003),(.14,-.003),(.19,.001),(.24,.02),(.25,.035))]
    for i,(color,finish) in enumerate([(0x252731,PAINT),(graphite,STEEL),(0x191d22,GLAZE),
                                       (0x0b0d13,PAINT),(ink,PLASTIC),(0x101217,RUBBER)]):
        strip(rim[i:i+2][::s],color,finish,True)
    mesh(rim[-1][:-1],[tuple(range(len(profile)-1))[::s]],0x090a0d,RUBBER)
    for i in range(7):
        v=.131+.098*i
        a,b=[inset(section(rails[-1],v,r),.237,.023) for r in (.005,.989)]
        beam(a,b,.002,.013,0x35373f,PLASTIC)

    # The transfer and its white lettering follow the curved outer face.
    transfer=[]
    for j in range(4):
        v=j/3
        row=[]
        for i in range(13):
            u=i/12
            z=.186+.192*u+(.05-.034*u)*v
            y=.838-.019*u-(.025-.001*u)*v
            row.append(point(z,y)+s*X*.0009)
        transfer.append(row)
    strip(transfer[::s],0x1848ea,PAINT,True)
    cells=[(i/12,j/2) for j in range(3) for i in range(13)]
    label=[point(.235+.138*u,.815-.015*u+.015*v)+X*s*.002 for u,v in cells]
    mesh(label,side_faces(label,quads(3,13),s),0xffffff,DETAIL,True,
         [(1436+580*(1-u if s>0 else u),1542+105*(1-v)) for u,v in cells])

    # The medallion and the countersunk screws sit on the same curved
    # skin. Build each bezel in its own tangent plane and tuck its foot in.
    for z,y,badge in ((.196,.87,True),(.039,.876,False),(.118,.82,False)):
        p=point(z,y)
        n=s*(point(z,y+.0001)-p).cross(point(z+.0001,y)-p).normalized()
        across=Y.cross(n).normalized()
        up=n.cross(across)
        if badge:
            lathe(p,n,[(-.006,.03),(-.0001,.03),(.001,.028),(.001,.025)],
                  0x141619,STEEL,28,False)
            ring(p+n*.0012,n,.027,.0015,alloy,CHROME,28,5)
            mesh([p+.0017*n+.029*(x*across+v*up) for x,v in ((-1,-1),(1,-1),(1,1),(-1,1))],
                 [(0,1,2,3)],0xffffff,PRINT,uv=[(1500,675),(1652,675),(1652,523),(1500,523)])
        else:
            lathe(p,n,[(-.004,.012),(.0002,.012),(.0016,.01),(.0016,.008),(.0006,.007)],
                  0x16181d,PLASTIC,14,False)
            tube(p,p+.0007*n,.007,ink,RUBBER,12)
            tube(p+.0007*n,p+.0012*n,.0053,steel,STEEL,12)
            tube(p+.0012*n,p+.0017*n,.003,ink,STEEL,6)


def mt_shrouds():
    # The black collar encloses the end of the aluminium tank. Wrap the
    # knee pads down into the spar between the duct and the carbon guard.
    cowl([(.249,.149,.795,.905),(.284,.154,.786,.919),(.306,.128,.795,.927),
          (.332,.102,.801,.911),(.349,.077,.816,.889)],0x15181e,PLASTIC)
    cheek([(.113,.794,-.169),(.191,.843,.014),(.197,.898,.214),
           (.203,.868,.313),(.209,.705,.233),(.135,.688,-.165)],0x111318)
    cheek([(.193,.855,-.011),(.213,.875,.026),(.212,.807,.168),
           (.211,.719,.177),(.191,.709,.052)],0x23252b,PLASTIC)
    fairing([(.116,.801,-.169),(.21,.871,.021),(.218,.742,.088),(.155,.697,-.121)],
            0x1e2025,ink,(1436,1542,580,105),(.736,.132,.804,.79),finish=CARBON,bulge=.011,vertical=True,
            inlays=[
                ([[(.648,.066),(.903,.066)],[(.65,.855),(.911,.855)]],0x143274),
                ([[(.568,.066),(.617,.066)],[(.576,.855),(.619,.855)]],0x122873),
                ([[(.105,.438),(.471,.578)],[(.09,.499),(.456,.676)]],0x101113)])
    for s in (-1,1):
        mt_intake(s)
        # Recessed rubber support between the duct and the radiator cheek.
        strip([[(.201*s,.786,.265),(.218*s,.784,.318),(.219*s,.781,.371),(.21*s,.77,.397)],
               [(.194*s,.741,.269),(.205*s,.741,.32),(.205*s,.728,.364),(.196*s,.72,.387)]][::s],
              ink,RUBBER,True)
    # Main beam from the pivot to the steering head. Side covers sit
    # against a continuous dark spar behind the carbon.
    fairing([(.146,.621,-.218),(.183,.794,.151),(.211,.685,.242),(.179,.515,-.127)],
            0x353942,ink,finish=PLASTIC,rivets=[(.234,.385,.011),(.321,.123,.006)])
    fairing([(.157,.617,-.201),(.182,.579,-.126),(.182,.255,-.148),(.146,.29,-.238)],
            0x34363e,graphite,finish=STEEL,bulge=.013,rivets=[(.64,.352,.018),(.44,.872,.013)])
    carbon_guard()
    fairing([(.211,.792,.244),(.254,.74,.397),(.221,.426,.448),(.189,.484,.315)],
            0x1b2029,ink,rivets=[(.78,.363,.014),(.69,.807,.012)],bulge=.021,finish=PLASTIC)
    for s in (-1,1):
        for i in (0,1):
            with group(None,(.247*s,.577-.041*i,.372),s*1.482,roll=.06*s):
                box(0,0,.001,.039,.008,.003,ink,RUBBER,.002)
        # Smoky, recessed indicators tucked into the upper deflectors.
        with group(None,(.247*s,.695,.37),s*.59,tilt=-.192):
            tube((0,0,-.023),(0,0,.005),.015,ink,RUBBER,10)
            ball((0,0,.01),(.031,.014,.017),0x171c22,LENS)
            for j in range(-2,3):
                box(j*.009,0,.025-.002*abs(j),.005,.004,.002,0xb8a789,STEEL)
    # Belly pan returns around both sides of the collector.
    fairing([(.161,.239,-.201),(.184,.265,.192),(.186,.168,.251),(.172,.151,-.061)],
            0x12151c,ink,(1440,1676,500,70),(.498,.411,.863,.673),bulge=.012)
    cheek([(.183,.264,.181),(.18,.276,.316),(.168,.229,.278),
           (.181,.161,.32),(.187,.157,.21)],0x1d212a,PLASTIC)



def chassis(ktm):
    saddle(ktm)
    tank(ktm)
    if ktm: duke_shrouds()
    else: mt_shrouds()
    # Rear lens sections run out from the centre to the flush indicators.
    # The Duke has split horizontal windows. The MT sweeps up at both ends.
    sections=([(0,-.013,.018,.02),(.0045,-.013,.018,.02),(.037,-.012,.021,.018),
               (.053,-.01,.017,.012),(.064,-.006,.015,.006),(.071,.003,.012,-.003)]
              if ktm else
              [(0,-.025,.016,.026),(.008,-.024,.016,.026),(.035,-.017,.018,.021),
               (.054,-.008,.021,.015),(.064,.002,.023,.009),(.072,.012,.024,-.002)])
    with group(None,(0,.904,-.901),pi):
        for s in (-1,1):
            def row(t,d=0):
                result=[]
                for x,low,high,z in sections:
                    y=low+t*(high-low)
                    result.append((s*x,y,z+d+(.14 if ktm else .51)*y-.003*(2*t-1)**2))
                return result
            # Wrap the dark moulding under the trailing edge of the seat.
            front=[row(-.12,-.004),row(0),row(1),row(1.12,-.004)]
            back=[[(x,y,-.061) for x,y,z in r] for r in front]
            strip([back[0],front[0]][::s],0x14141b,PLASTIC)
            strip([front[-1],back[-1]][::s],0x202129,PAINT)
            strip([[r[-1] for r in side] for side in [back,front][::s]],ink,PLASTIC)
            strip(front[::s],0x16161b,PAINT)
            # Ruby reflector, diffusers and the narrow parting line in the mould.
            strip([row(t,.001) for t in (0,.25,.5,.75,1)][::s],0x72131a,GLAZE,True)
            bands=[(.09,.17,0xc01a13),(.17,.34,0xec3b1a),(.34,.41,0xff6030),
                   (.47,.52,0xb21112),(.59,.68,0xff6532),(.68,.85,0xf6451b),(.85,.91,0xad1112)
                   ] if ktm else [(.1,.23,0xad101a),(.23,.31,0xe82c21),(.72,.86,0xd0181b)]
            for a,b,color in bands:
                strip([row(t,.0018)[int(ktm):5] for t in (a,b)][::s],color,LAMP)
            if not ktm:
                # Seat the diodes on the same slant as the curved red lens.
                leds=list(map(V,row(.5,.002)))
                for a,b,n in zip(leds[1:],leds[2:],(3,2,1)):
                    u,v=(b-a).normalized(),V((0,1,.51))
                    for i in range(n):
                        p=a.lerp(b,(i+.5)/n)
                        disk=[p+.0026*(u*cos(j*tau/8)+v*sin(j*tau/8)) for j in range(8)]
                        mesh(disk,[tuple(range(8))[::s]],0xe74a2e,LAMP)
            strip([row(t,.002)[4:] for t in (.15,.84)][::s],0xad4f20,LENS)
            strip([row(t,.0032) for t in (0,.25,.5,.75,1)][::s],0x861622,GLASS,True)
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
        strip(half[::s],tint,finish,True)
        strip(inner[::-s],0x0b0c13,PAINT,True)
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
    # The MT's pair of compact pods sit under the pointed nose, each
    # with a round optic inside an angular, rubber-edged aperture.
    cowl([(.442,.096,.748,.964),(.537,.114,.727,.971),(.63,.096,.748,.907),
          (.689,.023,.752,.863)],0x0d111b,PAINT,False)
    for s in (-1,1):
        with group(None,(s*.094,.787,.677)):
            outline=[(-.038,.002),(-.029,-.014),(-.011,-.028),(.011,-.03),
                     (.024,-.025),(.034,-.006),(.034,.006),(.025,.018),
                     (.009,.024),(-.023,.02),(-.034,.014)]
            def edge(r,d):
                return [(s*x*r,y*r,d+r*(.126*y-.13*x)) for x,y in outline+[outline[0]]]
            rings=[edge(r,d) for r,d in [(1.34,-.131),(1.24,-.042),(1.21,.009),
                                          (1.11,.018),(1,.018),(.92,.012),(.85,-.007)]]
            for i,(color,kind) in enumerate([(ink,PLASTIC),(ink,PAINT),(0x161b23,PAINT),
                                              (ink,RUBBER),(0x686b70,STEEL),(0x454954,GLAZE)]):
                strip(rings[i:i+2][::s],color,kind,True)
            n=len(outline)
            faces=[(i,(i+1)%n,n)[::s] for i in range(n)]
            mesh(rings[-1][:-1]+[(0,0,-.011)],faces,0x353942,GLAZE)
            mesh(rings[4][:-1]+[(0,0,.022)],faces,0x293d54,GLASS,True)
            # Polished facets behind the aspheric glass. Keep all the
            # reflections on the same side of both projector lenses.
            lathe(origin,Z,[(-.009,.025),(-.002,.022),(.002,.021),(.003,.019)],
                  0x7f8792,CHROME,20,False,False)
            ring((0,0,.002),Z,.0195,.0012,iron,GLAZE,20,5)
            def optic(t,r,lift=0):
                return (.019*r*cos(t),.019*r*sin(t),.015-.012*r*r+lift)
            rows=[[optic(i*tau/24,r) for i in range(25)] for r in (1,.94,.82,.62,.41,.19)]
            shades=[0x697b87,0x263346,0x152033,0x233145,0x101625]
            strip(rows,[c for c in shades for i in range(24)],GLAZE,True)
            mesh(rows[-1][:-1],[tuple(range(24))],0x101625,GLAZE)
            # The lower rim throws a thin crescent under the focal point.
            for angle,width,r,size,color,kind in [(-.95,1.14,.78,.052,0x96aacc,GLAZE),
                                                   (2.1,1.05,.64,.078,0x92a6bc,LAMP),
                                                   (2.61,.43,.83,.051,0xcccfd3,LAMP)]:
                band=[]
                for j in range(9):
                    t=angle+width*(j/8-.5)
                    w=size*(.1+.9*sin(pi*j/8))
                    band.append([optic(t,r+dr,.00085) for dr in (-w,w)])
                strip(band,color,kind,True)
        # Each blue visor folds down over the outside of its pod. Reverse
        # row order on the left so both sides bake with outward normals.
        top=[(.053,.82,.704),(.084,.836,.706),(.137,.847,.697),
             (.161,.855,.652),(.176,.864,.555)]
        lip=[(.053,.815,.704),(.079,.816,.71),(.135,.818,.696),
             (.148,.812,.654),(.161,.824,.555)]
        lower=[(.136,.764,.667),(.146,.773,.642),(.149,.789,.57)]
        def mirror(rail):
            return [(x*s,y,z) for x,y,z in rail]
        underside=[(x,y-.004,z-.038) for x,y,z in lip]
        ridge=[(x,y+.01,z-.052) for x,y,z in top]
        for a,b,color in [(lip,top,0x112fb6),(underside,lip,0x101833),
                          (lower,lip[2:],0x11288a),(top,ridge,0x1838c8)]:
            strip([mirror(a),mirror(b)][::s],color,PAINT)
        edge_in=[(.127,.765,.666),(.137,.774,.639),(.125,.789,.545)]
        strip([mirror([lower[0],lip[2]]),mirror([edge_in[0],(.126,.814,.695)])][::s],cobalt,PAINT)
        strip([mirror(edge_in),mirror(lower)][::s],cobalt,PAINT)
        strip([mirror([edge_in[-1],underside[-1],ridge[-1]]),
               mirror([lower[-1],lip[-1],top[-1]])][::s],cobalt,PAINT)
        beam((.115*s,.755,.576),(.064*s,.749,.669),.021,.031,ink)
        curve(mirror([(.055,.782,.655),(.064,.749,.681),(.119,.748,.65),(.139,.772,.61)]),
              .007,0x161b29,PAINT,7)
        # Taper the unlit running light into the moulded black brow.
        brow=[(.017,.801,.711,.006),(.029,.818,.712,.011),(.047,.836,.707,.015),
              (.079,.847,.692,.017),(.118,.859,.664,.016),(.151,.875,.614,.012),
              (.164,.889,.563,.005)]
        rails=[[(s*x,y+h*t,z+d) for x,y,z,h in brow] for t,d in
               ((-1,-.027),(-1,0),(-.58,.005),(-.38,.006),(.39,.006),
                (.59,.005),(1,0),(1,-.027))]
        for i,(color,kind) in enumerate([(ink,PLASTIC),(0x141825,PAINT),(graphite,GLAZE),
                                          (0x4b596a,GLAZE),(steel,GLAZE),(ink,PAINT),(ink,PLASTIC)]):
            strip(rails[i:i+2][::s],color,kind,True)
        strip([rails[-1],[(x,y+.038,z-.028) for x,y,z in rails[-1]]][::s],ink,PLASTIC)
        for k,winding in ((0,s),(-1,-s)):
            mesh([r[k] for r in rails],[tuple(range(len(rails)))[::winding]],ink,PLASTIC)


def split_headlight():
    # The Duke's lamp projects forward at the chin. Both clear covers
    # then sweep back around the forks, leaving a slot for the heat sink.
    cowl([(.473,.097,.724,.945),(.531,.117,.69,.937),(.568,.101,.702,.896)],
         0x171820,PLASTIC,False)
    guide=[(.028,.933,.028,.906),(.068,.92,.065,.895),(.113,.901,.099,.881),
           (.135,.89,.108,.875),(.142,.882,.111,.87),(.144,.872,.112,.863),
           (.142,.861,.111,.855),(.123,.811,.098,.809),(.1,.764,.083,.767),
           (.075,.73,.072,.737)]
    spine=[(.015,.673),(.017,.719),(.021,.791),(.024,.863),(.028,.933)]
    rim=spine[:1]+[(.056,.706)]+[(x,y) for x,y,_,_ in reversed(guide)]+spine[-2:0:-1]
    for s in (-1,1):
        def lens(x,y,d=0):
            t=(y-.673)/.26
            return (s*x,y,.774-.113*t+.095*t*(1-t)-3.64*x*x+d)
        def contour(d):
            return [lens(x,y,d) for x,y in rim+[rim[0]]]
        front=contour(0)
        back=[(x,y,.54+.15*(.932-y)) for x,y,z in front]
        strip([back,contour(-.032)][::s],ink,PLASTIC)
        # Only the return behind the light pipe carries the orange paint.
        colors=[ink]*2+[orange]*(len(guide)-1)+[ink]*(len(spine)-1)
        strip([contour(-.032),front][::s],colors,PAINT,True)
        curve(front,.0032,0x15141a,RUBBER,6)
        beam((.094*s,.928,.593),(.06*s,1.014,.499),.036,.046,graphite)
        # A continuous transparent cover over the two separate bowls.
        for depth,color,finish in [(-.041,0x171d24,GLAZE),(0,0x3e4956,GLASS)]:
            rings=[[lens(.062+(x-.062)*u,.812+(y-.812)*u,depth) for x,y in rim]
                   for u in (1,.67,.34)]
            n=len(rim)
            points=sum(rings,[])+[lens(.062,.812,depth)]
            faces=[(k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i) for k in (0,n) for i in range(n)]
            faces.extend((2*n+i,2*n+(i+1)%n,3*n) for i in range(n))
            mesh(points,[f[::s] for f in faces],color,finish,True)
        # The amber return and softly diffused light pipe follow the
        # same shoulder. Taper both into a point beside the low beam.
        rail=[]
        for x,y,u,v in guide:
            rail.append([lens(x+(u-x)*t,y+(v-y)*t,d) for t,d in
                         ((0,-.002),(.09,.0005),(.2,.001),(.77,.001),(.92,.0005),(1,-.002))])
        for i,(color,finish) in enumerate([(0xcf522d,LENS),(0xda8b76,LAMP),(0xdbcac2,LAMP),
                                          (0xf4e1da,LAMP),(0xce633d,LENS)]):
            strip([row[i:i+2] for row in rail[::s]],color,finish,True)
        # Shallow vertical flutes break the reflected window into slivers.
        # Each row gives the two shoulders and the setback of the bowl.
        upper=[(.027,.806,.1,.821,.01),(.027,.813,.103,.828,.012),
               (.029,.844,.104,.849,.023),(.03,.885,.096,.871,.013),
               (.03,.895,.092,.879,.009)]
        lower=[(.022,.7,.057,.724,.011),(.023,.725,.066,.746,.019),
               (.025,.78,.086,.78,.024),(.026,.795,.096,.806,.013),
               (.027,.801,.099,.814,.01)]
        for bowl in (upper,lower):
            rows=[]
            for x,y,u,v,d in bowl:
                row=[]
                for j in range(17):
                    t=j/16
                    h=sin(t*pi)
                    row.append(lens(x+(u-x)*t,y+(v-y)*t+.007*h,-d-.009*h+.0025*(j%2)))
                rows.append(row)
            for i,color in enumerate((0x87919b,0x343e4c,0x626e7b,0x252930)):
                strip(rows[i:i+2][::s],color,GLAZE)
            curve(rows[0][::2],.0016,steel,CHROME,5)
            curve(rows[-1][::2],.0014,0x737781,STEEL,5)
        for x,y in ((.04,.854),(.034,.764)):
            p=V(lens(x,y,-.022))
            n=V((s*.3,.43,1)).normalized()
            tube(p-.007*n,p,.004,ink,PLASTIC,8)
            tube(p,p+.001*n,.0028,alloy,CHROME,8)
            tube(p+.001*n,p+.0015*n,.0014,iron,STEEL,6)
        # Cast rails either side of the recessed black central duct.
        rows=[[lens(x-dx,y,d) for dx,d in ((0,-.017),(0,.003),(.002,.006),
                                              (.011,.006),(.013,.003),(.013,-.03),(x,-.03))]
              for x,y in spine]
        mesh(rows[0],[tuple(range(len(rows[0])))[::s]],iron,STEEL)
        for i,color in enumerate((iron,steel,0x8c8d8a,steel,iron,ink)):
            strip([row[i:i+2] for row in rows[::-s]],color,STEEL if i<5 else RUBBER,True)
    with group(None,(0,.908,.678),tilt=-.61):
        box(0,0,0,.039,.037,.014,0x757777,STEEL,.006)
        lathe(origin,Z,[(.005,.014),(.009,.013),(.009,.009),(.0075,.008)],steel,STEEL,16,False)
        tube((0,0,.007),(0,0,.008),.009,ink,RUBBER,14)
        tube((0,0,.008),(0,0,.009),.004,iron,STEEL,6)
    beam((-.012,.72,.75),(.012,.72,.75),.006,.012,graphite)


def front_trim(ktm):
    # Short trim between the fork legs. The orange nose, black stripe
    # and sides meet along the same edge to keep the paint smooth in motion.
    def arch(u,t,lift=0):
        a=-.775+t*(1.59-.123*u*u)
        r=.337-.021*u*u+lift
        return (.075*u,.303+r*cos(a),.735+r*sin(a))
    for s in (-1,1):
        times=[j/24 for j in range(25)]
        def colour_split(t):
            if t<.46: return .998
            if t<.62: return 1-.52*(t-.46)/.16
            if t<.77: return .48+.047*(t-.62)/.15
            if t<.867: return .527-.506*(t-.77)/.097
            return .021
        panels=[(0,1,0x10131c)] if not ktm else [(0,.975,0x282834),(.975,1,alloy),(1,2,orange)]
        for lo,hi,c in panels:
            rows=[]
            for t in times:
                split=colour_split(t)
                def coord(u):
                    if not ktm: return u
                    if u<=1: return u*split
                    return split+(1-split)*(u-1)
                row=[arch(s*coord(lo+(hi-lo)*k/5),t) for k in range(6)]
                if s>0: row.reverse()
                rows.append(row)
            strip(rows,c,PAINT,True)
        edge=[arch(s,t) for t in times]
        strip([edge,[(x,y-.025,z-.01) for x,y,z in edge]][::s],0x101318,PAINT,True)
        cheek0=[(s*x,y,z) for x,y,z in ((.075,.615,.69),(.076,.575,.762),(.073,.495,.713),
                                           (.073,.451,.67),(.071,.489,.6),(.073,.586,.565))]
        mesh(cheek0,[tuple(range(6))[::s]],0x11141c,PAINT)
        if ktm:
            strip([[arch(s*u,t,.0019) for u in (.72,.98)][::-s] for t in times[10:17]],alloy,PAINT,True)
        for y,z in ((.572,.713),(.528,.62)):
            tube((s*.071,y,z),(s*.082,y,z),.008,iron,STEEL,10)
            tube((s*.082,y,z),(s*.084,y,z),.004,steel,STEEL,6)
    if not ktm:
        # Project the two marks onto the curve, with the Pirelli strip on top.
        cells=[(i/12,j/6) for j in range(7) for i in range(13)]
        mesh([arch((.5-u)*1.46,.747+.133*v,.0021) for u,v in cells],
             quads(7,13),0xffffff,DETAIL,True,[(5+316*(1-u),1542+161*v) for u,v in cells])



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
            lathe(origin,Y,[(.686,.031),(.701,.031),(.705,.027),(.708,.027)],steel if ktm else brass,STEEL,16)
            tube((0,.707,0),(0,.716,0),.023,0x353639 if ktm else golddust,STEEL,6)
            tube((0,.716,0),(0,.719,0),.017,steel if ktm and s>0 else 0xc12721 if ktm else ink,STEEL,12)
            if ktm:
                beam((.012,.721,.006),(-.012,.721,-.006),.007,.006,alloy,STEEL)
            else:
                tube((0,.718,0),(0,.739,0),.012,ink,PLASTIC,12)
                curve([(0,.735,0),(0,.739,-.014),(-.033*s,.729,-.02),(-.06*s,.711,-.016)],
                      .004,ink,RUBBER)
        curve([(x,.391,.61),(x,.45,.573),(x,.567,.54),(.16*s,.701,.509),(.14*s,.873,.438),
               (.176*s,1.008,.374),(.195*s,1.061,.361)],.005,ink,RUBBER)
        bars(s,ktm)
        if ktm:
            # The MT's indicators are integrated in its radiator shrouds.
            tube((.088*s,.878,.537),(.176*s,.872,.561),.008,ink)
            ball((.191*s,.87,.561),(.039,.015,.022),ink,PAINT)
            ball((.192*s,.872,.572),(.038,.013,.017),0x6a6561,GLAZE)
            for j in range(4):
                box((.174+j*.011)*s,.875,.588,.007,.006,.003,0xa36c2e,LENS)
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
    display(ktm)
    if ktm:
        split_headlight()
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
