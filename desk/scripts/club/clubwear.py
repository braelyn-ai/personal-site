"""Pattern pieces for the floor, galleries and side rooms. Units are 1/8 m.

Retain the shoulder and elbow weights from the fitted bodies, including
where a cut edge crosses between joints. Add the hardware in rest space.
The distant versions share the same patterns and dye channels.
"""
from math import ceil, cos, sin, pi, hypot
from typing import NamedTuple

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

from hands import wire, loop


class Dye(int):
    # The low RGB bytes still preview in Blender. The separate scalar is
    # read by the club shader for thread, leather and metal highlights.
    def __new__(cls, colour, finish):
        value = super().__new__(cls, colour)
        value.finish = finish
        return value


# Finish numbers match dancer.vert. Bare surfaces have finish zero.
jersey, lacquer, metal, net, braid, trim, hair = range(1,8)
black = Dye(0x17151c, lacquer)
webbing = Dye(0x292731, braid)
nickel = Dye(0xa6a5af, metal)
lead = Dye(0x656772, metal)
pipe = Dye(0x968e87, trim)
rubber = 0x100f14


class Look(NamedTuple):
    body: int
    top: int
    lower: int
    skin: int
    locks: int
    cut: str


looks = [
    Look(0,0x282731,0x40404b,0xc28967,0x251a17,'parachute'),   # Zip bomber
    Look(1,0x211920,0x222029,0xd19378,0x311a1c,'hotpants'),    # Racer and long pony
    Look(2,0x36343c,0x1e1e26,0x9b6248,0x181617,'utility'),     # Taped singlet
    Look(3,0x5b404a,0x23222a,0x874732,0x201c1a,'flare'),       # Cropped track jacket
    Look(4,0x817e79,0x303439,0xb07359,0x261919,'cargo'),       # Printed tee
    Look(5,0x1d1b20,0x4e5053,0xe2b492,0x231a13,'taper'),       # Sling bag
    Look(6,0x642536,0x231f29,0xd19274,0xcaa776,'pleats'),      # Lace-up
    Look(7,0x202129,0x524c44,0x935a3d,0x261b1c,'utility'),     # Long twists, nylon vest
    Look(6,0x191922,0x282730,0xb4785e,0x211921,'chaps'),       # Twin buns
    Look(1,0xb8aead,0x292735,0xad6b4e,0x18171b,'pleats'),      # One shoulder
    Look(2,0x1b171b,0x24212a,0xd9a286,0xafa69b,'straight'),     # Double harness
    Look(4,0x342b39,0x333139,0xd5a07a,0x582128,'parachute'),   # Mesh sleeves
    Look(6,0x2e2632,0x201f24,0x965742,0x271720,'hotpants'),    # Bolero
    Look(5,0x50464a,0x2b2a34,0xbc8068,0x1d1619,'cargo'),       # Cutoff tee
    Look(1,0x58222f,0x201d23,0xe2af92,0x210f16,'wrap'),        # Asymmetric wrap
    Look(6,0x302b38,0x56545b,0x975938,0x231925,'flare'),       # Motocross
]


