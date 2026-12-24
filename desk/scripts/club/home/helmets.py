"""Shoei X-Fifteen shells, face shields, extraction ducts and air stabilizers."""
from mesh import *

navy, cobalt, lake = 0x091534, 0x16348a, 0x5876c9
orange, tangerine, deep = 0xff500b, 0xff831d, 0xb72d12
# Chin height, half width, nose, tail, rise at the nape. The skirt of
# this helmet is steep, with a much straighter line than the crown.
profile = [
    (.000,.104,.129,.135,.119),(.009,.113,.146,.143,.117),
    (.033,.122,.166,.149,.111),(.062,.127,.172,.155,.098),
    (.087,.136,.17,.159,.084),(.123,.14,.161,.163,.064),
    (.163,.141,.149,.165,.043),(.196,.137,.14,.164,.024),
    (.226,.126,.127,.154,.014),(.256,.108,.103,.129,.007),
    (.275,.074,.072,.089,.003),(.286,.039,.037,.046,0),
    (.289,0,0,0,0),
]


def shell(angle,level,lift=0):
    i = max(0,min(11,int(level)))
    t = level-i
    # Cubic shoulders with a tangent continuous across each ring.
    def interp(a,b,c,d):
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
    y,w,f,b,rise = [interp(*row) for row in zip(profile[max(0,i-1)],profile[i],
                     profile[i+1],profile[min(12,i+2)])]
    c,s = cos(angle),sin(angle)
    r = max(0,min(1,(level-6)*.17))
    z = (f if c>0 else b)*c
    chin = .5*(1-c)
    # A slightly tucked-in jaw below the visor hinge.
    waist = .0052*max(0,1-abs(level-2.7)*.32)*sin(abs(angle)*2.1)**2
    return ((w+lift*(1-r*r)-waist)*s,
            y+rise*chin+lift*r,z+lift*c*(1-r*r))


def patch(rows, hue, kind=PAINT):
    strip([[shell(*a) for a in row] for row in rows],hue,kind,True)


def stripe(s,knots,color,kind=PAINT,depth=.001):
    rows = []
    for (a,y,h),(b,v,w) in zip(knots,knots[1:]):
        n=max(1,int(abs(a-b)*21),int(abs(y-v)*3))
        for i in range(n):
            t=i/n
            low,high = y*(1-t)+v*t,h*(1-t)+w*t
            rows.append([((a*(1-t)+b*t)*s,low+(high-low)*j/4,depth) for j in range(5)])
    a,y,h=knots[-1]
    rows.append([(a*s,y+(h-y)*j/4,depth) for j in range(5)])
    patch(rows,color,kind)


def badge(a,level,width,height,rect,lift=.003,kind=PRINT,slant=0):
    u,v,w,h=rect
    cells=[(x/20,y/8) for y in range(9) for x in range(21)]
    mesh([shell(a+(x-.5)*width,level+(y-.5)*height+(x-.5)*slant,lift) for x,y in cells],
         quads(9,21),0xffffff,kind,True,[(u+x*w,v+(1-y)*h) for x,y in cells])


def livery(blue):
    n,m=88,30
    cells=[(i/n*2-1,j/m) for j in range(m+1) for i in range(n+1)]
    points=[shell(a*pi,t*12) for a,t in cells]
    if blue:
        # The wave pattern wraps continuously over the brow and chin.
        mesh(points,quads(m+1,n+1),0xffffff,DETAIL,True,[(6+abs(a)*1304,378+848*(1-t)) for a,t in cells])
        badge(pi,3.655,1.671,6.070,(1326,385,707,391),.0025,DETAIL)
    else:
        mesh(points,quads(m+1,n+1),orange,PAINT,True)
        for s in (-1,1):
            stripe(s,[(.402,8.35,8.35),(.923,9.34,9.6),(1.796,9.21,9.946),(pi,10.368,10.398)],tangerine,depth=.0014)
            stripe(s,[(.208,1.18,1.19),(.581,.631,1.33),(1.173,.03,1.92),(1.456,.09,.897),
                      (2.117,.06,.22),(pi,.05,.16)],deep,depth=.0016)
            stripe(s,[(.271,1.668,1.703),(.784,1.183,1.254),(1.157,2.38,2.55),
                      (1.478,.7,.811),(2.01,.332,.337)],tangerine,depth=.0019)
    for s in (-1,1):
        badge(s*1.875,4.86,.601,2.094,(1211,667,254,104),.003,slant=1.41*s)
        if blue:
            badge(s*1.0,3.287,.361,.186,(1759,1722,258,41),.0026,slant=.117*s)
    badge(0,7.823,.893,1.375,(1211,667,254,104),.0026)


