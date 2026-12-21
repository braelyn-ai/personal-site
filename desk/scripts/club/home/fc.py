"""Adapt the original, licensed desk FC shell to the owner's car.

The stock source, by Myedsu, is credited in dev/public/credits.txt. Keep
the pressings, sills, seals, bumpers and seat mouldings. Build the wheels,
trim, lights, graphics, LHD cockpit, running gear and lift independently.
"""
from collections import defaultdict
from mathutils.kdtree import KDTree
from mesh import *

centre, angle = (2.26, 0, -5.75), -.96
pearl, dish, dark = 0xe7ccb2, 0xf6f5eb, 0x28272c
lamp_pivot = (0, .701, 1.704)


def bumper(face, points, normals):
    """Split the rear quarter at the unpainted bumper's seam."""
    for axis, value in ((1, .576), (2, -1.742)):
        hi, lo = [], []
        for i,j in zip(face,face[1:]+face[:1]):
            a, b = points[i][axis]-value, points[j][axis]-value
            (hi if a>0 else lo).append(i)
            if (a>0) != (b>0):
                hi.append(len(points))
                lo.append(len(points))
                points.append(points[i].lerp(points[j], a/(a-b)))
                normals.append(normals[i].lerp(normals[j], a/(a-b)).normalized())
        if len(hi)>2: yield hi, pearl
        if len(lo)<3: return
        face = lo
    yield face, 0x36383e


def islands(obj):
    # Recover connected components across the GLB's split normals/UVs
    # without throwing away the original smoothed corner normals.
    transform = Matrix.Rotation(-pi/2,4,'X') @ obj.matrix_world
    geo = obj.data
    coords = [transform @ v.co for v in geo.vertices]
    tree = KDTree(len(coords))
    links = [[] for _ in coords]
    for i, v in enumerate(coords):
        tree.insert(v,i)
    tree.balance()
    for a,b in (e.vertices for e in geo.edges):
        links[a].append(b)
        links[b].append(a)
    label = [-1]*len(coords)
    components = {}
    faces = defaultdict(list)
    for i in range(len(coords)):
        if label[i] >= 0:
            continue
        pending, part = [i], []
        while pending:
            j = pending.pop()
            if label[j]>=0:
                continue
            label[j]=i
            part.append(j)
            pending.extend(links[j])
            pending.extend(k for _,k,_ in tree.find_range(coords[j],.00049) if label[k]<0)
        components[i]=part
    for polygon in geo.polygons:
        faces[label[polygon.vertices[0]]].append(polygon)
    normal_matrix = transform.to_3x3().inverted_safe().transposed()
    for i, ids in components.items():
        pts = [coords[q] for q in ids]
        low, high = (V([fn(p[k] for p in pts) for k in range(3)]) for fn in (min,max))
        c, span = (high+low)*.5, high-low
        name = obj.name
        color, kind = tyre, RUBBER
        if name == 'body_body_0':
            if span.x > 1.48:
                color, kind = pearl, PAINT
            elif span.y > .14 and abs(c.x)>.7 and c.z>0:
                color, kind = ink, GLAZE
            else:
                continue
        elif name == 'body_body glass_0':
            if span.x < 1:
                continue  # Both side windows are rolled down.
            color, kind = 0x28496a, GLASS
        elif name == 'body_body plastic_0':
            if (high.y < .65 or c.z>1.46 or c.z< -1.92 or (c.z< -1.1 and c.x>0 and span.x<.36)):
                continue
            if c.y<.85 and c.z< -1.02: continue
        elif name == 'body_focus_0':
            if span.x>1.32 or (c.z<0 and c.z>-.78 and abs(c.x)>.12):
                color, kind = (0x353439,FABRIC) if span.x < .63 else (ink,RUBBER)
            else: continue
        elif name == 'body_signal light_0':
            color, kind = (0x941912 if c.z<0 else 0xf39523 if abs(c.x)>.74 else 0xffdb9c), GLAZE
        elif name == 'body_bumper light_0':
            color, kind = 0x101215, MATTE
        elif name.startswith('panel back light_back'):
            color, kind = 0x6a1017, GLAZE
        else:
            continue
        index = {v:k for k,v in enumerate(ids)}
        normals = [(0,0,0)]*len(ids)
        triangles, paints = [], []
        for f in faces[i]:
            indices = [index[v] for v in f.vertices]
            for k,j in zip(indices,f.loop_indices):
                normals[k] = (normal_matrix @ geo.corner_normals[j].vector).normalized()
            a,b,d = sum((pts[k] for k in indices),V((0,0,0)))/len(indices)
            tint = color
            if color == pearl and d < -1.45 and b<.675:
                for face, colorway in bumper(indices,pts,normals):
                    triangles.append(face)
                    paints.append(colorway)
                continue
            if color == pearl and abs(a)<.39 and .71<d<1.56 and b>.733 and b<.885:
                # Take the turbo scoop out of the donor's hood.
                for k in indices:
                    pt = pts[k]
                    if abs(pt.x)<.36 and pt.y>.724:
                        pt.y = min(pt.y,hood(pt.x,pt.z)-.002)
                        normals[k] = V((pt.x*.17,1,.158)).normalized()
            if name.startswith('panel back light_back') and abs(a)>.695:
                tint=0xac3a0b
            triangles.append(indices)
            paints.append(tint)
        if triangles: mesh(pts,triangles,paints,kind,True,normals=normals)