def cut_top(idx, vertices, binding, polygons):
    """Continuous signed distance to the edges of the top and sleeves."""
    x,y,z = vertices.T
    radius = abs(x)
    a,b,w,_ = binding.T
    upper = np.isin(a,[6,7,12,13])*(1.-w/255.) + np.isin(b,[6,7,12,13])*(w/255.)
    arm = upper>.49
    torso = 1.-upper
    # Take in the waist so the shirt tucks into the belt. The join at the
    # waist stays covered when the chest and the pelvis turn independently.
    tuck = np.clip((8.58-y)/.72,0,1)*torso
    vertices[:,0] *= 1-.22*tuck
    vertices[:,2] *= 1-.31*tuck
    if idx in (1,6,8,9,12,14,15):
        # Contour the fitted tops under the ribs. Keep the hip joint fixed.
        tuck = np.exp(-((y-9.17)/.54)**2)*torso
        vertices[:,0] *= 1-.105*tuck
        vertices[:,2] *= 1-.178*tuck
    if idx in (3,11,13):
        fit = np.exp(-((y-8.8)/.97)**2)*torso
        vertices[:,0] *= 1-.23*fit
        vertices[:,2] *= 1-.24*fit
    # Relax the baked-in folds of the loose tees under the fitted cuts.
    # Keep seams, elbows, shoulders and facial features in their original pose.
    if idx in (3,9,11,13):
        amount = .49*np.clip(9.98-y,0,1)*np.clip(y-7.64,0,1)*torso
        if idx==9:
            amount = .4*np.clip(11.25-y,0,1)*np.clip(y-7.64,0,1)*torso
        i = polygons.ravel()
        j = np.roll(polygons,-1,axis=1).ravel()
        count = np.maximum(1,np.bincount(i,minlength=len(x)))
        for _ in range(7):
            for co in (x,z):
                co += amount*(np.bincount(i,weights=co[j],minlength=len(x))/count-co)
    # A continuous armhole avoids specks of material beyond the shoulder.
    collar = 11.30+.24*radius-y
    crop = lambda hem: np.minimum(collar, np.maximum(y-hem,(upper-.32)*2.))
    if idx in (0,7):
        line = collar
    elif idx in (4,5):
        line = np.minimum(collar,np.maximum(.43-upper,y-(9.16 if idx==4 else 9.56)))
    elif idx in (3,12):
        line = crop(9.16+.1*x if idx==3 else 9.34-.18*radius)
    elif idx in (11,13,15):
        line = np.minimum(crop({11:9.34,13:8.14,15:9.24}[idx]),
                          np.maximum(.44-upper,y-(9.98 if idx==11 else 9.51)))
    else:
        # The straps taper on their way from the rib band to the shoulder.
        band = 10.77+.09*radius-y
        if idx in (1,2):
            band = 11.34+.12*radius-y
            straps = 1.07-.43*(y-10.69)-radius
        elif idx==9:
            band = 11.09-.51*x-y
            straps = .0-x
        elif idx==8:
            band = np.where(z>0,11.38-y,9.86-y)
            straps = np.where(z>0,.93-.69*(y-10.51)-radius,-1.)
        else:
            straps = (.117 if idx==6 else .203)-abs(radius-(.91-.17*(y-10.62)))
            if idx==10:
                # Fitted armholes below the leather shoulder straps.
                band = 10.823-.21*radius-y
                straps = .221-abs(radius-.785)
        line = np.minimum(.392-upper,np.maximum(np.minimum(collar,straps),np.minimum(collar,band)))
        if idx in (1,8):
            line = np.minimum(line,1.21-.48*(y-10.54)-radius)
        if idx not in (2,10):
            hem = (9.31+.14*x if idx==9 else 9.20-.16*np.cos(x*2) if idx==6 else
                   9.19+.23*x if idx==14 else 9.28)
            line = np.minimum(line,y-hem)
    # Don't colour the neck or face where a strap continues into the hair.
    line = np.minimum(line,11.57-y)
    return np.where(abs(line)<.001,.001,line), arm


def body_colours(idx, vertices, painted, fabric, arm):
    """Preserve the baked folds and the fitted face's pigment."""
    col = looks[idx]
    dye = []
    for (x,y,z), c, cloth, sleeve in zip(vertices, painted, fabric, arm):
        if cloth:
            finish = lacquer if idx in (1,6,8,10,14) else jersey
            if idx in (0,3,7,15) and sleeve and abs(y-9.72-.23*z)<.24:
                c, finish = (0xb4a69e if idx in (3,15) else 0x787581), trim
            if idx==12 and sleeve:
                c,finish = (col.skin,net) if y<10.801 else (0x19171c, lacquer)
            c = Dye(c,finish)
        elif sleeve and ((idx==1 and x<0) or idx in (8,11,14)) and y<10.28:
            c = Dye(c,net)
        elif sleeve and ((idx==9 and x>0) or idx==6) and y<8.48:
            c = black
        elif y<8.08 and not sleeve:
            c = col.lower
        elif idx in (3,11,13) and y<9.56 and not sleeve:
            c = col.skin
        dye.append(c)
    return dye


def ring(geo, center, width, height, radius, colour, bind, count=10):
    x,y,z = center
    wire(geo.piece,loop(count,lambda a: (x+width*cos(a),y+height*sin(a),z)),radius,colour,bind,4)


