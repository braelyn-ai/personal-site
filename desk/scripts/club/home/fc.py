"""Adapt the original, licensed desk FC shell to the owner's car.

The stock source, by Myedsu, is credited in dev/public/credits.txt. Keep
the pressings, sills, seals, bumpers and seat mouldings. Build the wheels,
trim, lights, graphics, LHD cockpit, running gear and lift independently.
"""
from collections import defaultdict
from mathutils.kdtree import KDTree
from mesh import *

centre, angle = (2.26, 0, -5.75), -.96
pearl, dish, dark = 0xe9ceb0, 0xf6f5eb, 0x28272c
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
                color, kind = pearl, PEARL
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
            if .26<span.x<.61 and c.x>0 and -.78<c.z<0:
                # The driver sits lower and farther aft on the runners.
                # Sink the middle of the pad into the bolsters.
                for p in pts:
                    p.z -= .172+.048*max(0.,p.y-.483)
                    p.x -= .031
                    p.y -= .025+.04*max(0.,1-((p.z+.356)/.213)**2)*max(0.,1-((p.y-.391)/.132)**2)
            if span.x>1.32 or (c.z<0 and c.z>-.78 and abs(c.x)>.12):
                color, kind = (0x353439,FABRIC) if span.x < .63 else (ink,RUBBER)
            else: continue
        elif name == 'body_signal light_0':
            color, kind = (0x701720 if c.z<0 else 0xc36a29 if abs(c.x)>.74 else 0x7d695b), LENS
        elif name == 'body_bumper light_0':
            color, kind = 0x101215, MATTE
        elif name.startswith('panel back light_back'):
            color, kind = 0x4a0f1b, LENS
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
                tint=0x8e310d
            triangles.append(indices)
            paints.append(tint)
        if triangles:
            if color == pearl and 0x36383e in paints:
                # The split-off rear bumper has an unpainted satin finish.
                for shade, finish in ((pearl,PEARL),(0x36383e,RUBBER)):
                    selected = [f for f,c in zip(triangles,paints) if c == shade]
                    if selected:
                        mesh(pts,selected,shade,finish,True,normals=normals)
            else:
                mesh(pts,triangles,paints,kind,True,normals=normals)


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
           for z in [1.525 - i*.048 for i in range(16)]], pearl, PEARL, True)
    # Jamb seams, recessed handles, dark low side extensions.
    for s in (-1,1):
        box(.839*s,.176,-.007,.089,.056,1.739,dark,STEEL,.013)
        box(.837*s,.21,-.022,.067,.028,1.724,pearl,PEARL,.009)
        box(.822*s,.766,-.653,.024,.059,.131,ink,STEEL,.008)
        box(.829*s,.784,-.653,.027,.014,.1,pearl,PEARL,.004)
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
        # Recessed front combination lamps with a clear, ribbed lens.
        with group(None,(s*.535,.444,2.106),.266*s):
            box(0,0,-.014,.248,.068,.034,ink,RUBBER,.004)
            box(0,0,.004,.234,.054,.005,0x948472,LENS,.002)
            box(-s*.041,0,.006,.12,.038,.003,0xe29d3a,LENS)
            for i in range(-14,15):
                box(i*.0079,0,.0078,.00145,.043,.0015,0xd7c8aa,LENS)
            for i in (-1,1):
                tube((i*.108,0,.006),(i*.108,0,.009),.004,steel,CHROME,7)
        with group(None,(s*.558,.268,1.996),.37*s):
            box(0,0,0,.223,.074,.033,tyre,MATTE,.012)
            box(0,0,.019,.201,.054,.009,steel,GLAZE,.003)
        with group(None,(s*.572,.168,2.061),.35*s):
            box(0,0,-.029,.214,.054,.072,pearl,PEARL,.009)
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
    box(0,.679,-2.057,1.449,.225,.06,0x141418,RUBBER,.012)
    box(0,.59,-2.087,1.402,.024,.036,ink,RUBBER,.005)
    box(0,.839,-2.063,.139,.04,.019,0x651327,LENS,.008)
    tube((0,.802,-2.074),(0,.802,-2.082),.016,graphite,STEEL,12)
    # A fictional plate keeps the owner's registration out of the public scene.
    for s,x,h,z in ((-1,0,.694,-2.108),(1,.44,.271,2.139)):
        with group(None,(x,h,z),0 if s==1 else pi):
            box(0,0,0,.327,.164,.027,graphite,STEEL,.008)
            box(0,0,-.061,.274,.127,.123,ink,STEEL,.007)
            placard((0,0,.0145),.31,.153,(0,260,512,252))
            for u in (-1,1):
                for v in (-1,1):
                    tube((u*.097,v*.067,.014),(u*.097,v*.067,.018),.005,steel,CHROME,6)
    for s in (-1,1):
        # The reversing light sits inboard, between the two red cells and
        # the registration. The amber end cap continues around the quarter.
        with group(None,(.454*s,.691,-2.087),pi-s*.081):
            box(0,0,0,.565,.167,.029,ink,RUBBER,.004)
            box(0,0,.016,.556,.142,.006,0x41101b,LENS,.003)
            box(s*.117,0,.021,.054,.112,.006,0x908886,LENS,.002)
            for x in (-.11,.007):
                box(s*x,0,.021,.104,.096,.006,0x6b1017,LENS,.002)
                for k in range(-4,5):
                    box(s*x+k*.009,0,.024,.005,.066,.002,0xb61721,LENS)
            box(-s*.227,0,.022,.087,.134,.008,0x91280e,LENS,.004)
            for k in range(-4,5):
                box(s*(-.227+k*.0087),0,.026,.004,.119,.002,0xb8470c,LENS)
            for y in (-.038,0,.038):
                box(0,y,.028,.552,.002,.003,0x2d0b14,LENS)
                box(0,y+.004,.028,.55,.0017,.002,0x943935,LENS)
            box(-s*.072,-.092,.021,.255,.021,.012,0x941623,LENS,.004)
    placard((.629,.826,-2.041),.212,.055,(1260,257,320,84),pi-.154)
    placard((-.48,.832,-2.068),.224,.073,(1024,0,416,128),pi+.086)