def hood(x,z):
    return .856 - .14*(z-.82) - .057*(z-1.11)**2 - .068*x*x


def body(root):
    source = root / "Mazda RX-7 Akagi's White Comet Remake" / 'scene.glb'
    old = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(source))
    added = set(bpy.data.objects)-old
    bpy.context.view_layer.update()
    for obj in sorted(added, key=lambda o:o.name):
        if obj.type=='MESH' and not obj.name.startswith(('number plate','lights_','list_')):
            islands(obj)
    for obj in added:
        bpy.data.objects.remove(obj,do_unlink=True)
    strip([[(x,hood(x,z)+.003,z) for x in (-.37,-.31,-.2,0,.2,.31,.37)]
           for z in [1.525 - i*.048 for i in range(16)]], pearl, PAINT, True)
    # Jamb seams, recessed handles, dark low side extensions.
    for s in (-1,1):
        box(.839*s,.176,-.007,.089,.056,1.739,dark,STEEL,.013)
        box(.837*s,.21,-.022,.067,.028,1.724,pearl,PAINT,.009)
        box(.822*s,.766,-.653,.024,.059,.131,ink,STEEL,.008)
        box(.829*s,.784,-.653,.027,.014,.1,pearl,PAINT,.004)
        with group(None,(s*.765,.862,.307),s*.25):
            curve([(0,-.045,.009),(.043*s,.008,.015),(.109*s,.037,.018)],[.035,.035,.025],ink,RUBBER,10)
            ball((s*.139,.041,.018),(.123,.069,.07),0x212327,PAINT,20,10)
            ball((s*.135,.044,-.029),(.101,.054,.025),0x18202a,STEEL,18,8)
            ball((s*.136,.044,-.038),(.096,.05,.019),0x7d8f97,CHROME,18,8)
        box(.77*s,.85,-.233,.024,.016,.997,tyre,RUBBER)
        curve([(.797*s,.831,-.748),(.836*s,.757,-.778),(.866*s,.698,-.791),(.878*s,.47,-.77),(.855*s,.22,-.733)],.0024,ink)
        curve([(.806*s,.795,.5),(.86*s,.697,.553),(.87*s,.51,.574),(.856*s,.223,.519)],.0024,ink)
    # Lip, lower intake, slatted front vents and smoked rear trim.
    for k in range(5):
        w = k*.021
        box(0,.222+w,2.022,.832,.009,.024,ink,STEEL)
    for s in (-1,1):
        with group(None,(s*.554,.54,2.056),.337*s):
            for i in range(3):
                box(0,.019*(i-1),.006,.215,.004,.012,graphite)
        with group(None,(s*.558,.268,1.996),.37*s):
            box(0,0,0,.223,.074,.033,tyre,MATTE,.012)
            box(0,0,.019,.201,.054,.009,steel,GLAZE,.003)
        with group(None,(s*.572,.168,2.061),.35*s):
            box(0,0,-.029,.214,.054,.072,pearl,PAINT,.009)
            box(0,0,.011,.147,.024,.011,ink,MATTE,.005)
        box(.588*s,.237,-1.873,.164,.158,.36,tyre,RUBBER,.036)
        # Low, four-pedestal spoiler as on the hatch.
        for x in (.295,.658):
            box(x*s,.911,-2.015,.051,.056,.112,tyre,STEEL,.009)
        with group(None,(s*.555,.206,-2.125)):
            lathe((0,0,0),Z,[(-.07,.06),(-.04,.063),(.15,.061),(.19,.084),(.48,.084),(.52,.04)],steel,CHROME,24)
            tube((0,0,-.071),(0,0,-.064),.052,ink,MATTE,24)
            ring((0,0,-.072),Z,.057,.006,bright,CHROME,24,6)
    box(0,.955,-2.052,1.512,.039,.159,0x1e1e21,PAINT,.013)
    box(0,.936,-1.993,1.439,.035,.149,tyre,STEEL,.012)
    box(0,.598,-2.089,1.343,.035,.017,ink)
    # A fictional plate keeps the owner's registration out of the public scene.
    for s,x,h,z in ((-1,0,.694,-2.108),(1,.44,.271,2.139)):
        with group(None,(x,h,z),0 if s==1 else pi):
            box(0,0,0,.327,.164,.027,graphite,STEEL,.008)
            box(0,0,-.061,.274,.127,.123,ink,STEEL,.007)
            placard((0,0,.0145),.31,.153,(0,260,512,252))
    for s in (-1,1):
        with group(None,(.454*s,.686,-2.084),pi-s*.081):
            box(0,0,0,.562,.155,.024,0x531720,GLAZE,.007)
            box(-s*.151,0,.014,.045,.112,.006,0xa29995,GLAZE,.002)
            for x in (-.063,.084):
                for i in (-1,1):
                    box(s*x,i*.022,.014,.117,.038,.004,0x981121,GLAZE)
            box(s*.22,0,.015,.096,.134,.008,0x8e3617,GLAZE,.004)
            for j in range(5):
                box(0,.023*(j-2),.019,.545,.004,.003,0x2d0b14,GLAZE)
            box(s*.072,-.091,.002,.212,.025,.02,0x95222a,GLAZE)
    placard((.629,.826,-2.041),.212,.055,(1260,257,320,84),pi-.154)
    placard((-.48,.832,-2.068),.224,.073,(1024,0,416,128),pi+.086)