def waist(geo, idx):
    cut = looks[idx].cut
    skirt = cut in ('pleats','wrap')
    sleek = cut in ('chaps','hotpants','pleats','wrap','flare')
    belt = 'hips'
    lower = Dye(looks[idx].lower, lacquer if sleek else braid)
    geo.rings([(6.33,0,-.013,.42,.49),(6.67,0,-.035,1.428,.821),(6.93,0,-.032,1.528,.968),
               (7.4,0,-.052,1.516,.938),(7.98,0,-.024,1.35,.848),
               (8.18,0,0,1.255,.776)], lower,belt,16)
    if not skirt:
        wire(geo.piece,[(0,7.815,.885),(0,7.345,.916),(0,6.937,.959),(0,6.727,.84)],
             .023,webbing,belt,4)
        for s in (-1,1):
            wire(geo.piece,[(s*.727,7.812,.763),(s*.938,7.611,.711),(s*1.323,7.407,.427)],
                 .024,webbing,belt,4)
    # Ribbing at the hem where the loose jackets meet the trousers.
    if idx in (0,5,7):
        geo.rings([(7.876,0,-.03,1.41,.895),(8.18,0,-.018,1.38,.912),
                   (8.34,0,.038,1.586,1.01)],webbing,belt,16)
    # A lowered buckle on the side for skirts, rectangular hardware on
    # cargos. Use arcs so the belt and holes follow the taper of the hips.
    center = 7.79 if idx in (0,5,7) else 7.977
    h = .103 if idx in (1,9,13) else .164
    width = 1.48 if center<7.9 else 1.426
    depth = .952 if center<7.9 else .918
    geo.rings([(center-h,0,-.022,width+.039,depth+.025),
               (center+h,0,-.022,width-.013,depth-.008)],black,belt,22,False)
    x = .53 if skirt else -.265 if idx in (2,11,15) else 0
    z = depth-.004-.18*x*x
    if idx in (1,6,9,10,14):
        ring(geo,(x,center,z),.181,.175,.038,nickel,belt,14)
    else:
        geo.box(x,center,z,.406,.224,.098,lead,belt)
        geo.box(x,center,z+.047,.283,.139,.032,black,belt)
        geo.box(x+.119,center,z+.07,.206,.042,.034,nickel,belt)
    if sleek:
        for i in range(-4,5):
            a = i*.215
            if abs(width*sin(a)-x)>.248:
                geo.oval(width*sin(a),center,-.013+depth*cos(a),.038,.041,.025,nickel,belt,4)
        # One or two loose curb chains hanging from belt loops.
        for j in range(1+(idx in (1,9,14))):
            start = -.156 if idx%2 else .41
            def arc(t):
                a = start+t*1.78
                drop = (.591+.224*j)*sin(t*pi)
                return ((-1 if idx%2 else 1)*(width+.127+.113*drop)*sin(a),
                        center-.087-drop, -.018+(depth+.08+.18*drop)*cos(a))
            wire(geo.piece,[arc(i/14) for i in range(15)],.026 if j else .035,nickel,belt,4)
            for k in range(5):
                geo.oval(*arc(.1+.2*k),.043,.051,.041,lead,belt,4)
    if not skirt:
        return

    # Short opaque lining underneath a folded skirt. Weight the tips
    # towards the corresponding leg when taking a long step.
    def hem(p):
        return geo.blend(belt,'thigh.R' if p[0]>0 else 'thigh.L',
                         max(0,7.36-p[1])*.48*min(1,abs(p[0])))
    pieces = 18 if cut=='pleats' else 24
    count = pieces*2
    pts,panels = [],[]
    for k in range(4):
        for j in range(count):
            a = 2*pi*j/count
            if cut=='pleats':
                drop = .054*sin(a*3+idx)
                fold = .137*(j%2)
            else:
                drop = .7*sin(a+.84)-.18*cos(2*a)
                fold = .036*cos(6*a)
            w = (1.822,1.75,1.648,1.43)[k]
            y = (5.938+drop,6.17+drop*.86,7.04+.17*drop,7.895)[k]
            offset = fold*(1-k/3)
            pts.append(((w+offset)*sin(a),y,-.032+(.69*w+offset)*cos(a)))
            if k:
                prev = (k-1)*count+j
                end = (k-1)*count+(j+1)%count
                panels.append((prev,end,end+count,prev+count))
    geo.piece(pts,panels,lower,hem,cut!='pleats')
    wire(geo.piece,pts[:count]+pts[:1],.023,pipe if idx==9 else black,hem,4)
    if idx==14:
        for i in (0,1):
            wire(geo.piece,[pts[i+j*count] for j in range(4)],.023,lead,hem,4)


