"""Adapt the original, licensed desk FC shell to the owner's car.

The stock source, by Myedsu, is credited in public/dev/credits.txt. Keep
the pressings, sills, seals, bumpers and seat mouldings. Build the wheels,
trim, lights, graphics, LHD cockpit, running gear and lift independently.
"""
from collections import defaultdict
from mathutils.kdtree import KDTree
from mesh import *
import enginebay

centre, angle = (2.26, 0, -5.75), -.96
pearl, dish, dark = 0xe9ceb0, 0xf6f5eb, 0x28272c
lamp_pivot = V((0, .698, 1.683))
lamp_angle = .637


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


def islands(obj, skin):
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
        triangles, paints, bonnet = [], [], []
        for f in faces[i]:
            indices = [index[v] for v in f.vertices]
            for k,j in zip(indices,f.loop_indices):
                normals[k] = (normal_matrix @ geo.corner_normals[j].vector).normalized()
            a,b,d = sum((pts[k] for k in indices),V((0,0,0)))/len(indices)
            # Drop the donor's solid shelf under the closed lamps. It is
            # part of the cabin lining and cuts across the moving reflectors.
            if name == 'body_focus_0' and .39<abs(a)<.721 and .44<b<.613 and d>1.644:
                continue
            tint = color
            if color == pearl and enginebay.on_hood([pts[k] for k in indices]):
                bonnet.append(indices)
            if color == pearl and d < -1.45 and b<.675:
                for face, colorway in bumper(indices,pts,normals):
                    triangles.append(face)
                    paints.append(colorway)
                continue
            triangles.append(indices)
            paints.append(tint)
        if triangles:
            if kind in (PEARL,GLASS) or name in ('body_bumper light_0','body_signal light_0'):
                # Preserve the actual pressings for the graphics. Projecting
                # onto the steel keeps fine lettering above door creases.
                key = {PEARL:'body',GLASS:'glass',LENS:'signals',MATTE:'vents'}[kind]
                verts, faces_out = skin[key]
                first = len(verts)
                verts.extend(pts)
                faces_out.extend([[k+first for k in f] for f in triangles])
            if bonnet:
                # Keep the full projection surface for lettering, but don't
                # leave a second copy of the hood welded to the shell.
                enginebay.panel_skin(pts, normals, bonnet, pearl)
                moving = set(map(tuple, bonnet))
                triangles, paints = zip(*[(f,c) for f,c in zip(triangles,paints) if tuple(f) not in moving])
            if name == 'body_body plastic_0' and -.705<c.x<-.55 and .69<c.z<.93 and span.x<.065:
                with group('Hood'):
                    mesh(pts,triangles,paints,kind,True,normals=normals)
            elif color == pearl and 0x36383e in paints:
                # The split-off rear bumper has an unpainted satin finish.
                for shade, finish in ((pearl,PEARL),(0x36383e,RUBBER)):
                    selected = [f for f,c in zip(triangles,paints) if c == shade]
                    if selected:
                        mesh(pts,selected,shade,finish,True,normals=normals)
            else:
                mesh(pts,triangles,list(paints),kind,True,normals=normals)


def project(tree, start, axis, distance=.2, gap=.0025):
    """Move a transfer or a detail onto a panel along its projection ray."""
    hit, _, _, _ = tree.ray_cast(start,axis,distance)
    if hit is None:
        raise ValueError(f'No FC panel below {start} along {axis}')
    return hit-axis*gap