def skirt():
    angles=[i*pi/32 for i in range(-32,33)]
    # The rim turns inward around the black neck pad and two cheek pads.
    for h,r,color in [(.159,.005,ink),(.354,.0017,graphite)]:
        curve([shell(a,h) for a in angles],r,color,RUBBER)
    strip([[shell(a,h,lift) for a in angles] for h,lift in
           [(.213,-.001),(.047,-.009),(.162,-.021),(.824,-.041),(1.349,-.037)]],tyre,FABRIC,True)
    for s in (-1,1):
        # Red cheek-pad pull loop tucked under the side of the neck roll.
        curve([V(shell(s*a,.14,-.005))+V((0,y,0)) for a,y in
               [(1.112,0),(1.194,-.008),(1.307,-.009),(1.424,-.006),(1.497,.001)]],
              .0031,0xc41c1e,FABRIC)
        curve([shell(s*(.868+j*.019),.26,.005) for j in range(10)],.0013,amber,FABRIC)
    with group(None,(0,.063,.003),tilt=.418):
        ball((0,.021,0),(.094,.021,.111),ink,FABRIC)
        for s in (-1,1):
            ball((s*.062,.017,.041),(.034,.021,.069),tyre,FABRIC)
            curve([(s*.075,-.001,-.017),(s*.058,-.017,-.015),(s*.024,-.017,-.021)],.006,ink,FABRIC)
        box(.019,-.02,-.018,.021,.01,.025,red,RUBBER,.004)

def shield():
    def lens(s,t):
        a=s*(1.046+.168*t+.141*sin(pi*t)**.62)
        # A continuous bow in both axes keeps reflected window mullions
        # straight through the junction between the shell and chin bar.
        arc=sin(pi*t)
        x=(.143+.009*arc+.003*t)*sin(a)
        y=.073+.119*t+(.052-.036*t)*(1-cos(a))+.005*abs(s)**6*(1-t)
        z=(.182-.034*t+.005*arc)*cos(a)
        return x,y,z
    angles=[i/32 for i in range(-32,33)]
    rows=[[lens(s,j/20) for s in angles] for j in range(21)]
    strip(rows,0xffbe27,VISOR,True)
    for t in (0,1):
        curve([lens(s,t) for s in angles],.0035,ink,RUBBER)
        curve([lens(s,.984 if t else .025) for s in angles],.0012,graphite,STEEL)
        # Clear lip of the insert follows the inside curve of the shield.
        curve([V(lens(s,.941 if t else .068))+V((.00039*s,0,.00048))
               for s in angles if abs(s)<.86],.00039,0x927438,STEEL,4)
    for s in (-1,1):
        outline=[(.99,3.396,6.888),(1.163,3.463,6.926),(1.368,3.927,7.034),
                 (1.59,4.954,7.119),(1.685,5.737,6.998),(1.73,6.41,6.48)]
        stripe(s,outline,ink,RUBBER,.004)
        stripe(s,[(1.18,3.68,6.79),(1.364,4.157,6.938),(1.564,5.077,6.974),
                  (1.642,5.96,6.921),(1.693,6.5,6.521)],0x32353b,STEEL,.0062)
        curve([lens(s,j/20) for j in range(21)],.0045,ink,RUBBER)
        curve([shell(s*a,l,.0069) for a,l in [(1.121,3.66),(1.367,4.082),(1.587,5.042),
                (1.697,6.027),(1.699,6.61),(1.657,6.948),(1.531,7.018),(1.216,6.838)]],.0018,steel,STEEL)
        for a,l,radius in [(1.471,6.206,.0171),(1.446,5.165,.0058),(1.593,6.48,.0045)]:
            p=V(shell(s*a,l,.007))
            axis=V((s,.11,.08)).normalized()
            tube(p-axis*.004,p+axis*.002,radius,ink,RUBBER,20)
            ring(p+axis*.002,axis,radius*.81,.0008,graphite,STEEL,20,5)
            tube(p+axis*.001,p+axis*.0036,.514*radius,steel,STEEL,16)
            tube(p+axis*.0036,p+axis*.004,.29*radius,ink,STEEL,6)
            if radius>.01:
                # Notched locking collar around the pivot screw.
                for j in range(8):
                    a=j*pi/4
                    q=p+V((0,.011*cos(a),.011*sin(a)))
                    tube(q,q+axis*.003,.0015,iron,STEEL,6)
        catch=V(shell(1.38*s,4.76,.008))
        tube(catch,catch+V((s*.005,0,0)),.0066,deep,RUBBER,12)
        curve([catch+V((s*.005,-.013,.0095)),catch+V((s*.005,0,0))],[.0018,.0039],0xdf240f,PAINT)
        pin=V(lens(.842*s,.318))
        axis=V((s,.24,.68)).normalized()
        tube(pin,pin+axis*.0034,.0042,steel,CHROME,14)
        ring(pin+axis*.004,axis,.0034,.0008,bright,CHROME,14,4)
        tube(pin+axis*.003,pin+axis*.004,.0019,graphite,STEEL,9)