def boots(geo, idx, s, tag):
    cut = looks[idx].cut
    tall = cut in ('pleats','hotpants','wrap','utility','chaps')
    chunky = tall or idx in (3,15)
    sole = .358 if chunky else .247
    ankle = 'boot'+tag
    calf = 'shin'+tag
    x = s*1.04
    w = .612 if chunky else .581
    toe = x+s*.082
    rubber_trim = (pipe if idx in (0,5,9,13) else webbing)
    geo.rings([(0,toe,.35,w,1.15),(.135,toe,.35,w+.036,1.199),
               (sole,toe,.36,w,1.164)],rubber,ankle,12,False)
    geo.rings([(sole-.06,toe,.36,w+.034,1.176),(sole+.005,toe,.36,w+.024,1.159)],
              rubber_trim,ankle,12,False)
    geo.rings([(sole,toe,.35,w,1.15),(sole+.198,toe,.34,w-.017,1.127),
               (.653+.3*sole,x+s*.06,.155,.532,.932),(.908,x,.056,.473,.662),
               (1.36,x,0,.421,.477)],black if chunky else webbing,ankle,12)
    if not tall:
        return
    top = 2.14 if idx in (2,8) else 2.78 if idx in (6,7) else 3.64
    def support(p):
        return geo.blend(ankle,calf,(p[1]-.689)/.66)
    geo.rings([(.903,x,.04,.502,.698),(1.2,x,.004,.483,.512),
               (1.394,x,-.021,.521,.53),(1.56,x,-.031,.485,.512),
               (top-.16,x,-.06,.574,.61),(top,x,-.048,.583,.624)], black,support,12,True,.024)
    geo.rings([(top-.149,x,-.054,.607,.645),(top+.028,x,-.048,.606,.648)],webbing,calf,12)
    for k in range(2 if top<3. else 3):
        q = k/(1 if top<3. else 2)
        y = 1.428+q*(top-1.534)
        width = .512+.096*q
        geo.rings([(y-.082,x,-.035,width+.022,width+.058),
                   (y+.082,x,-.035,width+.029,width+.066)],webbing,support,12)
        geo.box(x+s*.575*width,y,.855*width,.23,.184,.078,nickel,support)
        geo.box(x+s*.575*width,y,.855*width+.041,.132,.102,.027,black,support)
    for k in range(3):
        geo.box(x,.788+.124*k,1.004-.134*k,.56,.052,.095,lead if idx in (6,9) else webbing,ankle)
    if idx in (1,6,12):
        geo.box(toe,.409,1.477,.49,.138,.047,lead,ankle)