def body(root):
    source = root / "Mazda RX-7 Akagi's White Comet Remake" / 'scene.glb'
    skin = defaultdict(lambda: ([], []))
    old = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(source))
    added = set(bpy.data.objects)-old
    bpy.context.view_layer.update()
    for obj in sorted(added, key=lambda o:o.name):
        if obj.type=='MESH' and not obj.name.startswith(('number plate','lights_','list_')):
            islands(obj,skin)
    for obj in added:
        bpy.data.objects.remove(obj,do_unlink=True)
    # The donor scoop is a separate island. The skin underneath it is
    # already complete, so no additional panel should cross the bonnet.
    skin = {name:BVHTree.FromPolygons(*data) for name, data in skin.items()}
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
    # Recessed radiator, narrow black louvres and eight vertical supports.
    box(0,.29,1.934,.876,.175,.038,0x101215,RUBBER,.005)
    for k in range(7):
        box(0,.23+k*.019,1.999,.871,.007,.033,0x202126,STEEL,.0016)
    for k in range(-4,5):
        box(k*.097,.286,1.968,.012,.136,.021,tyre,RUBBER)
    for s in (-1,1):
        def front(key,x,y,offset):
            return project(skin[key],(x*s,y,2.184),-Z,.238,offset)
        # Each of these apertures curves back around the wing. Clip the
        # three louvres to the black inlet instead of bridging with a box.
        for i in range(-1,2):
            h = .54+i*.0145
            strip([[front('vents',.446+.0161*j,h+y,t) for j in range(13)]
                   for y,t in ((-.002,.001),(-.001,.005),(.002,.003))],0x383c42,STEEL,True)
        # The flutes follow the original clear side-light moulding.
        for j in range(40):
            x = .422+j*.00531
            color = 0xffc059 if .455<x<.517 else 0xc3bfb1
            strip([[front('signals',x+u,.433+i*.0098,t) for u,t in
                   ((-.0024,.001),(.0007,.003),(.0024,.002))] for i in range(5)],color,LENS,True)
        for x in (.425,.626):
            p = front('signals',x,.45,.005)
            tube(p-Z*.008,p,.0038,steel,CHROME,7)
        with group(None,(s*.574,.263,1.949),.294*s):
            box(0,0,-.029,.184,.073,.065,ink,RUBBER,.009)
            box(0,0,.006,.153,.058,.018,steel,STEEL,.008)
            box(0,0,.014,.143,.05,.009,0x464239,GLAZE,.004)
            for i in range(-7,8):
                box(i*.0087,0,.019,.004,.039,.002,0x8c8672 if i%2 else 0x645d4b,LENS)
        # Slim intake cut into the lower lip.
        with group(None,(s*.558,.166,2.056),.29*s,tilt=-.58):
            box(0,0,-.014,.193,.041,.039,pearl,PEARL,.006)
            box(0,0,.006,.144,.024,.004,ink,MATTE,.003)
        # The cans sit behind the valance. Only the rolled ends project.
        with group(None,(s*.562,.218,-2.122)):
            lathe(origin,Z,[(-.069,.046),(-.051,.049),(.082,.049),(.106,.09),(.346,.09),
                            (.382,.039),(.487,.039)],0x908b80,CHROME,36)
            for z in (.118,.331):
                ring((0,0,z),Z,.09,.003,graphite,STEEL,28,5)
            tube((0,0,-.071),(0,0,-.064),.044,0x080809,MATTE,28)
            ring((0,0,-.072),Z,.047,.003,bright,CHROME,28,6)
        for x in (.295,.658):
            box(x*s,.911,-2.015,.042,.054,.092,tyre,STEEL,.006)
    box(0,.945,-2.044,1.516,.032,.144,0x1e1e21,PAINT,.011)
    box(0,.93,-1.99,1.429,.019,.113,tyre,STEEL,.007)
    box(0,.676,-2.054,.416,.192,.07,0x141418,RUBBER,.012)
    box(0,.59,-2.071,.411,.024,.036,ink,RUBBER,.005)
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
    tail_lenses()
    # Reflectors recessed into the side mouldings just behind the arches.
    for s in (-1,1):
        def flank(y,z):
            return project(skin['body'],(s*.986,y,z),-s*X,.294,.003)
        for width,h,color,gap in ((.105,.042,tyre,0),(.096,.032,0x752129,.0012),(.087,.009,0xb8453b,.002)):
            strip([[flank(.446+v,-1.677+z)+s*X*gap for z in (-width/2,0,width/2)] for v in (-h/2,h/2)],color,LENS)
    # Fuel door on the right quarter panel.
    border = [(.641,-1.717),(.656,-1.714),(.669,-1.699),(.669,-1.59),
              (.661,-1.578),(.643,-1.574),(.561,-1.574),(.545,-1.59),
              (.545,-1.7),(.56,-1.717),(.641,-1.717)]
    curve([project(skin['body'],(-.986,y,z),X,.265,.001) for y,z in border],.0016,graphite,RUBBER,5)
    placard((.629,.826,-2.041),.212,.055,(1260,257,320,84),pi-.154)
    placard((-.48,.832,-2.068),.224,.073,(1024,0,416,128),pi+.086)
    return skin