def lamps():
    for s, label in ((-1,'LeftEye'),(1,'RightEye')):
        x = .554*s
        # The recess stays fixed. The complete shell pivots about the
        # trailing edge and can wink or fold down level with the hood.
        box(x,.573,1.836,.303,.10,.316,ink,RUBBER,.014)
        with group(label, (x,.701,1.704)):
            with group(None, (0,-.039,.146), tilt=.235):
                box(0,.01,0,.309,.019,.314,pearl,PAINT,.009)
                box(0,-.022,0,.298,.053,.296,ink,STEEL,.013)
                for side in (-1,1):
                    box(.139*side,-.068,.022,.017,.127,.234,dark,STEEL,.008)
            with group(None,(0,-.119,.228),tilt=.691,yaw=.086*s):
                box(0,0,-.037,.283,.18,.071,ink,STEEL,.013)
                box(0,.001,.005,.235,.151,.021,alloy,CHROME,.009)
                box(0,.001,.019,.221,.135,.023,0xffdb94,LAMP,.008)
                for k in range(13):
                    box((k-6)*.016,.002,.032,.002,.119,.003,0xe9ddb7,GLAZE)
                for k in (-1,1):
                    box(0,k*.041,.032,.206,.003,.003,0xddb06a,GLAZE)
                    tube((k*.119,.074,.012),(k*.119,.074,.022),.008,steel,CHROME,6)
                ball((0,.002,.035),(.028,.022,.006),0xffedb5,BULB)