def leg(geo, idx, s, tag):
    look = looks[idx]
    cut = look.cut
    thigh,shin,foot = 'thigh'+tag,'shin'+tag,'boot'+tag
    x = s*1.04
    def weight(p):
        if p[1]<1.45:
            return geo.blend(foot,shin,(p[1]-.661)/.72)
        if p[1]<6.57:
            return geo.blend(shin,thigh,(p[1]-3.54)/.915)
        return geo.blend(thigh,'hips',(p[1]-6.57)/1.15)
    boots(geo,idx,s,tag)
    short = cut in ('hotpants','wrap','pleats','chaps','utility')
    if short:
        tights = Dye(look.skin,net)
        if cut=='utility':
            tights = 0x26232a if idx==7 else look.skin
        elif idx==9 and s>0:
            tights = 0x2d2330
        elif idx in (8,12):
            tights = look.skin
        geo.rings([(1.89,x,-.04,.337,.398),(2.676,x,-.071,.464,.513),
                   (3.247,s*.998,.031,.419,.443),(3.72,s*.951,.147,.372,.409),
                   (4.013,s*.94,.236,.428,.47),(4.369,s*.931,.144,.45,.51),
                   (5.327,s*.879,.033,.563,.625),(6.22,s*.843,0,.644,.698),
                   (6.66,s*.749,-.02,.66,.72)],tights,weight,14)
        # Separate panel per thigh so the inner seams stay closed as the
        # knees cross. The shorts continue under the skirts and apron.
        y = 4.76 if cut=='utility' else 6.05 if idx==12 else 5.79
        width = .738 if cut=='utility' else .705
        geo.rings([(y,s*.86,.028,width,.774),(y+.202,s*.855,.029,width+.018,.796),
                   (6.76,s*.773,-.015,.794,.89),(7.211,s*.736,-.052,.762,.825),
                   (7.64,s*.623,-.052,.666,.659)],
                   Dye(look.lower,braid if cut=='utility' else lacquer),weight,14)
        geo.rings([(y-.025,s*.86,.028,width+.026,.791),
                   (y+.104,s*.86,.028,width+.036,.809)],webbing,thigh,14)
        if cut=='chaps':
            geo.rings([(.67,x,.14,.759,.845),(.895,x,.003,.814,.851),
                       (1.182,x,-.01,.693,.749),(2.815,x,-.051,.514,.603),
                       (4.04,s*.94,.202,.484,.544),(4.889,s*.896,.09,.591,.657)],
                      black,weight,12,True,.038)
        if idx in (1,8,12,14) or (idx in (6,9) and s<0):
            y = (4.87 if idx==8 else 5.13)+s*.059
            for k in range(1+(idx in (1,12) and s<0)):
                t = y+k*.27
                geo.rings([(t-.09,s*.887,.058,.595+.02*k,.672+.015*k),
                           (t+.09,s*.884,.05,.611+.02*k,.685+.015*k)],black,thigh,14)
            geo.box(s*1.134,y,.663,.246,.18,.062,nickel,thigh)
            geo.box(s*1.134,y,.705,.164,.079,.03,black,thigh)
            wire(geo.piece,[(s*1.153,y+.09,.66),(s*1.19,5.75,.755),
                            (s*1.16,6.2,.794)],.073,webbing,thigh,5)
    else:
        big = cut in ('parachute','cargo')
        p = .735 if big else .596 if cut=='taper' else .464
        bottom = .827 if cut=='flare' else .516 if cut in ('parachute','taper') else p
        cloth = Dye(look.lower, lacquer if cut=='straight' else braid)
        geo.rings([(.81,x,.031,bottom,bottom+.086),(1.023,x,.05,bottom+.041,bottom+.151),
                   (1.28,x,-.023,p+.129,p+.102),(1.49,x,-.041,p+.021,p+.105),
                   (2.424,x,-.047,p+.011,p+.053),(3.511,s*.961,.154,p-.04,p+.027),
                   (3.85,s*.942,.16,p+.071,p+.074),(4.13,s*.93,.24,p,p+.113),
                   (4.35,s*.929,.2,p+.054,p+.127),(4.67,s*.893,.122,p+.033,p+.128),
                   (5.703,s*.86,.048,.768 if big else .653,.819),
                   (6.824,s*.751,-.043,.827,.919),(7.49,s*.65,-.057,.712,.736)],
                  cloth,weight,12,True,.069 if big else .028)
        if idx in (0,3,11,15):
            wire(geo.piece,[(s*(1.025+bottom),.888,.186),(s*(1.09+p),1.28,-.022),
                            (s*(1.031+p),2.44,-.047),(s*(.93+p),3.939,.226),(s*1.537,5.729,.065),
                            (s*1.505,7.152,-.036)],.048 if idx in (3,15) else .025,pipe,weight,5)
    if cut in ('utility','parachute','cargo','taper') and (idx not in (2,4,11) or s<0):
        y = 5.599 if short else 5.879
        geo.box(s*1.56,y,.06,.27,1.041,1.098,Dye(look.lower,braid),thigh)
        geo.box(s*1.651,y+.361,.07,.224,.246,1.143,webbing,thigh)
        geo.box(s*1.768,y+.37,.179,.035,.113,.351,pipe,thigh)
        for k in (-1,1):
            geo.box(s*1.72,y-.016,k*.29,.052,.387,.132,black,thigh)
            geo.box(s*1.755,y+.112,k*.29,.043,.095,.152,lead,thigh)
    if idx in (0,7,10,11,13,15) and (s>0 or idx in (7,10)):
        x0 = s*.911
        w = .791 if cut in ('parachute','cargo') else .599
        y = 5.036 if idx==7 else 4.76
        geo.rings([(y-.1,x0,.114,w+.053,w+.127),(y+.1,x0,.097,w+.062,w+.143)],black,thigh,12)
        geo.box(s*1.227,y,w+.142,.229,.142,.077,lead,thigh)