def tail_lenses():
    # Sections across the donor glass: station, x, upper edge, z at top
    # and z at bottom. The last few sections roll around the quarter panel.
    sections = [
        (.18,.18,.766,-2.074,-2.078),(.348,.348,.764,-2.07,-2.075),
        (.565,.565,.763,-2.058,-2.066),(.618,.618,.764,-2.048,-2.06),
        (.699,.699,.765,-2.034,-2.043),(.729,.729,.761,-2.024,-2.027),
        (.75,.745,.753,-2.013,-2.016),(.767,.757,.739,-2.001,-2.006),
        (.78,.766,.722,-1.99,-1.993),(.805,.775,.697,-1.977,-1.977)]
    for s in (-1,1):
        def sheet(start,end,low,high,color,depth,kind=LENS):
            def point(u,v):
                for a,b in zip(sections,sections[1:]):
                    if u <= b[0]+1e-6:
                        t = (u-a[0])/(b[0]-a[0])
                        x,h,zu,zd = [j+(k-j)*t for j,k in zip(a[1:],b[1:])]
                        y0 = .612+.015*max(0.,(u-.755)/.05)
                        return (s*(x+.47*depth*min(1,max(0,(u-.712)/.08))),y0+(h-y0)*v,zd+(zu-zd)*v-depth)
            cuts = [start]+[a for a,*_ in sections if start<a<end]+[end]
            strip([[point(x,y) for x in cuts] for y in (low,high)],color,kind,True)
        sheet(.179,.805,-.238,1.06,ink,.004,RUBBER)
        sheet(.195,.801,.006,1.018,0x490d17,.007)
        sheet(.265,.322,.155,.893,0x9a8d7e,.009)
        for i in range(6):
            sheet(.27+i*.008,.274+i*.008,.17,.88,0xcac1ae,.011)
        for x in (.374,.505):
            sheet(x-.005,x+.112,.176,.902,0x570b19,.009)
            for i in range(12):
                h = .231+.077*abs(i-5.5)/5.5
                sheet(x+i*.009,x+i*.009+.0057,h,1.075-h,0xa6121d,.011)
            sheet(x,x+.103,-.183,-.065,0xa91b25,.007)
        sheet(.639,.801,.042,.964,0x7d2a0d,.009)
        for i in range(16):
            sheet(.642+.01*i,.647+.01*i,.095,.913,0xa7370b,.0115)
        for h in (.151,.437,.749):
            sheet(.198,.799,h,h+.017,0x35131b,.013)
            sheet(.198,.799,h+.02,h+.028,0xc26655,.013)



def cover(s, u, v):
    """Press a skin through the four edges of the original FC's opening.

    u runs from the centre of the bonnet out to the wing. v goes forward
    to the nose. The folded seam needs to follow the crown in BOTH axes.
    """
    a = V((.417,.702,1.731))
    b = V((.718,.687,1.694))
    c = V((.415,.616,1.999))
    d = V((.689,.605,1.933))
    top = a.lerp(b,u) + V((-.005,.004,-.003)) * (4*u*(1-u))
    nose = c.lerp(d,u) + V((.002,-.001,.009)) * (4*u*(1-u))
    p = top.lerp(nose,v) + V((-.002+.002*u,.004-.005*u,.002)) * (4*v*(1-v))
    return V((s*p.x,p.y,p.z))


def lamp_skin(s):
    # The passenger side has a bare-metal intake above the cone filter.
    # Press the ramp into the panel and leave a real opening at its rear.
    if s > 0:
        # From the wing inwards so the occlusion rays go out of the car.
        strip([[cover(s,.982-i*.964/8,.021+j*.958/5) for i in range(9)]
               for j in range(6)],pearl,PEARL,True)
        return
    us = (.018,.16,.28,.315,.355,.52,.685,.725,.76,.88,.982)
    vs = (.021,.108,.211,.288,.43,.58,.77,.886,.979)
    def skin(i,j):
        point = cover(s,us[i],vs[j])
        if 3 < i < 7 and 2 < j < 8:
            point.y -= .020*(1-(vs[j]-.288)/(.886-.288))**2
        return point
    rows = [[skin(i,j) for i in range(len(us))] for j in range(len(vs))]
    points = [p for row in rows for p in row]
    faces = [f for f in quads(len(vs),len(us)) if not (2*len(us)+3 <= f[0] < 2*len(us)+7)]
    mesh(points,faces,0xadb0b7,STEEL,True)
    edge = rows[2][3:8]
    strip([edge,[p-Y*.004 for p in edge]],0x78797e,STEEL)
    strip([[p-Y*.004 for p in edge],[p-Y*.028 for p in edge],rows[3][3:8]],ink,RUBBER)