def wheels():
    for side in (-1, 1):
        for z in (-1.243,1.212):
            # Axial profile from inboard shoulder to polished lip.
            with group(None,(side*.767,.317,z),0 if side>0 else pi):
                lathe(origin,X,[(-.119,.209),(-.116,.27),(-.102,.298),(-.089,.31),(-.065,.317),
                      (.061,.317),(.086,.311),(.103,.298),(.114,.27),(.115,.218),(.102,.211)],
                      0x232327,RUBBER,44,False)
                for x in (-.053,-.017,.017,.053):
                    ring((x,0,0),X,.316,.0031,0x15161a,RUBBER,40,4)
                for r in (.287,.249,.23):
                    ring((.114,0,0),X,r,.002,dark,RUBBER,36,4)
                lathe(origin,X,[(-.11,.22),(.109,.22),(.119,.218),(.12,.211),(.11,.208),
                       (.08,.206),(.053,.202),(-.09,.202)],alloy,CHROME,40,False)
                lathe(origin,X,[(-.009,.152),(.011,.152),(.012,.067),(.038,.063)],steel,STEEL,30)
                for r in (.09,.122,.139):
                    ring((.012,0,0),X,r,.002,alloy,STEEL,24,4)
                box(-.006,0,.129,.072,.134,.067,0x564f49,STEEL,.013)
                tube((.02,0,0),(.059,0,0),.071,dish,PAINT,24)
                for i in range(6):
                    # Six curved spokes with a flared outer end.
                    with group(None,roll=0,tilt=i*tau/6+.19):
                        strip([[(a,b,c) for a,c in ((x-.019,-w),(x-.004,-w),(x,-w*.76),
                                   (x,w*.76),(x-.004,w),(x-.019,w),(x-.019,-w))]
                               for x,b,w in ((.058,.046,.039),(.074,.079,.026),
                                             (.088,.131,.021),(.086,.18,.023),(.078,.209,.029))],
                              dish,PAINT,True)
                for i in range(5):
                    a=i*tau/5
                    y,t=.041*cos(a),.041*sin(a)
                    tube((.057,y,t),(.066,y,t),.013,ink,STEEL,10)
                    tube((.067,y,t),(.082,y,t),.0095,0x39383a,STEEL,6)
                tube((.059,0,0),(.065,0,0),.022,ink,STEEL,16)
                ring((.066,0,0),X,.021,.003,steel,CHROME,14,4)
                tube((-.13,.0,0),(-.063,.0,0),.054,iron,STEEL)
                # Pocket under the arch. The inner suspension is visible
                # under the car when raised.
                tube((-.174,.012,0),(-.123,.012,0),.335,0x101112, RUBBER,26)
                tube((-.354,.038,0),(-.118,.014,0),.048,steel,STEEL)