def intake(blue):
    hue=cobalt if blue else orange
    # Swept lower intake and black lock below the shield.
    for s in (1,-1):
        stripe(s,[(0,1.08,3.643),(.176,1.22,3.654),(.248,1.726,3.654),
                  (.369,2.978,3.534),(.423,3.266,3.38)],ink,RUBBER,.008)
        stripe(s,[(0,1.13,1.419),(.181,1.453,1.804),(.246,1.962,2.079),
                  (.278,2.414,2.433)],hue,depth=.012)
        stripe(s,[(0,2.081,2.319),(.188,2.332,2.564),(.347,2.977,3.213),
                  (.374,3.24,3.265)],hue,depth=.013)
        stripe(s,[(.079,2.19,2.211),(.163,2.447,3.072),(.311,2.947,3.286),
                  (.352,3.22,3.28)],hue,depth=.014)
        stripe(s,[(.133,2.83,2.861),(.219,3.032,3.197),(.348,3.276,3.283)],navy,RUBBER,.0147)
    # Recessed chin shutter and the forward, flush release. Each blade
    # steps down towards the point of the chin, following the curvature.
    with group(None,(0,.059,.1854),tilt=-.068):
        box(0,.002,0,.042,.022,.005,ink,RUBBER,.004)
        box(0,.013,.002,.048,.009,.005,0x44464b,STEEL,.0017)
        box(0,.01,.004,.024,.009,.004,0x686b72,PLASTIC,.0016)
        for j in range(3):
            box(0,.008+j*.0017,.006,.018,.0007,.0008,iron,RUBBER)
        for s in (-1,1):
            beam((s*.011,.002,.001),(s*.047,.01,-.009),.007,.006,hue,PAINT)
        box(0,-.013,-.002,.035,.017,.007,tyre,RUBBER,.003)
        for i in range(-2,3):
            box(i*.0062,-.012,.002,.003,.009,.001,ink)
        for y in (-.009,-.014): box(0,y,.003,.031,.0014,.002,steel,STEEL)
        box(0,-.023,-.003,.034,.006,.007,hue,PAINT,.002)
    # A raised centre port bridges the crowns of the two intake channels.
    for s in (-1,1):
        for h,dep,col in [(0,.0055,ink),(.105,.0085,hue)]:
            stripe(s,[(0,8.739+h,9.847),(.187,8.676+h,9.983),(.347,8.49+h,9.834),
                      (.521,8.61+h,9.624),(.723,9.64,9.641)],col,depth=dep)
            stripe(s,[(.418,8.532+h,9.631),(.505,7.582+h,9.81),(.613,8.069+h,9.697),
                      (.705,9.056,9.588),(.75,9.496,9.496)],col,depth=dep+.0013)
        stripe(s,[(.443,8.72,8.75),(.551,7.753,8.342),(.685,9.477,9.6)],
               lake if blue else tangerine,depth=.012)
        stripe(s,[(.535,8.492,8.527),(.56,8.372,8.974),(.621,8.65,8.992),
                  (.684,9.229,9.278)],ink,RUBBER,.013)
        # Flattened vent rail and its release slider.
        stripe(s,[(.831,9.637,9.878),(1.041,9.555,10.031),(1.988,9.388,9.94),
                  (2.115,9.446,9.727),(2.182,9.497,9.602)],ink,RUBBER,.0043)
        stripe(s,[(.957,9.644,9.907),(1.132,9.601,9.981),(1.86,9.476,9.88),
                  (2.009,9.603,9.612)],0x3c4047,PLASTIC,.0061)
        for i in range(3):
            a=s*(1.191+.068*i)
            curve([shell(a,h,.0071) for h in (9.63,9.902)],.001,iron,RUBBER)
        stripe(s,[(0,8.94,9.617),(.121,8.942,9.614),(.154,9.06,9.533)],
               navy if blue else deep,depth=.0095)
        stripe(s,[(0,9.034,9.537),(.107,9.045,9.542),(.133,9.138,9.485)],
               ink,RUBBER,.011)
        stripe(s,[(0,9.129,9.431),(.116,9.153,9.428)],0x34363b,PLASTIC,.012)
    for i in range(3):
        curve([shell(a,9.17+i*.096,.0128) for a in (-.095,0,.095)],.00085,ink,RUBBER,5)



