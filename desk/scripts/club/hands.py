"""Close-up hands, jewellery and the lighter-weight crowd hands.
Hand space is (towards thumb, towards fingertips, towards back of hand).
"""
from math import cos, sin, pi, atan2
import random

import numpy as np
from mathutils import Vector

silver=0xE2E6EF
patina=0x777B82
varnish=0x15141B


def loop(count, point):
    return [point(i*2*pi/count) for i in range(count+1)]


def wire(piece, path, width, material, bone, sides=6):
    pts=[Vector(p) for p in path]
    closed=(pts[0]-pts[-1]).length<1e-5
    cross=None
    vertices, faces=[],[]
    for k,p in enumerate(pts):
        a=pts[k-1] if k else (pts[-2] if closed else p)
        b=pts[k+1] if k<len(pts)-1 else (pts[1] if closed else p)
        t=(b-a).normalized()
        cross=(t.orthogonal() if cross is None else cross-t*cross.dot(t)).normalized()
        normal=t.cross(cross)
        radius=width[k] if isinstance(width,list) else width
        for j in range(sides):
            angle=2*pi*j/sides
            vertices.append(p+radius*(cross*cos(angle)+normal*sin(angle)))
            if k:
                prev=(k-1)*sides+j
                adjacent=(k-1)*sides+(j+1)%sides
                faces.append((prev,adjacent,adjacent+sides,prev+sides))
    if not closed:
        faces.extend([tuple(reversed(range(sides))),tuple(range(len(vertices)-sides,len(vertices)))])
    piece(vertices,faces,material,bone)


def blend_wrist(s, u,v,w):
    # Widen the cuff to meet the forearm, then fade to the hand mesh
    # before the base of the thumb. No hard cut between the wrist bones.
    t=max(0.,min(1.,(.14-v)/.34))
    a=atan2((u+.024)*.85,w+.022)
    x=2+w
    z=.38+u
    x+=t*(2+.192*cos(a)+.045*v-x)
    z+=t*(.38+.236*sin(a)+.106*v-z)
    return (s*x,6.52-v,z)


def close_cuff(points,s,indices):
    # The resident has the full hand and a separate forearm. Match the
    # twenty vertices on each open boundary before the wrist is bent.
    def angle(i):
        x,y,z=points[i]
        return atan2((z-.351)*.821,x*s-1.989)
    assert len(indices)==20
    for k,i in enumerate(sorted(indices,key=angle)):
        a=(k+.55)*pi/10-pi
        points[i]=(s*(1.988+.202*cos(a)),6.747,.354+.234*sin(a))


def fingers(anatomy, piece, s, tag, skin, weight, player, mixer=False):
    name='handR' if player or mixer else 'handR_lod'
    v=anatomy[name]*.0001
    f=anatomy[name+'Faces']
    if s>0:
        f=f[:,::-1]
    if player:
        # Keep some of the nail visible through worn black polish.
        rng=random.Random(23*s)
        polish=(anatomy[name+'Rough']<164) & (v[:,1]>.62)
        paint=[varnish if n and rng.random()>.108 else skin for n in polish]
        # Relax the resting finger curl so the chipped nails catch light
        # when the hand opens. The knuckles stay inside the fitted rings.
        extension=np.maximum(v[:,1]-1.,0.)
        v[:,2]+=extension**2*.53
        v[:,1]+=extension**2*.12
    else:
        paint=skin
        # Rotate the phalanges around their hinge lines. Shortening an
        # entire digit by its local bend angle also flattens the fingertip.
        for point in v:
            u,reach,back=point
            grip=min(1.,max(0.,(.143-u)*9))
            if mixer:
                reach*=.93
                curl=.23+.66*grip
            else:
                curl=.53+.13*s+.18*grip
            for joint,portion in [(1.15,.42),(.91,.58)]:
                t=min(1.,max(0.,.5+(reach-joint)*6.7))
                angle=t*t*(3-2*t)*curl*portion
                x,y=reach-joint,back+.096
                reach=joint+x*cos(angle)+y*sin(angle)
                back=-.096-x*sin(angle)+y*cos(angle)
            point[1],point[2]=reach,back
    points = [blend_wrist(s,*p) for p in v]
    if mixer:
        edges={(i,j) for a,b,c in f for i,j in ((a,b),(b,c),(c,a))}
        close_cuff(points,s,[a for a,b in edges if (b,a) not in edges])
    if player:
        return points, list(f), paint
    piece(points,f,paint,weight)