def cabin():
    # Shadowed left-hand-drive instrument cluster and console.
    for s in (-1,1):
        box(.758*s,.611,-.081,.059,.43,1.104,tyre,RUBBER,.021)
        box(.708*s,.59,-.14,.085,.057,.363,0x434047,FABRIC,.021)
        tube((.668*s,.734,-.051),(.668*s,.734,.079),.016,steel,STEEL)
    box(0,.655,.453,1.45,.292,.373,tyre,RUBBER,.051)
    box(0,.797,.52,1.465,.074,.38,dark,FABRIC,.024)
    box(.361,.775,.318,.506,.19,.228,ink,RUBBER,.043)
    box(.365,.801,.305,.532,.161,.219,0x2d2b2e,RUBBER,.049)
    with group(None,(.37,.757,.192),pi,tilt=-.184):
        for x,r in ((-.17,.04),(-.073,.067),(.067,.067),(.166,.04)):
            tube((x,0,0),(x,0,.01),r,ink,RUBBER,20)
            ring((x,0,.011),Z,r*.952,.003,steel,CHROME,21,4)
            for i in range(15):
                a=tau*(.61-i*.049)
                box(x+r*.806*cos(a),r*.806*sin(a),.012,.0036,.0036,.001,0xe19155)
            curve([(x,0,.013),(x-r*.66,-r*.23,.013)],.0025,red)
        box(.0,-.051,.015,.045,.009,.006,0xff9934)
    for s in (-1,1):
        box(.57*s,.746,.26,.12,.075,.059,ink,STEEL,.009)
        for k in range(5): box(.57*s,.72+k*.011,.228,.106,.002,.003,graphite)
    with group(None,(.005,.617,.232),pi):
        box(0,0,0,.243,.279,.137,dark,RUBBER,.021)
        for i in range(3):
            box(0,-.002+i*.048,.072,.221,.039,.014,ink,MATTE,.003)
            box(0,-.007+i*.048,.081,.099,.009,.006,0x913928)
            tube((-.083,i*.048,.072),(-.083,i*.048,.091),.012,alloy,CHROME)
        box(0,-.062,.081,.206,.077,.022,0x121419)
        tube((-.073,-.064,.088),(-.073,-.064,.109),.022,graphite,CHROME)
        box(.031,-.052,.096,.109,.013,.003,0x487882,GLAZE)
    box(0,.373,-.102,.266,.185,.664,dark,RUBBER,.045)
    lathe((-.046,.447,.008),Y,[(0,.077),(.031,.067),(.041,.061),(.07,.028),(.083,.022)],ink,RUBBER,12)
    tube((-.046,.482,.008),(-.046,.642,.008),.013,steel,CHROME)
    lathe((-.046,.566,.008),Y,[(0,.022),(.01,.033),(.077,.035),(.085,.028)],ink,GLAZE,14)
    tube((-.046,.651,.008),(-.046,.655,.008),.019,brass,CHROME)
    tube((.066,.438,-.227),(.066,.581,-.043),.027,tyre,RUBBER)
    tube((.066,.58,-.043),(.066,.603,-.016),.013,0xca1738,PAINT)
    # MOMO wheel with drilled spokes.
    tube((.37,.656,.283),(.37,.757,-.083),.058,ink,RUBBER)
    with group(None,(.369,.759,-.077),pi,tilt=-.348):
        ring(origin,Z,.164,.017,ink,RUBBER,38,10)
        for a in (0,-1.571,1.571):
            with group(None,roll=a):
                strip([[(x,y,z) for x,z in ((-w,0),(w,0),(w,-.007),(-w,-.007),(-w,0))]
                       for w,y in ((.041,-.028),(.022,-.096),(.034,-.157))],alloy,CHROME)
                for i in range(3):
                    tube((0,-.071-i*.023,.001),(0,-.071-i*.023,.003),.0055,ink,MATTE,8)
        tube((0,0,-.027),(0,0,.014),.049,steel,CHROME,18)
        tube((0,0,.014),(0,0,.03),.033,ink)
        placard((0,0,.031),.046,.016,(1024,176,178,61))
        for i in range(6):
            tube((.04*cos(i*pi/3),.04*sin(i*pi/3),.014),(.04*cos(i*pi/3),.04*sin(i*pi/3),.017),.004,ink,STEEL,6)
    # Mirror and the no-pistons air freshener.
    box(0,1.145,-.057,.211,.065,.044,ink,RUBBER,.012)
    box(0,1.145,-.081,.19,.047,.005,0x778588,CHROME)
    curve([(-.031,1.127,-.048),(.006,1.009,-.071),(.024,1.127,-.058)],.002,ink)
    tube((.006,.962,-.072),(.006,.962,-.076),.049,milk,MATTE,28)
    for s in (-1,1):
        placard((.006,.962,-.074+s*.003),.098,.098,(1438,0,224,224),pi if s<0 else 0,roll=.1)