def stabilizer(blue):
    # Upper airfoil, an open exhaust slot underneath and vertical fins.
    main = cobalt if blue else orange
    angles=[pi+j/19 for j in range(-17,18)]
    layers=[(7.209,-.007),(7.348,.008),(7.476,.023),(7.852,.026),
            (8.276,.021),(8.821,.015),(9.326,-.005)]
    def shape(a,h,r):
        width=1-min(1,abs((a-pi)/.914))**4
        x,y,z=shell(a,h,r*width)
        return x, y+.012*width*width, z
    patch([[(a,level,.004) for a in angles] for level in [6.937,7.114,7.38,7.646,8.029]],ink,RUBBER)
    # The slot is open at the back. A set of internal vanes separates
    # the exhaust ducts and supports the upper blade.
    for j in range(-5,6):
        a=pi+j*.133
        strip([[shape(a+u,h,d) for u in (-.009,.009)] for h,d in
               [(6.899,.003),(7.093,.012),(7.48,.022)]],graphite,RUBBER)
    for i,layer in enumerate(layers[:-1]):
        strip([[shape(a,h,r) for a in angles] for h,r in (layer,layers[i+1])],
              [ink,graphite,navy if blue else deep,main,main,main][i],PAINT,True)
    for s in (-1,1):
        a=pi*.987 if s==1 else pi*1.013
        curve([shape(a+s*t*.57,8.12+.526*t,.026-.01*t) for t in (0,.25,.5,.75,1)],
              .0015,navy if blue else deep,RUBBER)
        # Small flaps framing the number panel on the back of the helmet.
        path=[(2.065,.97,.014,.005),(2.19,2.738,.18,.011),
              (2.303,5.024,.198,.015),(2.43,7.595,.207,.02),(2.586,7.783,.038,.011)]
        points=[]
        for a,h,w,d in path:
            points.append([shell((a+r*w)*s,h,dep) for r,dep in [(-.55,.001),(-.45,d),(.48,d),(.62,-.003)]])
        strip(points,graphite,STEEL)
        curve([row[2] for row in points],.0016,ink,RUBBER)
    # Recessed rear exhaust and raised tab with the maker's mark.
    for s in (-1,1):
        for j in range(3):
            curve([(s*.029,.224+j*.003,-.17),(s*.058,.219+j*.003,-.162),
                   (s*.079,.211+j*.003,-.15)],.0012,steel,STEEL)
    with group(None,(0,.238,-.176),pi,tilt=-.59):
        box(0,0,0,.06,.021,.012,ink,PLASTIC,.004)
        placard((0,0,.0065),.041,.014,(1211,667,254,104))