def hooked_chain(piece,bone):
    # Unroll the oval wrist into link coordinates. u travels around the
    # wrist, v towards the elbow. Both tips taper away from the silver spine.
    def at(u,v,h):
        a=2*pi*(u+.17)/10
        y=6.89+.16*v+.012*sin(a)
        return (1.982-.05*(y-6.89)+(.22+h)*cos(a), y,
                .344-.12*(y-6.89)+(.258+h)*sin(a))
    wire(piece,[at(i/6,.066,.002) for i in range(61)],.015,0x15141B,bone,8)
    for k in range(10):
        def edge(path,metal=silver):
            wire(piece,[at(k+u,v,h) for u,v,h,_ in path],[r for _,_,_,r in path],metal,bone,8)
        # A low, dark return threads through the neighbouring link.
        edge([(-.27,-.03,.026,.008),(-.32,.06,.021,.011),(-.25,.148,.019,.011),
              (.42,.16,.017,.011),(.72,.1,.02,.012),(.85,.01,.023,.009)],patina)
        # Polished paired rails split around a swept-back thorn.
        edge([(-.24,.006,.02,.007),(-.19,-.068,.036,.012),(.06,-.107,.046,.013),
              (.51,-.14,.043,.012),(.74,-.104,.038,.012),(.91,-.016,.031,.011),
              (1.02,.054,.023,.009)])
        edge([(.016,-.097,.042,.008),(.22,-.16,.041,.016),(.33,-.286,.035,.017),
              (.42,-.418,.03,.012),(.52,-.485,.029,.003)])
        edge([(-.13,.089,.033,.009),(-.043,.012,.05,.011),(.23,-.025,.054,.011),
              (.54,-.046,.05,.012),(.684,.009,.047,.014),(.745,.123,.048,.015),
              (.727,.253,.043,.014),(.57,.423,.034,.007)])
        # Chamfer a flared hook. The two scooped edges leave a visible
        # opening under each link and give the stage lights a narrow rim.
        profiles=[(.49,.50,.53),(.59,.392,.496),(.684,.205,.474),(.74,.041,.45),
                  (.805,.029,.438),(.91,.172,.424),(1.05,.247,.397),
                  (1.20,.289,.355),(1.31,.298,.314)]
        vertices,faces=[],[]
        bevel=[(0,.026),(.03,.041),(.15,.049),(.55,.051),(.89,.046),
               (1,.037),(.97,.025),(.55,.021)]
        for i,(u,low,high) in enumerate(profiles):
            for j,(f,h) in enumerate(bevel):
                vertices.append(at(k+u,low+(high-low)*f,h-.012*abs(u-.79)))
                if i:
                    a=(i-1)*8+j
                    b=(i-1)*8+(j+1)%8
                    faces.append((a,b,b+8,a+8))
        end=len(vertices)
        faces.extend([tuple(reversed(range(8))),tuple(range(end-8,end))])
        piece(vertices,faces,silver,bone)


def jewellery(piece,oval,s,tag):
    fore='forearm'+tag
    hand='hand'+tag
    def wrap(p,radius,point,metal=silver,tube=.011,count=24):
        u,v,w=p
        def at(a):
            run,h=point(a)
            return blend_wrist(s,u+radius*cos(a),v+run,w+radius*sin(a)+h)
        wire(piece,loop(count,at),tube,metal,hand)

    if s>0:
        hooked_chain(piece,fore)
        # Left index band with a recessed centre and a pair of rolled edges.
        for y,r,tone,d in [(-.019,.10,silver,.011),(0,.098,patina,.014),(.019,.10,silver,.011)]:
            wrap((.391+.18*y,.917+y,-.106-.16*y),r,lambda a:(-.018*cos(a),0),tone,d,32)
        # A narrower twisted band on the middle finger.
        for side in (-1,1):
            wrap((.175,.881,-.073),.106,lambda a:(side*.013*sin(4*a),side*.004*cos(4*a)),
                 silver,.0105,40)
        return

    def rim(a):
        return (s*(1.979+.231*cos(a)),6.87+.03*sin(a),.34+.272*sin(a))
    wire(piece,loop(48,rim),.011,patina,fore)
    for k in range(-6,7):
        oval(*rim(2*pi*k/16),.037,.037,.037,silver,fore,11)
    # The hollow clasp lies against the pulse side.
    wire(piece,loop(24,lambda a: (-1.747+.018*cos(2*a),6.87+.034*sin(a),.333+.096*cos(a))),
         .021,silver,fore,9)

    # Narrow wave on the ring finger.
    wrap((-.053,.886,-.063),.095,lambda a:(.017*sin(3*a),0),tube=.014)
    # Staggered links around the middle finger.
    for j in range(10):
        def link(t):
            a=2*pi*j/10+.328*cos(t)
            v=.897+.024*sin(t)+.019*cos(t)
            return blend_wrist(s,.18+.107*cos(a),v,-.077+.109*sin(a))
        wire(piece,loop(10,link),.0095,silver,hand)
    # Paired arches and a raised spear on the right index finger.
    for h in (0,.047):
        wrap((.376+.16*h,.865+h,-.096-.18*h),.099,lambda a:(.007*cos(a*3),0))
    def crest(path,width):
        wire(piece,[blend_wrist(s,.377+x+y*.167,.865+y,.008+z-y*.195) for x,y,z in path],
             width,silver,hand,8)
    for side in (-1,1):
        crest([(side*.093,.012,-.066),(side*.087,.077,-.029),
               (side*.055,.154,.007),(0,.243,.023)],[.01,.012,.013,.008])
        crest([(side*.092,.002,-.059),(side*.063,.024,-.009),
               (side*.026,.028,.002),(0,.006,.014)],.009)
        crest([(side*.07,.079,-.008),(side*.046,.119,.021),(0,.086,.036)],[.004,.012,.016])
    crest([(0,.021,.029),(0,.099,.034),(0,.176,.02)],[.005,.023,.004])