def lamps():
    for s, label in ((-1,'LeftEye'),(1,'RightEye')):
        x = .554*s
        # The recess stays fixed. The complete shell pivots about the
        # trailing edge and can wink or fold down level with the hood.
        box(x,.537,1.815,.294,.10,.22,ink,RUBBER,.014)
        with group(label, (x,*lamp_pivot[1:])):
            with group(None, (0,-.039,.146), tilt=.235):
                box(0,.01,0,.309,.019,.314,pearl,PEARL,.009)
                box(0,-.006,0,.297,.013,.296,ink,RUBBER,.006)
                for side in (-1,1):
                    box(.139*side,-.07,-.023,.017,.127,.212,dark,STEEL,.008)
            # Recess the complete reflector inside the rake of the lid.
            with group(None,(0,-.139,.208),tilt=.655,yaw=.117*s):
                box(0,-.026,-.039,.282,.131,.079,ink,RUBBER,.013)
                box(0,.044,-.012,.282,.045,.023,ink,RUBBER,.006)
                box(0,-.003,.002,.25,.162,.017,graphite,STEEL,.008)
                box(0,0,.009,.234,.15,.014,alloy,CHROME,.005)
                box(0,0,.017,.222,.135,.009,0xc79a63,LENS,.004)
                # Fresnel facets. A small warm centre shines through a
                # shallow concave reflector and a fluted clear front.
                for k in range(-10,11):
                    xk = k*.0101
                    tint = 0xffda92 if k%3==0 else 0xc49964 if k%2 else 0xdcb477
                    box(xk,0,.022,.008,.123,.002,tint,HALOGEN)
                    box(xk-.003,0,.024,.0016,.125,.001,0x948677,LENS)
                for k in (-1,1):
                    box(0,k*.041,.025,.21,.002,.002,0xb68746,LENS)
                    box(0,k*.052,.025,.194,.0015,.002,0xffdb94,HALOGEN)
                    for h in (-1,1):
                        tube((k*.121,h*.076,.009),(k*.121,h*.076,.016),.006,steel,CHROME,6)
                        tube((k*.121,h*.076,.016),(k*.121,h*.076,.017),.002,ink,MATTE,5)
                for i, size in enumerate((.047,.031,.013)):
                    tint = (0xeeb266,0xffdd97,0xffeed3)[i]
                    ball((0,.002,.026+i*.0018),(size,.68*size,.002),tint,HALOGEN if i!=2 else BULB,16,6)
                curve([(-.114,-.082,.009),(-.082,-.095,0),(.066,-.093,-.012),(.131,-.085,-.021)],.003,tyre,RUBBER)