def packtalk_pro():
    """Left-cheek magnetic cradle and Packtalk Pro. Distances in mm."""
    rubber, bezel, satin = 0x12141a, 0x292d32, 0x43484d
    with group(None,(.112,.086,.04),yaw=1.347,tilt=.25,roll=.513,scale=.001):
        # The shoe disappears into the curve of the shell. Its sprung
        # clip and short audio lead come back under the padded rim.
        box(0,0,4,73,30,10,rubber,RUBBER,4)
        box(4,0,8,79,35,7,graphite,PLASTIC,3)
        box(4,0,11,80,31,5,ink,RUBBER,2)
        curve([(29,-9,6),(31,-16,6),(34,-22,4),(34,-24,-1),(27,-26,-9),(15,-25,-14)],
              1.11,ink,RUBBER)
        with group(None,(10,18,8)):
            box(0,0,0,23,9,5,bezel,PLASTIC,2)
            for x in range(-8,10,4):
                box(x,2,2.4,1.9,4,1.2,ink,RUBBER)

        # The face is a tapered recess. Build the surround as a single
        # continuous lip so the return towards the jog wheel stays open.
        rim=[(-44,-10),(-43,-14),(-41,-16),(-38,-17),(-22,-17.5),(30,-20),
             (39,-20),(42,-18),(43,-16),(43,-13),(43,13),(43,16),(42,18),
             (39,20),(30,20),(-22,17.5),(-38,17),(-41,16),(-43,14),(-44,10)]
        slot=[(-27,-2),(-26.6,-4),(-25,-5.7),(-23,-6),(-16,-6.7),(27,-11),
              (37,-11),(40,-11),(41,-11),(43,-11),(43,11),(41,11),(40,11),
              (37,11),(27,11),(-16,6.7),(-23,6),(-25,5.7),(-26.6,4),(-27,2)]
        def profile(points,z,scale=1):
            return [(x*scale,y*scale,z) for x,y in points+[points[0]]]
        strip([profile(rim,10,.946),profile(rim,12),profile(rim,13)],ink,RUBBER,True)
        strip([profile(rim,13),profile(rim,16),profile(rim,21,.986),
               profile(rim,23,.952)],bezel,PLASTIC,True)
        strip([profile(rim,23,.952),profile(slot,23)],0x373a40,PLASTIC)
        strip([profile(slot,23),profile(slot,22,.958)],steel,SATIN,True)
        strip([profile(slot,22,.958),profile(slot,19,.921)],rubber,RUBBER)
        mesh(profile(slot,19,.921)[:-1],[tuple(range(len(slot)))],satin,PLASTIC)
        # Recessed markings and the three moulded controls.
        placard((-5,0,19.28),24,7,(1771,1669,146,46))
        placard((-34,0,23.24),8,2.8,(1925,1672,92,32),roll=pi/2)
        curve([(-23,-2,19.46),(-20,0,19.46),(-23,2,19.46)],.52,graphite,STEEL,5)
        for s in (-1,1):
            box(11,10*s,23.1,13,4.7,1.6,rubber,RUBBER,.58)
            box(11,10*s,23.96,11,3.8,1.45,0x585c63,PLASTIC,.68)
        box(-26,0,20,3.3,7,1.9,graphite,PLASTIC,.7)
        for d in (1.7,3.1):
            curve([(13+d*sin(a),3+d*cos(a),19.35) for a in (-.88,-.43,0,.43,.88)],
                  .33,ink,RUBBER,5)
        curve([(11,-6,19.4),(11,-4.7,19.4),(12,-4.3,19.4),(15,-4.3,19.4),
               (16,-4.7,19.4),(16,-6,19.4)],.39,ink,RUBBER,5)
        # Fine longitudinal flutes run between the end caps. The green
        # status strip sits in the slot immediately ahead of the roller.
        box(22,0,19.4,3.7,16,.91,ink,RUBBER,.35)
        box(22,0,20.06,1.26,14,.62,0x30bd75,LAMP,.24)
        with group(None,(32.2,0,20)):
            tube((0,-11,0),(0,11,0),5.2,ink,RUBBER,14)
            lathe(origin,Y,[(-9.5,5),(-8.2,6),(-7,6.4),(7,6.4),(8.2,6),(9.5,5)],
                  0x48494c,STEEL,20)
            for i in range(20):
                with group(None,yaw=tau*i/20):
                    box(0,0,6.4,1.14,13.8,.57,bezel,RUBBER)
            for y in (-7.16,7.16):
                ring((0,y,0),Y,6.35,.35,steel,STEEL,20,4)



def helmet(blue):
    with group('ShoeiBlue' if blue else 'ShoeiOrange',(-.019,.91,-.691),-.21 if blue else -.39,tilt=-.334):
        livery(blue)
        skirt()
        shield()
        intake(blue)
        stabilizer(blue)
        packtalk_pro()