def graphics():
    def badge(start, span, region, point, nx=10, ny=4, color=0xffffff):
        vertices, uv = [], []
        a,b,w,h = region
        for j in range(ny+1):
            for i in range(nx+1):
                u, v = i/nx, j/ny
                vertices.append(point(start[0]+span[0]*(u-.5), start[1]+span[1]*(v-.5)))
                uv.append((a+w*u,b+h*(1-v)))
        mesh(vertices,quads(ny+1,nx+1),color,PRINT,True,uv)
    # The body lines wrap both shoulders. Follow the steel so the graphics
    # read at grazing angles too.
    def side_z(y):
        heights=[(.19,.85),(.28,.834),(.34,.847),(.405,.859),(.53,.867),(.604,.866),
                 (.68,.86),(.701,.857),(.77,.817),(.81,.797),(.84,.78),(.88,.76)]
        for (a,x),(b,t) in zip(heights,heights[1:]):
            if y <= b: return x+(t-x)*(y-a)/(b-a)
        return .76

    def decal(u,v):
        return u, .669+v*.268-.058*u*u, 1.888-v
    badge((0,0),(.734,.154),(0,0,992,196),decal)
    for s in (-1,1):
        def door(z,y): return (s*(side_z(y)+.007),y,-s*z)
        def quarter(z,y):
            return (s*(side_z(y)+.043-.081*(z-s*1.277)**2),y,-s*z)
        badge((.24*s,.318),(.903,.154),(553,268,617,119),door,20,7)
        badge((-s*.692,.584),(.237,.241),(1664,0,360,360),door,8,14)
        badge((-s*.395,.46),(.224,.073),(1600,393,367,110),door)
        badge((s*1.277,.779),(.418,.103),(1024,0,416,128),quarter,11,7)
    badge((-.591,.292),(.044,.52),(1684,530,61,804),
          lambda x,z:(x+.18*(.298-z),1.148-.483*z+.31*(x+.591),z),2,7)


def underbody():
    box(0,.222,0,1.458,.12,3.722,tyre,RUBBER,.048)
    for s in (-1,1):
        box(.55*s,.171,-.173,.114,.071,3.141,iron,STEEL,.013)
        tube((s*.735,.32,-1.25),(s*.356,.177,-.78),.029,iron,STEEL)
        tube((s*.735,.32,1.21),(s*.307,.177,.71),.029,iron,STEEL)
        curve([(.596*s,.147,-1.721),(.596*s,.125,-1.351),(.296*s,.123,-1.116),
               (.127*s,.121,-.48),(.137*s,.129,.15),(.232*s,.16,.567)],.032,steel,CHROME,10)
        box(s*.629,.355,1.858,.281,.161,.193,tyre,RUBBER,.026)
        for k in range(7):
            box(s*.299,.151,-.76+k*.26,.291,.034,.054,graphite,STEEL,.011)
    lathe((0,.241,.91),Z,[(-1.152,.073),(-.604,.099),(-.456,.121),(-.183,.154),(.277,.154)],steel,STEEL,14)
    lathe((0,.223,-1.182),Z,[(-.16,.101),(-.14,.136),(.126,.106),(.2,.061),(.999,.053)],iron,STEEL,12)
    box(0,.329,1.916,.886,.314,.125,ink,RUBBER)
    box(0,.51,1.858,1.386,.157,.12,ink,RUBBER)
    # Dark inner wheel wells close the openings behind the front bumper.
    for s in (-1,1):
        box(s*.569,.401,1.798,.326,.299,.212,tyre,RUBBER,.057)