def lamps():
    opening = Matrix.Rotation(-lamp_angle,3,'X')
    shut = opening.transposed()
    for s, label in ((-1,'LeftEye'),(1,'RightEye')):
        # Fixed, dark recess beneath the lifting unit. The rubber liner
        # sits just below the shell so the shut line survives at glancing angles.
        box(.55*s,.366,1.763,.331,.026,.354,tyre,RUBBER)
        box(.55*s,.508,1.577,.35,.29,.028,ink,RUBBER)
        uvs = [(0,0),(.25,0),(.5,0),(.75,0),(1,0),(1,.5),(1,1),
               (.75,1),(.5,1),(.25,1),(0,1),(0,.5),(0,0)]
        def rim(du,dv,drop):
            return [cover(s,u+(1-2*u)*du,v+(1-2*v)*dv)-Y*drop for u,v in uvs]
        strip([rim(-.015,-.02,.007),rim(.009,.009,.012)],ink,RUBBER)

        with group(label):
            # Leave a 3–4 mm channel at each edge, and roll it under.
            lamp_skin(s)
            strip([rim(.018,.021,0),rim(.012,.014,.0016),rim(.013,.015,.006),
                   rim(.034,.035,.008)],pearl if s>0 else 0xadb0b7,PEARL if s>0 else STEEL,True)
            strip([rim(.034,.035,.008),rim(.041,.045,.013)],ink,RUBBER)
            # Profile the sides under the lid in its open position, then
            # fold the entire assembly back around the common hinge.
            for u in (.049,.945):
                top = [cover(s,u,v)-lamp_pivot-Y*.008 for v in (.067,.28,.54,.74,.91,.952)]
                strip([[lamp_pivot+p-shut @ Y*(f*h) for p,h in
                         zip(top,(.024,.046,.09,.128,.143,.151))] for f in (0,.5,1)],0x212327,RUBBER)
                for k in (3,4):
                    p = lamp_pivot+top[k]-shut @ Y*.033
                    n = X*s*(1 if u>.5 else -1)
                    tube(p-n*.004,p+n*.004,.007,ink,STEEL,8)
                    tube(p+n*.004,p+n*.005,.0035,steel,STEEL,6)

        with group(label,lamp_pivot,tilt=lamp_angle):
            with group(None,(.552*s,-.013,.228),yaw=.219*s,roll=-.067*s):
                box(0,-.006,-.025,.232,.142,.065,ink,RUBBER,.012)
                box(0,.063,-.015,.227,.012,.042,tyre,STEEL,.005)
                box(0,0,.01,.244,.145,.023,graphite,STEEL,.009)
                box(0,0,.016,.224,.135,.017,bright,CHROME,.007)
                box(0,0,.023,.216,.126,.008,0x645644,LENS,.004)
                # Several banks of Fresnel facets wrap a clear sealed beam.
                for k in range(-13,14):
                    x = k*.0075
                    depth = .028+.006*(1-(k/14)**2)
                    for j in range(-2,3):
                        tint = (0xc3b794,0xe6d6aa,0xf5e2be,0xb1a389)[(j+k)%4]
                        box(x,j*.022,depth-.0012*j*j,.0069,.021,.002,tint,HALOGEN)
                        box(x-.002,j*.022,depth+.0012-.0012*j*j,.001,.02,.00065,0x877960,LENS)
                for k in (-1,1):
                    box(0,k*.056,.03,.194,.002,.003,0xe4cf99,HALOGEN)
                    for h in (-1,1):
                        tube((k*.114,h*.066,.017),(k*.114,h*.066,.024),.005,steel,CHROME,8)
                        tube((k*.114,h*.066,.024),(k*.114,h*.066,.025),.002,ink,MATTE,5)
                for j,size in enumerate((.034,.02,.01)):
                    ball((0,.001,.036+j*.0015),(size,.81*size,.002),[0xe9ce8f,0xffe6a8,0xfff9d5][j],HALOGEN,16,6)