def details(geo, idx, vertices, polygons, weights):
    """Conform the stripes, chain and harness pieces to the actual jacket."""
    points = [Vector(v) for v in vertices.tolist()]
    shape = BVHTree.FromPolygons(points,polygons.tolist(),all_triangles=True)
    axes = Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))

    def at(x, y, side=1, lift=.048):
        p = shape.ray_cast((x,y,0),(0,0,side),1.6)[0]
        # Near a shoulder the top may already have turned away from the ray.
        if p is None:
            p = shape.find_nearest((x,y,side*.28))[0]
        return (p.x,p.y,p.z+side*lift)

    def attach(p):
        # Match the underlying triangle when a shoulder rises.
        point,_,face,_ = shape.find_nearest(p)
        tri = polygons[face]
        bary = barycentric_transform(point,*(points[i] for i in tri),*axes)
        total = {}
        for i,k in zip(tri,bary):
            binding = weights[i]
            for name,w in ([(binding,1.)] if isinstance(binding,str) else binding):
                total[name] = total.get(name,0.)+w*max(k,0.)
        pair = sorted(total.items(),key=lambda entry:-entry[1])[:2]
        norm = sum(w for _,w in pair)
        return [(name,w/norm) for name,w in pair] if norm else 'spine'
    def band(path, width, colour, side=1, lift=.048):
        # Subdivide along the cloth. Share vertices across mitred corners.
        rail = []
        for (x,y),(u,v) in zip(path,path[1:]):
            n = max(1,ceil(hypot(u-x,v-y)/.183))
            rail.extend((x+(u-x)*j/n,y+(v-y)*j/n) for j in range(n))
        rail.append(path[-1])
        verts,quads = [],[]
        for i,(x,y) in enumerate(rail):
            px,py = rail[max(0,i-1)]
            nx,ny = rail[min(len(rail)-1,i+1)]
            k = width*.5*side/max(.001,hypot(nx-px,ny-py))
            for s in (-1,1):
                verts.append(at(x+s*(ny-py)*k,y-s*(nx-px)*k,side,lift))
            if i:
                j = 2*i
                quads.append((j-2,j-1,j+1,j))
        geo.piece(verts,quads,colour,attach)

    def collar(y,h,w,d,colour):
        geo.rings([(y-h*.5,0,.025,w+.063,d+.048),(y+h*.5,0,.022,w,d),
                   (y+h*.5,0,.022,w-.132,d-.112)],colour,'spine',16,False)
    if idx in (1,6,8,9,12,14):
        collar(11.596,.134 if idx in (6,9) else .218,.553,.566,black)
        ring(geo,(0,11.507,.637),.102,.111,.031,nickel,'spine')
        for s in (-1,1):
            geo.oval(s*.31,11.593,.528,.038,.036,.027,nickel,'spine',5)
    if idx in (2,3,7,9,11,13,14):
        # Stacked fine chains and a narrow silver tag.
        for j in range(1+(idx in (3,9,13))):
            y = (10.91 if idx in (2,7,11,13) else 11.07)-.247*j
            chain = [at(i*.069, y+(.434+.14*j)*abs(i/9)**1.68,1,.099) for i in range(-9,10)]
            wire(geo.piece,chain,.031 if j else .023,nickel,attach,4)
        if idx in (2,7,11,13):
            geo.box(*at(0,y-.106,1,.126),.109,.25,.055,nickel,'spine')

    if idx in (0,3,7,15):
        hem = 8.29 if idx in (0,7) else 9.245
        off = .36 if idx==7 else 0
        band([(off,hem),(0,11.44)],.158,black)
        band([(off,hem),(0,11.44)],.037,lead,1,.067)
        geo.box(*at(.016,11.23,1,.098),.11,.212,.059,nickel,'spine')
        if idx==0:
            # Folded hood. The outer roll sits above the large back seam.
            geo.oval(0,10.725,-.955,1.027,.968,.454,webbing,'spine',13)
            for s in (-1,1):
                wire(geo.piece,[(s*.63,11.366,.635),(s*.778,11.533,-.24),
                                (s*.89,11.181,-1.035),(s*.559,10.475,-1.319),(0,10.022,-1.146)],
                     [.131,.203,.22,.21,.115],black,'spine',7)
                wire(geo.piece,[at(s*x,y,1,.114) for x,y in ((.42,11.36),(.383,11.036),(.391,10.6),(.423,10.31))],
                     .027,pipe,attach,5)
                band([(s*.43,9.247),(s*1.12,9.837)],.108,black)
        elif idx==7:
            collar(11.491,.462,.71,.792,webbing)
            for side in (-1,1):
                band([(-1.26,10.419),(-.37,10.306),(1.142,10.936)],.144,pipe,side)
                band([(-1.26,10.25),(-.38,10.147),(1.142,10.776)],.064,lead,side)
        else:
            collar(11.42,.273,.653,.644,black)
            for side in (-1,1):
                for s in (-1,1):
                    track = [(s*1.2,11.145),(s*.797,10.8),(s*.723,10.435),
                             (s*.931,9.892),(s*1.022,9.222)]
                    band(track,.24 if idx==15 else .189,webbing,side)
                    band(track,.046,pipe,side,.073)
            if idx==15:
                # Slashed double chevron across the moto jersey.
                for side in (-1,1):
                    for y in (10.712,10.392):
                        band([(-.667,y),(0,y-.373),(.667,y)],.14,pipe,side,.088)

    if idx in (1,8,10):
        for side in (-1,1):
            hub = 10.539 if idx!=8 else 10.193
            for s in (-1,1):
                # Terminate each strap at the rim of the central O-ring.
                for y,x in ((11.449,.903),(9.469 if idx!=10 else 9.272,1.047)):
                    path = [(s*.142,hub+(.145 if y>hub else -.145)),(s*x,y)]
                    band(path,.236 if idx==10 else .153,webbing,side)
                    if idx==8 and side<0 and y>hub:
                        band([(s*.93,9.77),(s*.977,10.288),(s*.88,11.412)],.124,black,side)
                    if idx==8 and side>0:
                        band(path,.026,lead,side,.072)
                    if idx==10 or idx==1 and side<0:
                        band(path,.035,pipe,side,.071)
                geo.oval(*at(.336*s,hub+.36,side,.082),.048,.047,.038,nickel,attach,5)
            if idx!=8:
                y = 9.35 if idx==10 else 9.536
                band([(-1.179,y),(0,y-.031),(1.179,y)],.207,black,side)
            ring(geo,at(0,hub,side,.106),.19,.196,.035,nickel,'spine',14)

    if idx in (2,5):
        side = 1 if idx==2 else -1
        for sign in (-1,1):
            band([(-1.015,11.45),(-.323,10.556),(.67,9.435),(1.172,8.967)],.349,black,sign)
            band([(-1.015,11.45),(-.323,10.556),(.67,9.435),(1.172,8.967)],.181,webbing,sign,.085)
        size = 1.53 if idx==2 else 1.835
        x,y,z = at(.102,10.058,side,.224)
        geo.rings([(y-.497,x,z,size*.39,.164),(y-.368,x,z,size*.5,.311),
                   (y+.34,x,z,size*.47,.318),(y+.454,x,z,size*.416,.18)],
                   webbing,'spine',12,False)
        geo.box(x,y-.05,z+side*.303,size*.799,.53,.129,black,'spine')
        geo.box(x,y+.135,z+side*.372,size*.741,.033,.025,lead,'spine')
        geo.box(x+.298,y+.084,z+side*.42,.068,.181,.076,nickel,'spine')
        geo.box(x-.28,y-.118,z+side*.398,.256,.104,.032,pipe,'spine')

    if idx in (6,12,14):
        # Curved boning and contrasting laces. One set laces at the front,
        # the other under the hair at the back.
        for side in (-1,1):
            for s in (-1,1):
                band([(s*.782,10.694),(s*.705,10.129),(s*.558,9.405)],.083,black,side)
                band([(s*.233,10.684),(s*.174,9.34)],.116,webbing,side)
            if side==(1 if idx!=14 else -1):
                for i in range(5):
                    y=10.589-.252*i
                    w=.223-.009*i
                    for s in (-1,1):
                        geo.oval(*at(s*w,y,side,.087),.047,.048,.036,nickel,'spine',5)
                        if i<4:
                            band([(s*w,y),(-s*(w-.009),y-.252)],.034,pipe,side,.103+.01*s)
        if idx==12:
            for s in (-1,1):
                band([(s*1.33,10.321),(s*.994,10.951),(s*.43,11.237)],.18,black)
                band([(s*1.33,10.321),(s*.994,10.951),(s*.43,11.237)],.03,nickel,1,.074)
    if idx in (4,11,13):
        # Screenprint on the back of a faded tee, small echo on its chest.
        dye = black if idx==4 else pipe
        for side in (-1,1):
            size = (.982 if idx==4 else .674) if side<0 else (.724 if idx==11 else .337)
            x = .54 if side>0 and idx!=11 else 0
            y = 10.348 if idx==11 else 10.113
            if idx==13:
                for i in range(3):
                    a = x+(i-1)*.52*size
                    band([(a-size*.295,y-.58*size),(a+size*.36,y+.717*size)],size*.244,dye,side)
            else:
                for s in (-1,1):
                    edge = [(1.,.29),(.161,.098),(.55,.906),(.074,.41),(.03,-.991)]
                    band([(x+s*u*size,y+v*size) for u,v in edge],size*.095,dye,side)
                    band([(x+s*.91*size,y-.29*size),(x+s*.34*size,y-.139*size),
                          (x+s*.63*size,y-.673*size)],size*.095,dye,side)