def lift():
    enamel, deep, warning = 0x13406a, 0x09223b, 0xec9717
    with group('Posts'):
        box(0,3.807,-.12,3.24,.237,.189,enamel,PAINT,.009)
        box(0,3.878,-.116,3.22,.093,.233,deep,STEEL,.006)
        tube((-1.4,3.554,-.12),(1.4,3.554,-.12),.026,tyre,RUBBER)
        for x in (-1.295,1.295):
            box(x,3.638,-.12,.036,.145,.05,steel,STEEL)
            box(x,3.544,-.12,.231,.06,.061,red,PAINT,.016)
        for s in (-1,1):
            with group(None,(1.55*s,0,-.12),0 if s==1 else pi):
                box(0,.025,0,.433,.05,.488,deep,STEEL,.01)
                box(0,.066,0,.348,.044,.414,enamel,PAINT,.012)
                box(.041,1.981,0,.156,3.82,.315,enamel,PAINT,.009)
                box(-.033,1.912,0,.026,3.65,.242,deep,STEEL)
                for k in range(18):
                    box(-.058,.28+.171*k,-.05,.033,.066,.048,steel,STEEL)
                for j in (-1,1):
                    box(-.086,1.981,j*.133,.124,3.81,.049,enamel,PAINT,.008)
                    box(-.149,1.981,j*.098,.029,3.79,.042,enamel,PAINT,.008)
                    tube((-.076,.06,.061*j),(-.076,3.734,.061*j),.018,alloy,CHROME)
                    for i in (-1,1):
                        tube((i*.159,.043,j*.193),(i*.159,.096,j*.193),.026,steel,CHROME,6)
                    box(0,.346,.156*j,.125,.451,.013,warning,PAINT)
                    for k in range(6):
                        with group(None,(0,.184+k*.066,.164*j),roll=-.28):
                            box(0,0,0,.131,.036,.007,tyre)
                    box(.001,2.733,.164*j,.192,.935,.011,deep,STEEL)
                    placard((0,2.732,.172*j),.818,.146,(16,527,744,131),yaw=0 if j>0 else pi,roll=pi/2)
                box(.129,1.661,0,.015,2.89,.142,deep,STEEL)
                placard((.139,2.751,0),.818,.127,(16,527,744,131),yaw=pi/2,roll=pi/2)
        with group('LiftPanel',(1.714,1.367,-.12),pi/2):
            box(0,0,0,.246,.451,.122,0xc0beba,STEEL,.018)
            box(0,.096,.065,.187,.18,.012,ink)
            for x in (-.049,.049):
                tube((x,.098,.067),(x,.098,.092),.038,steel,CHROME,16)
                tube((x,.098,.091),(x,.098,.109),.031,0x217451 if x<0 else ink,GLAZE,16)
                i = 1 if x<0 else -1
                mesh([(x-.014,.096-.006*i,.11),(x+.014,.096-.006*i,.11),(x,.098+.014*i,.11)],[(0,1,2)],milk,BULB)
            tube((0,-.094,.069),(0,-.094,.096),.062,warning,PAINT,24)
            tube((0,-.094,.095),(0,-.094,.142),.041,red,PAINT,20)
            curve([(0,-.222,0),(.014,-.34,.011),(.02,-.64,.015),(.064,-.777,-.044),
                   (.184,-.731,-.052),(.213,-.646,-.041),(.163,-.459,-.041)],.014,ink)
            tube((0,.228,0),(0,1.935,0),.025,ink,STEEL)
        lathe((-1.783,.723,-.12),Y,[(0,.106),(.031,.125),(.661,.125),(.7,.117),(.923,.107)],tyre,STEEL,14)
        box(-1.732,1.42,-.124,.131,.13,.224,iron,STEEL,.018)
        curve([(-1.8,1.669,-.12),(-1.791,1.91,-.153),(-1.708,2.009,-.15),(-1.635,2.093,-.15)],.019,ink)
    with group('LiftArms'):
        for s in (-1,1):
            x = s*1.312
            box(x,.418,-.12,.203,.724,.357,deep,STEEL,.016)
            box(x,.146,-.12,.273,.127,.663,enamel,PAINT,.024)
            for i in (-1,1):
                z, reach = -.12+i*.251, -.025+i*.74
                tube((x,.041,z),(x,.247,z),.082,warning,PAINT,16)
                tube((x,.239,z),(x,.27,z),.047,alloy,CHROME,12)
                a, b = V((x,.084,z)),V((s*.631,.084,reach))
                beam(a, a.lerp(b,.688), .139,.139,warning,PAINT)
                beam(a.lerp(b,.591), b, .081,.081,brass,STEEL)
                lathe(b,Y,[(-.044,.037),(.008,.04),(.037,.037),(.048,.082),(.062,.082)],steel,STEEL,14)
                tube(b+Y*.06,b+Y*.092,.079,tyre,RUBBER,16)


def build_fc(root):
    with group('FC',centre,angle):
        body(root)
        lamps()
        cabin()
        wheels()
        graphics()
        underbody()
        lift()