def arm(anatomy,piece,oval,blend,s,tag,skin):
    upper,fore,hand='arm'+tag,'forearm'+tag,'hand'+tag
    def weight(p):
        y=p[1]
        if y<7:
            return blend(hand,fore,(y-6.355)/.402)
        if y>10.63:
            return blend(upper,'spine',min(.55,(y-10.63)*.71))
        return blend(fore,upper,(y-8.34)/.65)
    # Use the open loop of the hand as the first cross-section of the
    # arm. This way both sides of the wrist have the same positions,
    # normals and weights at any angle of flexion.
    points, faces, paint = fingers(anatomy,piece,s,tag,skin,weight,True)
    edges = {(i,j) for a,b,c in faces for i,j in ((a,b),(b,c),(c,a))}
    def angle(i):
        x,y,z = points[i]
        return atan2((z-.351)*.821,x-s*1.989)
    prev = sorted([a for a,b in edges if (b,a) not in edges],key=angle)
    sides = len(prev)
    angles = [angle(i) for i in prev]
    for i,a in zip(prev,angles):
        points[i] = (s*1.989+.197*cos(a),6.743,.351+.239*sin(a))
    for y,x,z,w,d in [
           (6.809,s*1.986,.35,.203,.242),(6.927,s*1.98,.342,.206,.244),
           (7.12,s*1.967,.308,.231,.262),(7.37,s*1.951,.269,.268,.298),
           (7.66,s*1.937,.228,.319,.347),(7.96,s*1.913,.17,.371,.401),
           (8.202,s*1.897,.132,.376,.409),(8.405,s*1.891,.105,.353,.373),
           (8.601,s*1.88,.085,.338,.357),(8.77,s*1.87,.106,.346,.368),
           (9.17,s*1.829,.105,.371,.425),(9.71,s*1.76,.112,.44,.487),
           (10.08,s*1.72,.05,.454,.494),(10.47,s*1.65,.01,.46,.51),
           (10.71,s*1.615,.014,.493,.553),(10.917,s*1.575,.007,.5,.572),
           (11.097,s*1.549,0,.48,.532),(11.237,s*1.525,-.012,.428,.451),
           (11.316,s*1.503,-.02,.36,.376),(11.365,s*1.485,-.024,.282,.299),
           (11.396,s*1.458,-.026,.19,.207),(11.412,s*1.433,-.03,.076,.094)]:
        row = list(range(len(points),len(points)+sides))
        points.extend((x+w*cos(a),y,z+d*sin(a)) for a in angles)
        paint.extend([skin]*sides)
        for i in range(sides):
            faces.append((prev[i-1],row[i-1],row[i],prev[i]))
        prev = row
    faces.append(tuple(reversed(prev)))
    piece(points,faces,paint,weight)
    jewellery(piece,oval,s,tag)


def keys(piece,box,cord):
    # Small keyring and a single metal blade in the right hand.
    bone='hand.L'
    wire(piece,loop(20,lambda a: (-1.69,5.851+.15*cos(a),.728+.15*sin(a))),
         .014,patina,bone,5)
    box(-1.69,5.705,.755,.062,.225,.188,silver,bone)
    box(-1.693,5.48,.78,.045,.36,.069,silver,bone)
    for y in (5.354,5.422,5.49):
        box(-1.69,y,.814,.042,.034,.056,silver,bone)
    cord((-1.728,5.317,.764),(-1.728,5.39,.764),.028,0xEADFD3,bone)