def wheels():
    for side in (-1, 1):
        for z in (-1.243,1.212):
            # Axial profile from inboard shoulder to polished lip.
            with group(None,(side*.752,.317,z),0 if side>0 else pi):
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
        # Upholstered bolster and recessed window switches. Carry the
        # padding back to the elbow, level with the seat at its new position.
        box(.701*s,.489,-.231,.102,.094,.497,0x302d31,RUBBER,.022)
        box(.686*s,.525,-.264,.132,.068,.547,0x434047,FABRIC,.018)
        curve([(.622*s,.548,-.514),(.619*s,.548,-.461),(.619*s,.548,-.083),
               (.621*s,.548,-.016),(.637*s,.548,.008),(.717*s,.548,.008)],
              .0016,0x736570,FABRIC,6)
        box(.732*s,.709,-.043,.032,.17,.63,0x3c393c,FABRIC,.014)
        box(.701*s,.725,.018,.039,.065,.201,tyre,RUBBER,.012)
        box(.681*s,.724,.018,.009,.038,.152,ink,RUBBER,.004)
        curve([(.675*s,.729,-.019),(.664*s,.736,.012),(.669*s,.736,.079)],.008,steel,CHROME)
        box(.678*s,.56,-.119,.061,.012,.121,tyre,RUBBER,.004)
        for z in (-.143,-.095):
            box(.678*s,.568,z,.029,.009,.032,ink,STEEL,.002)
            box(.678*s,.573,z+.009,.014,.001,.002,steel)
        box(.727*s,.803,-.155,.044,.023,.738,ink,RUBBER,.004)
        box(.713*s,.816,-.435,.016,.026,.046,steel,STEEL,.006)
        for j in range(7):
            box(.718*s,.485,.083-j*.017,.028,.083,.005,ink,RUBBER)
    box(0,.677,.453,1.45,.248,.373,tyre,RUBBER,.042)
    box(0,.797,.52,1.465,.074,.38,dark,FABRIC,.024)
    # Recessed silver plate with four auxiliary gauges on the left,
    # 9k tach in the middle and 160 mph speedometer on the right.
    box(.367,.772,.369,.477,.202,.18,0x211e21,RUBBER,.036)
    box(.367,.814,.345,.489,.145,.159,0x2d2b2e,RUBBER,.041)
    with group(None,(.369,.754,.236),pi,tilt=-.31):
        box(0,0,-.021,.424,.169,.054,0x15151a,RUBBER,.016)
        # Project the binnacle a little further over the upper lip.
        box(0,.086,-.013,.406,.011,.078,tyre,RUBBER,.004)
        box(0,-.076,.005,.403,.012,.029,ink,RUBBER,.004)
        placard((0,0,.0078),.366,.137,(1068,1244,716,268),kind=DETAIL)
        for u,v,r in ((70,80,48),(70,186,48),(175,80,48),(175,186,48),
                      (350,131,105),(576,143,105)):
            ring(((u-358)*.366/716,(134-v)*.137/268,.008),Z,(r+1)*.366/716,.0012,ink,RUBBER,36,4)
        tube((.058,-.063,.008),(.058,-.063,.023),.0042,tyre,RUBBER,9)
        tube((.058,-.063,.023),(.058,-.063,.026),.0048,iron,RUBBER,9)
        box(.199,-.011,.011,.014,.042,.019,0x8f161f,PAINT,.004)
        box(.199,-.011,.021,.006,.007,.002,ink)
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
    # The column runs below the cluster. The tilted three-spoke rim
    # clears the six dials from the seated eye point in home/plan.ts.
    tube((.369,.613,.276),(.369,.831,-.066),.034,ink,RUBBER,20)
    with group(None,(.369,.836,-.072),pi,tilt=-.52):
        lathe(origin,Z,[(-.12,.032),(-.118,.052),(-.063,.054),(-.042,.044),
                        (-.016,.043),(-.006,.051)],tyre,RUBBER,32)
        # Taper the perforated sections into the smoother leather
        # and pick out the stitched joins at the thumb rests.
        for j in range(4):
            side=j%2==0
            arc=.617 if side else pi/2-.617
            with group(None,roll=pi*j/2):
                count=20 if side else 30
                angles=[-arc+2*arc*i/count for i in range(count+1)]
                pts=[(.164*cos(t),.164*sin(t),0) for t in angles]
                radius=[.017+.003*cos(t/arc*pi/2)**2 for t in angles] if side else .017
                curve(pts,radius,0x212125 if side else 0x1b1b1f,PERFORATED if side else HIDE,14)
                ring(pts[0],(-sin(arc),-cos(arc),0),.0171,.00085,0x4c4946,HIDE,16,5)
                for t in angles[1:-1]:
                    curve([(.15*cos(t+d),.15*sin(t+d),.012 if side else .0099)
                           for d in (-.019,.019)],.00075,0x716966,FABRIC,4)
        # Dished brushed alloy, with a rolled edge on each spoke and
        # a stitched return of the grip onto the metal.
        for angle in (0,-pi/2,pi/2):
            with group(None,roll=angle):
                for edge,paint,finish in ((False,0xcac9c6,SATIN),(True,0x222326,HIDE)):
                    section = ((.025,.039,.015),(.038,.034,.013),(.055,.029,.01),(.075,.026,.008),
                               (.105,.024,.004),(.136,.028,0)) if not edge else (
                              (.103,.025,.004),(.107,.025,.005),(.126,.03,.004),
                              (.138,.043,.002),(.148,.052,.001),(.156,.059,0))
                    h=.0118 if edge else .0045
                    rows=[]
                    for length,w,z in section:
                        rows.append([(x*w,-length,z+d*h) for x,d in
                            ((-.9,-1),(-1,-.65),(-1,.37),(-.9,.76),(-.5,.97),
                             (0,1),(.5,.97),(.9,.76),(1,.37),(1,-.65),(.9,-1),(-.9,-1))])
                    strip(rows,paint,finish,True)
                    if edge:
                        mesh(rows[0][:-1],[tuple(range(11))],paint,HIDE)
                        curve([(x*.025,-.108,.005+h*d) for x,d in
                               ((-.96,.69),(-.75,.91),(0,1.02),(.75,.91),(.96,.69))],
                              .0009,iron,HIDE,4)
        lathe(origin,Z,[(-.007,.048),(.016,.047),(.02,.044),(.023,.037),(.022,.027)],alloy,SATIN,40)
        ring((0,0,.022),Z,.026,.0018,steel,CHROME,32,5)
        lathe(origin,Z,[(.019,.026),(.024,.026),(.028,.023),(.029,.019)],ink,HIDE,36)
        placard((0,0,.030),.036,.012,(1024,168,178,61))
        for i in range(6):
            with group(None,roll=i*pi/3):
                tube((0,.037,.021),(0,.037,.0235),.0056,graphite,STEEL,14)
                tube((0,.037,.0235),(0,.037,.0246),.0047,steel,SATIN,12)
                tube((0,.037,.0246),(0,.037,.0252),.0026,ink,STEEL,6)
    # Mirror and the no-pistons air freshener.
    beam((0,1.143,-.052),(0,1.192,.048),.023,.022,ink,RUBBER)
    box(0,1.145,-.057,.211,.065,.044,ink,RUBBER,.012)
    box(0,1.145,-.081,.19,.047,.005,0x778588,CHROME)
    curve([(-.031,1.127,-.048),(.006,1.009,-.071),(.024,1.127,-.058)],.002,ink)
    tube((.006,.962,-.072),(.006,.962,-.076),.049,milk,MATTE,28)
    for s in (-1,1):
        placard((.006,.962,-.074+s*.003),.098,.098,(1438,0,224,224),pi if s<0 else 0,roll=.1)


