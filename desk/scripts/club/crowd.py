"""Original clubgoers. Generate weighted meshes, armatures and distance models.

All the figures share a rest pose, facing +Z with +Y up, in hall units.
The browser poses the bones in one texture shared by all the instances.
"""
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

sys.path.insert(0,str(Path(__file__).parent))
import hands
import outfit

anatomy=np.load(Path(__file__).with_name('anatomy.npz'))
dest = Path(sys.argv[-1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
sin, cos, pi = math.sin, math.cos, math.pi
random.seed(140)
ink, charcoal, sole = 0x141317, 0x24232C, 0x101014
alloy, ivory, vermilion = 0xC2BFC4, 0xC1BCAD, 0xE43917


def axis(p):
    x, y, z = p
    return (x, -z, y)


def skeleton():
    rig = bpy.data.armatures.new('Club')
    ob = bpy.data.objects.new('Floor rig', rig)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(name, a, b, parent=None):
        joint = rig.edit_bones.new(name)
        joint.head, joint.tail = axis(a), axis(b)
        if parent:
            joint.parent = rig.edit_bones[parent]
    bone('hips', (0,7.36,0), (0,8.35,0))
    bone('spine', (0,8.35,0), (0,11.72,0), 'hips')
    bone('head', (0,11.72,0), (0,14,0), 'spine')
    for s, tag in [(-1,'.L'), (1,'.R')]:
        hip, knee, ankle = (s*.79,7.36,0), (s*.94,4,.2), (s*1.04,.85,0)
        shoulder, elbow, hand = (s*1.55,11.03,0), (s*1.88,8.61,.12), (s*2,6.52,.38)
        bone('thigh'+tag, hip, knee,'hips')
        bone('shin'+tag, knee, ankle,'thigh'+tag)
        bone('boot'+tag, ankle,(s*1.04,.24,1.35),'shin'+tag)
        bone('arm'+tag, shoulder, elbow,'spine')
        bone('forearm'+tag, elbow, hand,'arm'+tag)
        bone('hand'+tag, hand, (s*2,5.25,.48),'forearm'+tag)
    bpy.ops.object.mode_set(mode='OBJECT')
    return ob


def piece(vertices, polygons, color, weight, smooth=True):
    start = len(points)
    for i,p in enumerate(vertices):
        points.append(axis(p))
        groups.append(weight(p) if callable(weight) else weight[i] if isinstance(weight,tuple) else weight)
    for face in polygons:
        faces.append(tuple(start+i for i in face))
        paint=tuple(color[i] for i in face) if isinstance(color,list) else color
        paints.append((paint, smooth))


def blend(a,b,fraction):
    return [(a,1-fraction),(b,fraction)] if 0 < fraction < 1 else a if fraction <= 0 else b


def rings(rows, color, weight, sides=10, smooth=True, irregular=0.):
    # Rows are ordered bottom to top. Independent centre offsets define
    # the instep, heel, jaw, occiput and the pull of cloth around joints.
    verts, polys = [], []
    for k,(y, x, z, w, d) in enumerate(rows):
        for j in range(sides):
            a = (j+.5)*2*pi/sides
            scale = 1+irregular*(.72*cos(5*a+k*.34)+.28*sin(3*a-k))
            verts.append((x+w*cos(a)*scale,y,z+d*sin(a)*scale))
            if k:
                i=(k-1)*sides+j
                m=(k-1)*sides+(j+1)%sides
                polys.append((i,i+sides,m+sides,m))
    n = len(verts)
    polys += [tuple(range(sides)),tuple(reversed(range(n-sides,n)))]
    piece(verts,polys,color,weight,smooth)


def oval(x,y,z,w,h,d,color,weight,segments=8):
    rings([(y+h*u,x,z,w*r,d*r) for u,r in [(-1,.18),(-.49,.87),(.21,1),(.78,.68),(1,.15)]],
          color,weight,segments)


def box(x,y,z,w,h,d,color,weight):
    v=[(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)]
    piece(v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],color,weight,False)


def cord(a,b,r,color,weight,sides=5):
    a,b=Vector(a),Vector(b)
    axis_=(b-a).normalized()
    u=axis_.orthogonal().normalized()
    v=axis_.cross(u)
    verts=[p+r*(u*cos(i*2*pi/sides)+v*sin(i*2*pi/sides)) for p in (a,b) for i in range(sides)]
    piece(verts,[(j,(j+1)%sides,(j+1)%sides+sides,j+sides) for j in range(sides)],color,weight)


def strand(knots,r,c,b,sides=5):
    for a,z in zip(knots,knots[1:]):
        cord(a,z,r,c,b,sides)


def legs(s, tag):
    thick = idx in (0,2,4,5,7)
    thigh, shin, boot = 'thigh'+tag,'shin'+tag,'boot'+tag
    x=s*1.04
    # Profiled tread and separate wedge sole.
    rings([(0,x+s*.09,.36,.62,1.15),(.18,x+s*.09,.36,.64,1.17),(.27,x+s*.09,.36,.6,1.15)],
          0x797478 if idx in (1,4,7) else sole,boot,10,False)
    rings([(.22,x+s*.09,.36,.59,1.13),(.44,x+s*.08,.37,.57,1.12),(.6,x+s*.06,.14,.56,.94),
           (.88,x,0,.49,.59),(1.43,x,0,.44,.47)],ink,boot,10)
    if idx in (1,3,6):
        for k in range(3):
            box(x,.69+k*.15,.74-k*.092,.74,.056,.11,charcoal,boot)
        rings([(1.31,x,0,.47,.49),(1.48,x,0,.49,.5)],charcoal,boot)
    def weight(p):
        y=p[1]
        if y < 1.5:
            return blend(boot,shin,(y-.67)/.83)
        if y < 6.6:
            return blend(shin,thigh,(y-3.58)/.89)
        return blend(thigh,'hips',(y-6.57)/1.15)
    p=.72 if thick else .47
    rings([(.84,x,0,p,.63),(1.07,x,.06,p+.07,.72),(1.24,x,.014,p-.03,.55),
           (1.41,x,-.03,p+.02,.65),(2.65,x,-.06,p,.49 if not thick else .72),
           (3.66,s*.95,.13,p-.05,.49 if not thick else .68),
           (3.9,s*.94,.22,p+.03,.61),(4.13,s*.93,.24,p,.64),
           (4.38,s*.92,.17,p+.045,.62),(4.52,s*.91,.15,p-.008,.59),
           (5.78,s*.86,.06,.75 if thick else .67,.82),(6.9,s*.74,-.03,.82,.92),
           (7.52,s*.68,-.08,.7,.87)],pants,weight,8,True,.074 if thick else .022)
    if thick:
        box(s*1.56,5.69,.06,.27,1.04,1.1,pants,thigh)
        box(s*1.64,6.06,.07,.22,.25,1.14,charcoal,thigh)
        if idx in (4,7):
            box(s*1.76,6.05,.17,.03,.13,.32,ivory,thigh)
    if idx==6:
        rings([(5.01,s*.85,.13,.698,.702),(5.32,s*.85,.11,.73,.77)],ink,thigh)


def torso():
    def weight(p):
        return blend('hips','spine',(p[1]-7.8)/1.15)
    # A staggered waistband and dropped back on the jacket.
    rings([(6.5,0,-.025,1.27,.91),(7.17,0,-.075,1.57,.96),
           (7.83,0,-.018,1.42,.84),(8.23,0,0,1.29,.79)],pants,'hips',12)
    rings([(7.87,0,0,1.435,.89),(8.21,0,0,1.33,.84)],sole,'hips',12)
    box(0,8.04,.875,.48,.28,.09,alloy,'hips')
    if idx in (0,3,7):
        oval(0,10.62,-.69,1.33,1.15,.62,charcoal,'spine',12)
        oval(0,11.42,-.57,1.23,.62,.65,shirt,'spine',10)
        for s in (-1,1):
            cord((s*.37,11.43,.57),(s*.46,9.91,1.01),.043,alloy,'spine')
        cord((0,11.45,.68),(0,10.36,1.08),.035,alloy,'spine')
        cord((0,10.36,1.08),(0,7.63,.982),.035,alloy,weight)
    if idx in (1,2,5):
        for z in (-1,1):
            strand([(-1.25,11.34,.4*z),(-.5,10.17,z*1.08),(.81,9.26,z*.92),(1.47,8.71,z*.34)],.176,ink,'spine')
        box(-.05,10.02,-1.05,1.71,.91,.39,charcoal,'spine')
        box(-.05,10.18,-1.25,1.6,.062,.032,alloy,'spine')
        box(.55,10.12,-1.29,.09,.26,.09,alloy,'spine')
    if idx in (1,3,6):
        rings([(11.64,0,-.021,.469,.476),(11.78,0,-.012,.457,.47)],ink,'spine',16)
        box(0,11.73,-.51,.19,.111,.056,alloy,'spine')
    if idx in (2,4,6):
        for s in (-1,1):
            strand([(s*.47,11.64,-.17),(s*.59,11.39,.69),(0,10.61,1.09)],.045,alloy,'spine')
        box(0,10.48,1.08,.18,.32,.04,alloy,'spine')

def arms(s, tag, mixer=False):
    fore,hand='forearm'+tag,'hand'+tag
    long=idx in (0,3,7)
    def weight(p):
        return blend(hand,fore,(p[1]-6.355)/.402)
    # Club stamp and wristband.
    if s>0:
        rings([(6.49,s*2,.38,.29,.357),(6.67,s*2,.38,.31,.36)],
              vermilion if idx%3 else ivory,fore)
        box(s*2.293,6.59,.38,.06,.105,.15,ink,fore)
    elif not long:
        rings([(6.66,s*2,.37,.325,.388),(6.98,s*1.97,.34,.338,.41)],ink,fore)
    hands.fingers(anatomy,piece,s,tag,skin,weight,False,mixer)


def top(resident=False):
    name='top'+str(idx)
    vertices=anatomy[name]/2048.
    polygons=anatomy[name+'Faces']
    tone=anatomy[name+'Tone']/160.
    binding=anatomy[name+'Bind']
    cloth=(binding[:,3:4]>=127).astype(int)
    pigment=lambda c:np.array([c>>16,(c>>8)&255,c&255])
    face_color=(tone*(pigment(skin)*(1-cloth)+pigment(shirt)*cloth)).clip(0,255).astype(int)
    colors=(face_color@[65536,256,1]).tolist()
    # Fit a close crop to the actual shape of each dancer's cranium.
    for i,(x,y,z) in enumerate(vertices):
        if resident:
            side = abs(x)
            # A close fade, a slightly uneven hairline and dark stubble.
            texture = sin(48*y+27*z)*sin(21*x-113*z)
            line = 12.62+.59*z+.18*max(0,z-.46)-.23*side
            if y>12.2 and y>line+.025*texture and (z<.48 or y>13.01):
                length = max(0,min(1,(y-line)*5))
                vertices[i]+=[.065*x*length, (.075+.026*texture)*length, .059*z*length]
                colors[i]=0x211e21 if texture<.17 else 0x31282a
            elif .38<z and y>11.64:
                lip = 12.23-.48*side
                if y<11.967+.87*side and (side>.226 or y<12.046) or (side<.245 and lip<y<lip+.079):
                    colors[i]=0x493436 if texture>.17 else 0x37292a
                if 12.848-.19*side < y < 12.904-.13*side and .145<side<.49 and z>.72:
                    colors[i]=hair
            continue
        if z<.97 and y>12.86+.44*z-.25*abs(x) and (z<.4 or abs(x)>.52 or y>13.33):
            colors[i]=hair
        if idx==2 and z>.53 and 11.83<y<12.15+abs(x)*.25:
            colors[i]=hair
    bones={0:'hips',1:'spine',2:'head',6:'arm.L',7:'forearm.L',12:'arm.R',13:'forearm.R'}
    weights=[blend(bones[a],bones[b],n/255) for a,b,n,_ in binding]
    verts=vertices.tolist()
    seam={}
    cut=[]
    # Split the triangles along the hem and armholes, giving each side a
    # clean edge and exactly the same skinning as the other side.
    margins=binding[:,3].astype(int)-127
    def edge(a,b,fabric):
        i,j=sorted((a,b))
        key=(i,j,fabric)
        if key in seam:
            return seam[key]
        t=margins[i]/(margins[i]-margins[j])
        pos=vertices[i]*(1-t)+vertices[j]*t
        value=len(verts)
        seam[key]=value
        verts.append(pos)
        weights.append(weights[i if t<.5 else j])
        colors.append(ink if fabric else skin)
        return value
    for tri in polygons:
        signs=margins[tri]>=0
        if signs.all() or not signs.any():
            cut.append(tri)
            continue
        for fabric in [True,False]:
            poly=[]
            for k,b in enumerate(tri):
                if signs[k-1]!=signs[k]:
                    poly.append(edge(tri[k-1],b,fabric))
                if signs[k]==fabric:
                    poly.append(b)
            cut.extend([[poly[0],poly[j],poly[j+1]] for j in range(1,len(poly)-1)])
    piece(verts,cut,colors,tuple(weights))
    if resident:
        return
    for s in (-1,1):
        if idx in (1,3):
            cord((.679*s,12.39,.17),(.67*s,12.141,.163),.03,alloy,'head')
        elif idx in (4,6,7):
            hands.wire(piece,hands.loop(14,lambda a: (s*(.68+.107*cos(a)),12.292+.152*sin(a),.12)),
                       .019,alloy,'head',5)
        if idx in (1,5,6) and s<0:
            oval(-.092,12.44,1.086,.027,.027,.024,alloy,'head',6)
        if idx in (0,3,7):
            shade = 0x201D27 if idx in (0,7) else 0x18181D
            lens = .115 if idx in (0,3) else .183
            oval(.31*s,12.756,.94,.299,lens,.079,shade,'head',12)
            if s==1:
                box(0,12.811,.992,.188,.052,.04,ink,'head')
            hands.wire(piece,[(.567*s,12.817,.941),(.64*s,12.813,.594),
                              (.694*s,12.723,.171),(.674*s,12.622,.01)],.032,ink,'head')
            cord((.145*s,12.767+lens*.68,.987),(.43*s,12.766+lens*.76,.985),.011,0x645C68,'head',5)
    # Braids, a cap, a fade, tight curls, a bucket hat and a watch cap
    # keep the silhouettes distinct even on the opposite side of the room.
    if idx==0:
        rings([(13.039,0,.142,.721,.891),(13.17,0,.14,.771,.941),
               (13.695,0,.11,.656,.78),(13.878,0,.065,.279,.39)],ink,'head',18)
        oval(0,13.09,1.15,.776,.057,.562,charcoal,'head',17)
        box(0,13.416,.987,.247,.165,.058,ivory,'head')
        for s in (-1,1):
            hands.wire(piece,[(.461*s,13.044,.835),(.421*s,13.418,.797),
                              (.346*s,13.697,.763),(0,13.882,.39)],.012,charcoal,'head')
    elif idx in (1,6,7):
        rings([(12.77,0,-.339,.628,.44),(13.131,0,-.144,.675,.698),
               (13.43,0,.103,.58,.82),(13.61,0,.135,.52,.623),
               (13.79,0,.113,.163,.244)],hair,'head',17,True,.036)
        if idx!=7:
            oval(.061,13.633,-.607,.414,.404,.388,hair,'head',11)
        # Multiple tapered bundles instead of a solid cylinder.
        for k in range(14):
            a=2*pi*k/14
            x,d=sin(a),cos(a)
            if idx==7:
                path=[(.43*x,13.42,.321-.44*d),(.667*x,13.052,.101-.865*d),
                      (.694*x,12.44,.061-.845*d),(.767*x,11.91,-.056-1.024*d),
                      (.826*x,11.06+.34*sin(9*a),-.079-1.225*d)]
                if d<-.47: continue
            elif idx==1:
                path=[(.16*x,13.685,-.684+.112*d),(.259*x,13.265,-1.052+.236*d),
                      (.26*x,12.474,-1.172+.201*d),(.46*x,11.421,-1.276+.174*d),
                      (.149+.34*x,10.785+.45*sin(a*7+.87*k),-1.371+.257*d)]
            else:
                path=[(.439*x,13.55,.091-.493*d),(.556*x,13.426,.152-.739*d),
                      (.418*x,13.42,-.393-.412*d),(.206*x,13.692,-.56-.226*d),
                      (.266*x,13.776,-.67-.194*d)]
            hands.wire(piece,path,[.074,.136,.123,.093,.017],hair,'head',5)
        for s in (-1,1):
            for i in range(3):
                hands.wire(piece,[(s*.37,13.506,.652),(s*(.51+i*.044),13.1,.669),
                                  (s*.612,12.566,.571+i*.038),(s*(.636+i*.082),11.956+i*.198,.66)],
                          [.077,.059,.03,.004],hair,'head',5)
    elif idx==2:
        for i in range(11):
            a=.252*i+.21
            oval(.032*cos(i),12.938+.79*sin(a),.113+.779*cos(a),.15,.153,.177,hair,'head',7)
    elif idx==3:
        for k in range(40):
            a=k*2.39996
            r=.89*(1-(k/41)**2)**.5
            size=.256+.087*sin(k)
            oval(r*sin(a)*.917,12.943+k*.023+.06*sin(a*7),.051+r*cos(a),size,.29,size,hair,'head',6)
    elif idx==4:
        rings([(12.972,0,.14,.935,1.046),(13.032,0,.149,.998,1.178),
               (13.37,0,.154,.768,.916),(13.831,0,.15,.651,.781)],0x494D42,'head',16)
        rings([(13.325,0,.161,.796,.927),(13.37,0,.16,.778,.936)],charcoal,'head',16)
    elif idx==5:
        rings([(13.041,0,.127,.761,.951),(13.334,0,.11,.764,.97)],ink,'head',16,True,.032)
        rings([(13.281,0,.065,.714,.911),(13.704,0,.061,.686,.799),
               (13.943,0,-.226,.359,.414),(14.046,0,-.238,.073,.102)],charcoal,'head',15,True,.057)
        box(0,13.194,-.821,.318,.156,.064,ivory,'head')


def headphones():
    # Split sprung headband, swivels, aluminium rings and padded ear cups.
    for z in (-.26,.005):
        hands.wire(piece,[(1.096*cos(i*pi/26),12.78+1.24*sin(i*pi/26),z)
                         for i in range(27)],.078,ink,'head',8)
    for s in (-1,1):
        oval(.91*s,12.644,.034,.224,.552,.518,sole,'head',12)
        oval(1.08*s,12.644,.034,.153,.515,.476,alloy,'head',12)
        oval(1.17*s,12.644,.034,.124,.458,.412,ink,'head',12)
        oval(1.27*s,12.644,.034,.047,.211,.207,charcoal,'head',10)
        box(1.114*s,13.16,-.08,.157,.56,.317,charcoal,'head')
        cord((1.22*s,13.164,-.14),(1.22*s,13.164,.02),.043,ivory,'head')
        hands.wire(piece,hands.loop(24,lambda a: (s*1.263,12.644+.312*sin(a),.034+.276*cos(a))),
                   .018,0xa73729,'head',5)
        box(s*1.316,12.644,.034,.016,.04,.203,alloy,'head')


rig = skeleton()
mat = bpy.data.materials.new('Streetwear')
mat.use_nodes=True
vc=mat.node_tree.nodes.new('ShaderNodeVertexColor')
vc.layer_name='Paint'
mat.node_tree.links.new(vc.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
outfits=[
    (0x252328,0x36363f,0xC28967,0x251A17),
    (0x19171C,0x292930,0xC78960,0x341e18),
    (0x323339,0x1B1b20,0xA3684A,0x181617),
    (0x4D4B4C,0x181719,0x77412F,0x201c1a),
    (0x5D6065,0x303439,0xB07359,0x261919),
    (0x171719,0x454451,0xE2B492,0x231A13),
    (0x513138,0x141318,0xC88C6F,0xB99B6B),
    (0x1d1b23,0x4B4842,0x935A3D,0x261b1c),
]


def skinned_part(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    mesh.update()
    mesh.materials.append(mat)
    layer=mesh.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='CORNER')
    palette={}
    for poly,(paint,smooth) in zip(mesh.polygons,paints):
        poly.use_smooth=smooth
        for i,loop in enumerate(poly.loop_indices):
            c=paint[i] if isinstance(paint,tuple) else paint
            if c not in palette:
                palette[c]=tuple((v/255)**2.2 for v in (c >> 16, (c >> 8)&255, c & 255))+(1.,)
            layer.data[loop].color=palette[c]
    ob=bpy.data.objects.new(mesh.name,mesh)
    ob.parent=rig
    bpy.context.collection.objects.link(ob)
    for bone in rig.data.bones:
        ob.vertex_groups.new(name=bone.name)
    for index,binding in enumerate(groups):
        for name,value in ([(binding,1.)] if isinstance(binding,str) else binding):
            ob.vertex_groups[name].add([index],value,'REPLACE')
    skinning=ob.modifiers.new('Pose','ARMATURE')
    skinning.object=rig
    return ob


def contact_shade(mesh):
    # Bake short-range occlusion into one byte per vertex. Longer rays
    # would bake the arms onto the belt when the visitor starts moving.
    tree = BVHTree.FromPolygons(points, faces)
    samples = []
    for i in range(32):
        z = math.sqrt((i+.5)/32)
        r = math.sqrt(1-z*z)
        a = i*2.39996323
        samples.append(Vector((r*math.cos(a),r*math.sin(a),z)))
    shade = mesh.attributes.new('_shade','FLOAT','POINT')
    bare = [(c[0] if isinstance(c,tuple) else c)==skin for c,_ in paints]
    for v in mesh.vertices:
        p = v.co+.003*v.normal
        rot = v.normal.to_track_quat('Z','Y')
        cover = 0.
        shoulder = p.z>10.23 and abs(p.x)>.88
        for sample in samples:
            _,_,hit,length = tree.ray_cast(p,rot @ sample,.324)
            if length is not None:
                # The deltoid rolls over the upper chest. Don't bake a
                # dark seam into the skin where the two meet at rest.
                if shoulder and bare[hit]:
                    continue
                cover += 1-(length/.324)**.58
        shade.data[v.index].value = round(255*(1-min(.77,cover/30)))/255

    # Each halter strap is narrower than the spacing between skin
    # vertices. A single sample under a strap can darken an entire
    # triangle. Diffuse the contact shadow across the neckline in rest
    # space, keeping the clothing, jewellery and moving arms separate.
    collar = {i for face, is_skin in zip(faces,bare) if is_skin for i in face
              if groups[i] == 'spine' and points[i][2] > 10}
    tree = KDTree(len(collar))
    for i in collar:
        tree.insert(points[i],i)
    tree.balance()
    values = {i: shade.data[i].value for i in collar}
    for i in collar:
        total, weight = 0., 0.
        for _, j, distance in tree.find_range(points[i],.24):
            w = math.exp(-.5*(distance/.082)**2)
            total += w*values[j]
            weight += w
        shade.data[i].value = round(255*total/weight)/255


for idx,(shirt,pants,skin,hair) in enumerate(outfits):
    points,faces,groups,paints=[],[],[],[]
    torso()
    top()
    for s,tag in [(-1,'.L'),(1,'.R')]:
        legs(s,tag)
        arms(s,tag)
    ob=skinned_part('Dancer'+str(idx))
    # Keep one detailed model of each outfit. A second lightweight rigged
    # version takes over on the far side of the room.
    far=ob.copy()
    far.data=ob.data.copy()
    far.name='Distant'+str(idx)
    bpy.context.collection.objects.link(far)
    decimate=far.modifiers.new('Balcony distance','DECIMATE')
    decimate.ratio=.117
    far.modifiers.move(1,0)

points,faces,groups,paints=[],[],[],[]
idx=5
shirt,pants,skin,hair=0x1d1d21,0x27272c,0xcf9775,0x272123
torso()
top(resident=True)
for s,tag in [(-1,'.L'),(1,'.R')]:
    legs(s,tag)
    arms(s,tag,mixer=True)
skinned_part('Resident')
points,faces,groups,paints=[],[],[],[]
headphones()
skinned_part('Headphones')
points,faces,groups,paints=[],[],[],[]
hands.keys(piece,box,cord)
skinned_part('Keys')

points,faces,groups,paints=[],[],[],[]
skin=0xF5D4C1
outfit.dress(piece,rings,oval,box,blend,skin)
for s,tag in [(-1,'.L'),(1,'.R')]:
    hands.arm(anatomy,piece,oval,blend,s,tag,skin)
contact_shade(skinned_part('Visitor').data)

bpy.ops.export_scene.gltf(filepath=str(dest), export_apply=True, export_animations=False,
                         export_attributes=True,
                         export_vertex_color='ACTIVE', export_materials='EXPORT',
                         export_skins=True,export_influence_nb=2)
# In the editable file give each outfit its own armature and put the lineup
# next to each other. The runtime binds the same rig to every instance.
for i in range(10):
    individual=rig.copy()
    individual.data=rig.data.copy()
    bpy.context.collection.objects.link(individual)
    individual.location.x=(i-3.5)*6.8
    models=['Resident','Headphones'] if i==9 else ['Visitor'] if i==8 else ['Dancer'+str(i),'Distant'+str(i)]
    for name in models+(['Keys'] if i==4 else []):
        model=bpy.data.objects[name]
        model.modifiers['Pose'].object=individual
        model.parent=individual
        if name.startswith('Distant'):
            model.hide_render=True
            model.hide_set(True)
bpy.data.objects.remove(rig,do_unlink=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest.with_suffix('.blend')))