def haircut(geo, idx, colour):
    root = 'head'
    def lock(path, widths, c=colour):
        wire(geo.piece,path,widths,c,root,6)

    if idx==10:
        # Keep the bleached buzz cut, add an eyebrow bar.
        geo.box(.351,12.912,.931,.039,.134,.034,nickel,root)
        return
    if idx==8:
        # Two high knots, a coiled end on each and two loose pieces.
        for s in (-1,1):
            geo.oval(s*.642,13.61,-.275,.433,.487,.475,colour,root,11)
            for i in range(3):
                x = .569+.062*i
                lock([(s*x,13.297,.004),(s*(x+.296),13.472,.082),
                      (s*(x+.267),13.848,.014),(s*x,14.038,-.32),
                      (s*(x-.278),13.591,-.599)], [.041,.087,.104,.089,.065])
            lock([(s*.332,13.374,.489),(s*.58,13.211,.645),(s*.596,12.566,.744),
                  (s*.635,12.213,.678),(s*.751,11.925,.698)],[.086,.096,.056,.031,.009])
            lock([(s*.405,13.685,.038),(s*.674,13.374,.092),
                  (s*.791,13.261,-.266),(s*.758,13.331,-.483)],.034,nickel)
        return
    if idx in (9,14):
        # A blunt, one-sided silver bob and long centre-parted waves.
        silver = Dye(0xb7afac,hair)
        geo.oval(0,13.278,-.062,.762,.55,.863,colour,root,14)
        for k in range(19):
            a = (k-9)*.245
            x,d = sin(a),cos(a)
            if idx==9:
                length = 11.792+.617*x+.15*sin(a*7)
                fall = [(.374*x,13.582,-.372*d),(.68*x,13.17,.085-.802*d),
                        (.712*x,12.599,.054-.826*d),(.731*x-.034,length+.23,.037-.895*d),
                        (.762*x-.029,length,.058-.907*d)]
                paint = silver if k<5 or k==14 else colour
                lock(fall,[.146,.178,.161,.151,.068],paint)
            else:
                tail = 9.507+.268*sin(7*a)
                fall = [(.342*x,13.539,-.349*d),(.643*x,13.314,.029-.781*d),
                        (.718*x,12.478,.009-.886*d),
                        (.819*x,11.879,-.229-.832*d),(.838*x+.094,11.305,-.91-.447*d),
                        (1.053*x,10.636,-1.053-.315*d),(.876*x+.094,tail+.367,-1.091-.217*d),
                        (.865*x+.136,tail,-1.16-.274*d)]
                lock(fall,[.137,.154,.179,.17,.182,.153,.106,.017])
        for k in range(6):
            s = (1 if k%2 else -1) if idx==14 else -1
            lock([(0,13.578,.157),(.213*s,13.494,.65),((.381+k*.047)*s,13.229,.951-.036*k),
                  ((.606+.027*k)*s,12.816,.712-.033*k),((.676+.011*k)*s,12.236,.651-.034*k)],
                 [.091,.129,.124,.091,.022],silver if idx==9 and k<4 else colour)
        return
    if idx==12:
        for i in range(28):
            a = i*2.39996
            r = (.83-.024*(i%3))*(1-(i/29)**2)**.5
            size = .224+.085*sin(i)
            c = Dye(0x59232f,hair) if i%4==0 else colour
            geo.oval(r*sin(a)-.119,13.006+i*.031-.198*sin(a*3),.15+r*cos(a),
                     size,.248,size,c,root,7)
        for s in (-1,1):
            for i in (0,1):
                lock([(.621*s,13.261,.16),(.761*s,12.713,.11),(.743*s,12.425,-.151),
                      ((.794+i*.126)*s,11.882,-.21),(.807*s,11.502-i*.237,-.36)],
                     [.086,.131,.126,.086,.031])
        return
    if idx==13:
        # Swept spikes over a shaved temple.
        for k in range(21):
            a = k*2.39996
            x,d = .553*sin(a),.73*cos(a)
            lock([(.7*x,13.196,.13+.741*d),(x,13.525+.126*sin(k),.167+d),
                  (1.27*x+.241,13.769+.26*sin(k*7),-.196+1.12*d)],
                 [.177,.191,.011],Dye(0x56342d,hair) if k%5==1 else colour)
        return

    # A red fan pony and a bundle of long braids with metal cuffs.
    geo.oval(.021,13.584,-.652,.338,.37,.398,colour,root,10)
    for k in range(12):
        a = k*pi/6
        x,d = sin(a),cos(a)
        if idx==11:
            fall = [(.138*x,13.664,-.657+.206*d),(.451*x,14.036,-.785+.393*d),
                    (.718*x,13.754+.193*sin(a*7),-1.071+.436*d),
                    (.762*x,12.897+.519*sin(a*3),-1.129+.457*d)]
            lock(fall,[.089,.143,.138,.011])
        else:
            tail = 9.921+.642*sin(k*7)
            fall = [(.13*x,13.647,-.701+.176*d),(.328*x,13.359,-1.063+.268*d),
                    (.351*x,12.389,-1.161+.277*d),(.391*x,11.357,-1.24+.275*d),
                    (.463*x+.163,tail+.137,-1.266+.351*d),(.467*x+.188,tail,-1.28+.346*d)]
            lock(fall,[.098,.131,.112,.099,.085,.023])
            if k%2==0:
                u,v,w = fall[-2]
                geo.rings([(v,u,w,.106,.104),(v+.137,u,w,.105,.104)],lead,root,7)
    for s in (-1,1):
        for i in range(3):
            lock([(s*.382,13.535,.528),(s*(.481+i*.048),13.221,.748),
                  (s*.607,12.664,.683-i*.041),(s*(.659+i*.083),11.885+i*.189,.57)],
                 [.071,.092,.057,.006])