def wheels():
    for side in (-1, 1):
        for z in (-1.243,1.212):
            # Axial profile from inboard shoulder to polished lip.
            with group(None,(side*.767,.317,z),0 if side>0 else pi):
                lathe(origin,X,[(-.119,.209),(-.116,.27),(-.102,.298),(-.089,.31),(-.065,.317),
                      (.061,.317),(.086,.311),(.103,.298),(.114,.27),(.115,.218),(.102,.211)],
                      0x252427,TREAD,60,False)
                for x in (-.053,-.017,.017,.053):
                    ring((x,0,0),X,.3165,.0029,0x15161a,RUBBER,58,4)
                for x,r in ((.108,.284),(.1139,.249),(.115,.23)):
                    ring((x,0,0),X,r,.0019,dark,RUBBER,44,4)
                lathe(origin,X,[(-.11,.22),(.109,.22),(.119,.218),(.12,.211),(.11,.208),
                       (.08,.206),(.053,.202),(-.09,.202)],alloy,CHROME,52,False)
                lathe(origin,X,[(.117,.215),(.119,.211),(.111,.207),(.09,.205),(.053,.201),
                      (.015,.198),(-.065,.197)],dish,PAINT,52,False)
                # Recessed rotor, vents, calliper, dust shield.
                lathe(origin,X,[(-.021,.151),(-.009,.152),(.011,.152),(.012,.067),(.038,.063)],
                      steel,STEEL,36)
                for r in (.09,.122,.139):
                    ring((.012,0,0),X,r,.0013,alloy,STEEL,36,4)
                for i in range(24):
                    a=i*tau/24
                    r=.115+.014*(i%2)
                    y,t=r*cos(a),r*sin(a)
                    tube((.011,y,t),(.013,y,t),.003,ink,MATTE,5)
                box(-.006,0,.129,.072,.134,.067,0x504a47,STEEL,.013)
                box(.03,0,.138,.016,.111,.032,0x847567,STEEL,.007)
                lathe(origin,X,[(-.009,.051),(.027,.07),(.045,.07),(.051,.06),(.052,.031)],dish,PAINT,32)
                for i in range(6):
                    # Six curved spokes with a flared outer end.
                    with group(None,tilt=i*tau/6+(.272 if z<0 else -.032)):
                        strip([[(a,b,c) for a,c in ((x-.021,-w),(x-.006,-w),(x,-w*.76),
                                   (x,w*.76),(x-.006,w),(x-.021,w),(x-.021,-w))]
                               for x,b,w in ((.048,.043,.033),(.056,.067,.027),(.072,.093,.023),
                                             (.084,.129,.021),(.087,.168,.022),(.083,.186,.026),(.069,.205,.037))],
                              dish,PAINT,True)
                for i in range(5):
                    a=i*tau/5
                    y,t=.041*cos(a),.041*sin(a)
                    tube((.046,y,t),(.054,y,t),.012,ink,STEEL,10)
                    tube((.054,y,t),(.066,y,t),.0095,0x494647,CHROME,6)
                    tube((.066,y,t),(.067,y,t),.005,graphite,STEEL,7)
                tube((.052,0,0),(.054,0,0),.024,ink,STEEL,16)
                ring((.057,0,0),X,.026,.004,dish,PAINT,18,5)
                tube((.047,.139,-.132),(.081,.139,-.132),.005,tyre,RUBBER,7)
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
        box(.732*s,.709,-.043,.032,.17,.63,0x3c393c,FABRIC,.014)
        box(.701*s,.725,.018,.039,.065,.201,tyre,RUBBER,.012)
        box(.681*s,.724,.018,.009,.038,.152,ink,RUBBER,.004)
        curve([(.675*s,.729,-.019),(.664*s,.736,.012),(.669*s,.736,.079)],.008,steel,CHROME)
        box(.691*s,.62,-.166,.061,.012,.11,tyre,RUBBER,.004)
        for z in (-.194,-.148):box(.69*s,.628,z,.029,.009,.028,ink,STEEL,.002)
        box(.727*s,.803,-.155,.044,.023,.738,ink,RUBBER,.004)
        box(.713*s,.816,-.435,.016,.026,.046,steel,STEEL,.006)
        for j in range(7):
            box(.718*s,.485,.083-j*.017,.028,.083,.005,ink,RUBBER)
    box(0,.677,.453,1.45,.248,.373,tyre,RUBBER,.042)
    box(0,.797,.52,1.465,.074,.38,dark,FABRIC,.024)
    box(.361,.775,.318,.506,.19,.228,ink,RUBBER,.043)
    box(.365,.801,.305,.532,.161,.219,0x2d2b2e,RUBBER,.049)
    # Recessed dash from the left-hand-drive car, small stacked gauges
    # beside the orange tach and 180 mph speedometer.
    with group(None,(.379,.766,.181),pi,tilt=-.164):
        box(0,0,-.013,.456,.179,.035,0x15151a,RUBBER,.013)
        placard((0,0,.0055),.418,.157,(1068,1244,716,268),kind=DETAIL)
        for x,y,r in ((-.17,.038,.034),(-.17,-.038,.034),(-.046,0,.072),(.113,0,.071)):
            ring((x,y,.006),Z,r+.002,.002,0x24262b,RUBBER,28,5)
            tube((x,y,.006),(x,y,.011),r*.061,0x39393f,STEEL,9)
        box(.222,.008,.011,.014,.042,.019,0x8f161f,PAINT,.004)
        box(.223,.01,.021,.006,.007,.002,ink)
        for s in (-1,1):
            box(.199*s,-.073,.016,.027,.009,.019,ink)
    for s in (-1,1):
        box(.641*s,.749,.26,.091,.075,.059,ink,STEEL,.009)
        for k in range(5): box(.641*s,.72+k*.011,.228,.076,.002,.003,graphite)
    with group(None,(-.009,.61,.233),pi):
        box(0,0,0,.243,.29,.137,dark,RUBBER,.021)
        placard((0,0,.069),.216,.247,(1796,1244,236,266),kind=DETAIL)
        for x in (-.06,.06):
            box(x,.101,.072,.012,.007,.009,steel,RUBBER)
        for x,y in ((-.081,.027),(.046,.012)):
            box(x,y,.074,.022,.008,.012,graphite,STEEL,.003)
        lathe((-.077,-.035,.069),Z,[(0,.02),(.004,.023),(.012,.022),(.016,.017)],steel,CHROME,18)
        tube((-.077,-.035,.083),(-.077,-.035,.087),.017,graphite,STEEL,18)
        for i in (-1,1):
            tube((.094,-.036+i*.012,.069),(.094,-.036+i*.012,.075),.005,steel,STEEL,8)
        box(.001,-.102,.074,.196,.03,.008,ink,RUBBER,.003)
        box(.0,-.177,.043,.194,.083,.061,0x232226,PAINT,.01)
        tube((.086,-.175,.072),(.086,-.175,.087),.022,0x92351e,GLAZE)
        tube((.086,-.175,.083),(.086,-.175,.099),.018,tyre,RUBBER)
        box(0,.203,-.006,.184,.023,.163,ink,RUBBER,.009)
        box(.037,.219,-.029,.045,.02,.034,dish,PAINT,.006)
        box(.037,.219,-.009,.029,.012,.005,ink)
    box(0,.373,-.102,.266,.185,.664,dark,RUBBER,.045)
    lathe((-.046,.447,.008),Y,[(0,.077),(.031,.067),(.041,.061),(.07,.028),(.083,.022)],ink,RUBBER,12)
    tube((-.046,.482,.008),(-.046,.642,.008),.013,steel,CHROME)
    lathe((-.046,.566,.008),Y,[(0,.022),(.01,.033),(.077,.035),(.085,.028)],ink,GLAZE,14)
    tube((-.046,.651,.008),(-.046,.655,.008),.019,brass,CHROME)
    tube((.066,.438,-.227),(.066,.581,-.043),.027,tyre,RUBBER)
    tube((.066,.58,-.043),(.066,.603,-.016),.01,0xd01838,PAINT)
    tube((.066,.603,-.016),(.066,.606,-.013),.015,0xcd0e34,PAINT)
    for i in range(6):
        a=tau*i/6
        tube((-.046+.012*cos(a),.654,.008+.012*sin(a)),(-.046+.012*cos(a),.656,.008+.012*sin(a)),
             .003,alloy,CHROME,7)
    # Column stalks, ignition keys and a folded lanyard.
    for s in (-1,1):
        tube((.37,.69,.052),(.37+s*.142,.719,.022),.009,ink,RUBBER)
        tube((.37+s*.119,.714,.032),(.37+s*.163,.724,.015),.015,tyre,RUBBER)
    tube((.33,.68,.041),(.296,.68,.041),.016,steel,CHROME,16)
    box(.278,.67,.041,.039,.022,.019,ink,RUBBER,.005)
    ring((.262,.65,.041),Z,.018,.002,alloy,CHROME,14)
    with group(None,(.26,.638,.041),tilt=-.855,roll=-.757):
        box(.001,-.004,0,.023,.026,.004,brass,STEEL,.003)
        box(-.002,-.031,0,.009,.052,.004,brass,STEEL)
        for i in range(4):box(.003,-.026-.008*i,0,.007,.004,.004,brass,STEEL)
        ball((.022,-.021,.009),(.014,.028,.008),ink,RUBBER)
    curve([(.26,.64,.041),(.173,.618,.068),(.116,.559,.076),(.084,.473,.031),(.026,.464,-.066),
           (.021,.462,-.119),(.081,.468,-.041),(.096,.468,.029),(.12,.593,.042),(.251,.64,.044)],.006,tyre,FABRIC)
    # MOMO wheel with drilled spokes.
    tube((.37,.656,.283),(.37,.757,-.083),.058,ink,RUBBER)
    with group(None,(.369,.759,-.077),pi,tilt=-.348):
        ring(origin,Z,.164,.017,ink,RUBBER,52,10)
        for s in (-1,1):
            grip=[(s*.164*cos(.14+i*.051),.164*sin(.14+i*.051),0) for i in range(9)]
            curve(grip,[.0178,.0196,.0204,.02,.0195,.019,.0188,.0185,.0178],tyre,RUBBER,11)
            for x in (.141,.151):
                curve([(s*x,.015,.008),(s*x,.039,.008),(s*x*.97,.051,.002)],.0035,tyre,RUBBER)
        ring(origin,Z,.155,.0011,0x696764,FABRIC,48,4)
        for a in (0,-1.571,1.571):
            with group(None,roll=a):
                strip([[(x,y,z) for x,z in ((-w,0),(w,0),(w,-.007),(-w,-.007),(-w,0))]
                       for w,y in ((.041,-.028),(.022,-.096),(.034,-.157))],alloy,CHROME)
                for i in range(3):
                    tube((0,-.071-i*.023,.001),(0,-.071-i*.023,.003),.0055,ink,MATTE,8)
                box(0,-.139,.001,.056,.044,.026,tyre,RUBBER,.008)
        tube((0,0,-.027),(0,0,.014),.049,steel,CHROME,18)
        tube((0,0,.014),(0,0,.03),.033,ink)
        placard((0,0,.031),.046,.016,(1024,176,178,61))
        for i in range(6):
            tube((.04*cos(i*pi/3),.04*sin(i*pi/3),.014),(.04*cos(i*pi/3),.04*sin(i*pi/3),.017),.004,ink,STEEL,6)
    # Mirror and the no-pistons air freshener.
    beam((0,1.143,-.052),(0,1.192,.048),.023,.022,ink,RUBBER)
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
