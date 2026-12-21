"""Original clubgoers. Generate weighted meshes, armatures and distance models.

All the figures share a rest pose, facing +Z with +Y up, in hall units.
The browser poses the bones in one texture shared by all the instances.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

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
    for p in vertices:
        points.append(axis(p))
        groups.append(weight(p) if callable(weight) else weight)
    for face in polygons:
        faces.append(tuple(start+i for i in face))
        paints.append((color, smooth))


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
    # Neck, trapezius, collarbone and the neckline of the shirt.
    rings([(10.74,0,0,1.33,.82),(11.31,0,0,1.23,.69),(11.6,0,0,.56,.56),
           (12.27,0,.01,.46,.54)],skin,lambda p:blend('spine','head',(p[1]-11.5)/.65))
    layers=idx in (0,3,5,7)
    tank = idx in (1,2,6)
    w=1.62 if layers else 1.47
    base=7.51 if layers else 8.19
    if idx in (1,6):
        rings([(8.1,0,0,1.23,.81),(8.71,0,0,1.13,.77),(9.82,0,.04,1.32,.83)],skin,weight,12)
        base=9.18
    rings([(base,0,-.046,w*.96,.94),(base+.15,0,-.042,w,.98),(base+.43,0,.02,w*.94,.91),
           (9.74,0,.07,w*.93,.963),(10.39,0,.061,w,1.01),
           (11,0,0,w+.08,.89),(11.21,0,0,w-.05,.76),
           (11.54,0,0,.67,.62)],shirt,weight,12,True,.032 if layers else .017)
    if tank:
        for s in (-1,1):
            oval(s*1.32,11,.015,.583,.44,.64,skin,'spine')
            strand([(s*.86,10.55,.76),(s*1.05,11.45,.38),(s*1,11.46,-.34),(s*.91,10.61,-.77)],.16,shirt,'spine')
    rings([(11.43,0,0,.73,.71),(11.58,0,0,.68,.67)],ink,'spine')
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
        rings([(11.71,0,0,.56,.57),(11.92,0,0,.54,.56)],ink,'spine')
        box(0,11.73,-.58,.22,.16,.09,alloy,'spine')
    if idx in (2,4,6):
        for s in (-1,1):
            strand([(s*.47,11.64,-.17),(s*.59,11.39,.69),(0,10.61,1.09)],.045,alloy,'spine')
        box(0,10.48,1.08,.18,.32,.04,alloy,'spine')

def arms(s, tag):
    upper, fore, hand = 'arm'+tag,'forearm'+tag,'hand'+tag
    long = idx in (0,3,7)
    def weight(p):
        y = p[1]
        if y < 7:
            return blend(hand,fore,(y-6.32)/.44)
        if y < 10:
            return blend(fore,upper,(y-8.28)/.66)
        return upper
    if not long:
        rings([(6.39,s*2,.4,.24,.31),(6.94,s*1.98,.32,.28,.35),
               (7.94,s*1.91,.145,.38,.42),(8.44,s*1.89,.082,.32,.39),
               (8.61,s*1.88,.12,.36,.38),(8.91,s*1.86,.13,.35,.4),
               (9.74,s*1.75,.115,.47,.52),(10.25,s*1.69,0,.465,.49),
               (10.91,s*1.56,0,.539,.613),(11.25,s*1.55,0,.45,.48),
               (11.41,s*1.49,0,.239,.31)],skin,weight,9)
        if idx in (2,4,6) and s>0:
            for y in (9.36,9.58):
                rings([(y,s*1.79,.132,.468,.501),(y+.105,s*1.78,.13,.489,.51)],0x241e24,upper)
    if long or idx in (4,5):
        cuff=6.7 if long else 9.38
        low = [(6.6,s*2,.4,.344,.39),(6.97,s*2,.35,.365,.41),(7.13,s*2,.32,.54,.56),
               (7.36,s*1.98,.3,.49,.5),(7.67,s*1.94,.18,.61,.62),
               (8.38,s*1.88,.08,.56,.63),(8.64,s*1.88,.12,.61,.62),
               (8.92,s*1.84,.12,.54,.57)] if long else []
        rings(low+[(max(cuff,9.3),s*1.83,.08,.63,.66),(9.57,s*1.78,.09,.63,.69),
               (10.37,s*1.69,0,.65,.71),(10.86,s*1.59,0,.664,.79),
               (11.26,s*1.49,0,.59,.69),(11.5,s*1.42,0,.32,.46)],shirt,weight,8,True,.06)
    # Club stamp, wristband, knuckles and a curved thumb.
    if s>0:
        rings([(6.49,s*2,.38,.29,.357),(6.67,s*2,.38,.31,.36)],
              vermilion if idx%3 else ivory,fore)
        box(s*2.293,6.59,.38,.06,.105,.15,ink,fore)
    elif not long:
        rings([(6.66,s*2,.37,.325,.388),(6.98,s*1.97,.34,.338,.41)],ink,fore)
    rings([(5.83,s*1.975,.48,.176,.35),(6.04,s*2,.46,.209,.435),
           (6.28,s*2,.434,.192,.376),(6.58,s*2,.37,.209,.29)],skin,hand,8)
    for k in range(4):
        z=.245+.157*k
        bottom=5.29+(.09 if k==0 else .03*abs(k-2))
        bend=.29 if idx in (0,2,4) else .18
        rings([(bottom,s*(2-bend),z,.078,.073),(5.62,s*(2-bend*.38),z,.11,.095),
               (5.99,s*2,z,.135,.11)],skin,hand,5)
    cord((1.91*s,6.29,.68),(1.691*s,5.88,.84),.122,skin,hand,7)


def detail(path, color):
    # Taper the ends of the brows, closed eyelids and lips to a point.
    vertices = [(x,y+sign*h,z) for x,y,z,h in sorted(path) for sign in (-1,1)]
    piece(vertices,[(i,i+2,i+3,i+1) for i in range(0,len(vertices)-2,2)],color,'head')


def head():
    jaw = .047 if idx in (0,2,5,7) else -.041
    cheek = .016*sin(idx*1.6)
    rings([(11.86,0,.34,.305+jaw,.435),(12.04,0,.23,.553+jaw,.63),(12.21,0,.17,.62+jaw,.734),
           (12.39,0,.14,.669+cheek,.769),(12.61,0,.085,.735+cheek,.844),
           (12.71,0,.064,.745,.842),(12.83,0,.032,.729,.842),
           (13.01,0,.054,.768,.895),(13.37,0,.027,.75,.849),
           (13.74,0,0,.596,.704),(13.92,0,0,.296,.44)],skin,'head',16)
    rings([(12.401,0,.921,.116,.094),(12.471,0,.98,.145,.131),(12.542,0,1.012,.113,.139),
           (12.771,0,.913,.081,.099),(12.963,0,.861,.097,.097)],skin,'head',8)
    lip = 0x7C4238 if idx in (1,4,6) else 0x663B33
    detail([(-.226,12.267,.866,.003),(-.138,12.26,.905,.036),(-.06,12.26,.927,.046),
            (0,12.25,.931,.039),(.06,12.26,.927,.046),(.138,12.263,.905,.036),
            (.226,12.278,.868,.004)],lip)
    detail([(-.2,12.262,.887,.002),(-.12,12.262,.919,.008),(0,12.249,.937,.013),
            (.12,12.263,.919,.008),(.2,12.272,.887,.002)],0x361d1e)
    for s in (-1,1):
        oval(s*.737,12.53,.022,.128,.26,.159,skin,'head',6)
        if idx in (1,3):
            cord((.817*s,12.433,.09),(.861*s,12.103,.113),.052,alloy,'head')
        elif idx in (4,6):
            strand([(s*(.78+.149*cos(i*pi/6)),12.231+.187*sin(i*pi/6),.077)
                    for i in range(13)],.024,alloy,'head',4)
        if idx in (1,5,6) and s<0:
            oval(-.106,12.476,1.068,.04,.034,.036,alloy,'head',5)
        if idx in (0,2,3,5,7):
            shade = 0x201D27 if idx in (0,7) else 0x18181D
            lens = .145 if idx in (0,3) else .212
            oval(.364*s,12.779,.848,.395,lens,.143,shade,'head',10)
            box(0,12.82,.947,.29,.083,.074,ink,'head')
            cord((.666*s,12.88,.82),(.78*s,12.69,.048),.057,ink,'head')
            cord((.158*s,12.779+lens*.68,.935),(.503*s,12.779+lens*.74,.933),.018,0x746B73,'head',4)
        else:
            detail([(s*.137,12.931,.942,.014),(s*.23,12.949,.923,.044),
                    (s*.392,12.99,.858,.043),(s*.512,12.996,.77,.027),
                    (s*.597,12.953,.66,.004)],0x2F1E18)
            detail([(s*.147,12.746,.895,.005),(s*.232,12.717,.871,.018),
                    (s*.371,12.714,.812,.022),(s*.477,12.75,.728,.019),
                    (s*.553,12.8,.622,.005)],0x281918)
    # Distinct outlines read in silhouette, including under the balcony.
    rings([(12.91,0,-.214,.774,.76),(13.34,0,.013,.828,.99),
           (13.77,0,-.01,.724,.858),(14.03,0,-.079,.309,.45)],hair,'head',11,True,.083)
    oval(0,12.932,-.447,.722,.921,.535,hair,'head',10)
    if idx==0:
        rings([(13.03,0,0,.87,.99),(13.35,0,0,.88,1.01),
               (13.88,0,-.057,.787,.883),(14.06,0,-.12,.41,.42)],ink,'head',12)
        oval(0,13.096,1.14,.91,.078,.663,charcoal,'head',12)
        box(0,13.42,.959,.264,.17,.058,ivory,'head')
    elif idx in (1,6):
        oval(0,13.97,-.66,.47,.55,.49,hair,'head',10)
        if idx==1:
            rings([(10.84,0,-1.23,.131,.12),(11.85,.04,-1.06,.431,.421),
                   (13.34,0,-1.077,.292,.378),(13.96,0,-.84,.381,.36)],hair,'head',9,True,.09)
        else:
            for s in (-1,1):
                strand([(s*.48,13.72,.38),(s*.71,12.75,.62),(s*.81,11.76,.53)],.09,hair,'head')
    elif idx==2:
        for i in range(6):
            oval(0,13.42+.69*sin(i*.571),.614-i*.32,.23,.37,.31,hair,'head',7)
        rings([(11.77,0,.422,.35,.399),(11.993,0,.259,.568,.642),(12.23,0,.204,.688,.66)],hair,'head',9)
    elif idx==3:
        for k in range(13):
            a=k*2*pi/13
            oval(.74*sin(a),13.56+.21*cos(a*7),.76*cos(a),.489,.48,.471,hair,'head',7)
    elif idx==4:
        rings([(12.79,0,0,.83,.94),(12.89,0,0,1.09,1.21),
               (13.46,0,.018,.89,.97),(14.016,0,0,.781,.827)],0x656857,'head',10,False)
    elif idx==5:
        rings([(13.07,0,.04,.875,.977),(13.412,0,0,.896,1.021)],charcoal,'head',12)
        rings([(13.391,0,0,.834,.94),(13.877,0,-.097,.803,.87),(14.33,0,-.26,.421,.49)],ink,'head')
        box(0,13.251,-.976,.36,.192,.08,ivory,'head')
    elif idx==7:
        for k in range(-4,5):
            a=k*.488
            x,d=.83*sin(a),-.91*cos(a)
            strand([(x*.66,13.73,d*.27),(x,12.94,d),(x*.95,11.19+.44*sin(5*a),1.2*d)],.209,hair,'head',7)


def headphones():
    # Split sprung headband, swivels, aluminium rings and padded ear cups.
    for z in (-.26,.005):
        strand([(1.102*cos(i*pi/20),12.78+1.67*sin(i*pi/20),z)
                for i in range(21)],.092,ink,'head',7)
    for s in (-1,1):
        oval(.91*s,12.644,.034,.224,.552,.518,sole,'head',12)
        oval(1.08*s,12.644,.034,.153,.515,.476,alloy,'head',12)
        oval(1.17*s,12.644,.034,.124,.458,.412,ink,'head',12)
        oval(1.27*s,12.644,.034,.047,.211,.207,charcoal,'head',10)
        box(1.114*s,13.16,-.08,.157,.56,.317,charcoal,'head')
        cord((1.22*s,13.164,-.14),(1.22*s,13.164,.02),.043,ivory,'head')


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
    for poly,(paint,smooth) in zip(mesh.polygons,paints):
        poly.use_smooth=smooth
        color=[(v/255)**2.2 for v in (paint >> 16, (paint >> 8)&255, paint & 255)]
        for loop in poly.loop_indices:
            layer.data[loop].color=(*color,1)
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


for idx,(shirt,pants,skin,hair) in enumerate(outfits):
    points,faces,groups,paints=[],[],[],[]
    torso()
    head()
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
    decimate.ratio=.26
    far.modifiers.move(1,0)

points,faces,groups,paints=[],[],[],[]
headphones()
skinned_part('Headphones')

bpy.ops.export_scene.gltf(filepath=str(dest), export_apply=True, export_animations=False,
                         export_vertex_color='ACTIVE', export_materials='EXPORT',
                         export_skins=True,export_influence_nb=2)
# In the editable file give each outfit its own armature and put the lineup
# next to each other. The runtime binds the same rig to every instance.
for i in range(8):
    ob=bpy.data.objects['Dancer'+str(i)]
    individual=rig.copy()
    individual.data=rig.data.copy()
    bpy.context.collection.objects.link(individual)
    individual.location.x=(i-3.5)*6.8
    for name in ['Dancer'+str(i),'Distant'+str(i)]+(['Headphones'] if i==5 else []):
        model=bpy.data.objects[name]
        model.modifiers['Pose'].object=individual
        model.parent=individual
        if name.startswith('Distant'):
            model.hide_render=True
            model.hide_set(True)
bpy.data.objects.remove(rig,do_unlink=True)
bpy.ops.wm.save_as_mainfile(filepath=str(dest.with_suffix('.blend')))