def graphics(skin):
    def badge(start, span, region, point, nx=10, ny=4, color=0xffffff):
        vertices, uv = [], []
        a,b,w,h = region
        for j in range(ny+1):
            for i in range(nx+1):
                u, v = i/nx, j/ny
                vertices.append(point(start[0]+span[0]*(u-.5), start[1]+span[1]*(v-.5)))
                uv.append((a+w*u,b+h*(1-v)))
        mesh(vertices,quads(ny+1,nx+1),color,PRINT,True,uv)
    def decal(x,v):
        return project(skin['body'],(x,.92,1.888-v),-Y,.37,.0034)
    with group('Hood'):
        badge((0,0),(.795,.189),(0,0,992,196),decal,26,10,0x9e9a98)
    for s in (-1,1):
        def bodywork(z,y):
            return project(skin['body'],(s*.968,y,-s*z),-s*X,.197,.0038)
        badge((.123*s,.323),(1.022,.151),(553,268,617,119),bodywork,24,12)
        badge((-s*.692,.578),(.216,.224),(1664,0,360,360),bodywork,10,14)
        badge((-s*.395,.477),(.212,.062),(1600,393,367,110),bodywork,10,6)
        badge((s*1.277,.766),(.424,.106),(1024,0,416,128),bodywork,14,9)
    def screen(x,z):
        return project(skin['glass'],(x+.214*(.292-z),1.376,z),-Y,.61,.0045)
    badge((-.583,.292),(.047,.51),(1684,530,61,804),screen,3,14)
    # Arms, knuckles and flexible blades rest against the base of the screen.
    for s in (-1,1):
        p = V((.186+.317*s,.837,.688))
        tube(p-Y*.025,p+Y*.018,.015,graphite,STEEL,10)
        blade = [project(skin['glass'],(.335*s+u,1.18,.544+.06*s*u+.04*u),-Y,.476,.008)
                 for u in (-.257,-.19,-.075,0,.075,.19,.257)]
        curve(blade,.005,ink,RUBBER,7)
        curve([p,blade[5]+Y*.018,blade[3]+Y*.012],.006,tyre,STEEL,7)
        curve([blade[1],blade[3]+Y*.011,blade[5]],.004,graphite,STEEL,6)


def underbody():
    box(0,.222,0,1.458,.12,3.722,tyre,RUBBER,.048)
    for s in (-1,1):
        box(.55*s,.171,-.173,.114,.071,3.141,iron,STEEL,.013)
        tube((s*.735,.32,-1.25),(s*.356,.177,-.78),.029,iron,STEEL)
        tube((s*.735,.32,1.21),(s*.307,.177,.71),.029,iron,STEEL)
        curve([(.596*s,.147,-1.721),(.596*s,.125,-1.351),(.296*s,.123,-1.116),
               (.127*s,.121,-.48),(.137*s,.129,.15),(.232*s,.16,.567)],.032,steel,CHROME,10)
        box(s*.603,.355,1.829,.206,.161,.162,tyre,RUBBER,.026)
        for k in range(7):
            box(s*.299,.151,-.76+k*.26,.291,.034,.054,graphite,STEEL,.011)
    lathe((0,.241,.91),Z,[(-1.152,.073),(-.604,.099),(-.456,.121),(-.183,.154),(.277,.154)],steel,STEEL,14)
    lathe((0,.223,-1.182),Z,[(-.16,.101),(-.14,.136),(.126,.106),(.2,.061),(.999,.053)],iron,STEEL,12)
    box(0,.315,1.916,.886,.286,.125,ink,RUBBER)
    # Keep the header support between the pop-up lamp wells. Each pod
    # folds down behind the bumper and needs the full depth of its well.
    box(0,.51,1.858,.754,.157,.12,ink,RUBBER)
    for s in (-1,1):
        box(s*.551,.34,1.786,.284,.17,.204,tyre,RUBBER,.04)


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
        # The prints face the nose of the car on the hydraulic post.
        # The front of the post is at -.12 + .315 / 2.
        for name, y, roll, region, h in (
                ('DriverPrint',1.731,.037,(1184,352,192,144),.224),
                ('HoodPrint',1.425,-.049,(1392,360,192,128),.252)):
            with group(name,(-1.547,y,.039),roll=roll):
                box(0,-.006,.002,.192,h+.034,.004,0xfff8ea,MATTE,.001)
                # The two images share a strip in the graphics atlas.
                placard((0,0,.0054),h,.168,region,roll=pi/2)
                for x in (-.067,.067):
                    v=h/2+.005
                    tube((x,v,.004),(x,v,.010),.008,0x535558,STEEL,14)
                    tube((x,v,.010),(x,v,.011),.007,0xb7b8b2,CHROME,14)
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
        skin = body(root)
        lamps()
        cabin()
        wheels()
        graphics(skin)
        underbody()
        enginebay.build()
        lift()
