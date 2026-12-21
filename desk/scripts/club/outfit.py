"""First-person kit. Panels, hardware, linings and shoes share the dance rig."""
from math import cos, sin, pi
from hands import wire, loop, silver, patina

jersey, tape, thread = 0x211F26, 0x121117, 0x38363C
leather, binding, lug = 0x353542, 0x242431, 0x15151A


def dress(piece, rings, oval, box, blend, skin):
    hip, back = 'hips', 'spine'

    def core(p):
        return blend(hip, back, (p[1]-7.86)/1.02)

    def buckle(x,y,z,w,h,bone):
        wire(piece,[(x+i*w,y+j*h,z) for i,j in [(-.42,.5),(.42,.5),(.5,.4),(.5,-.4),
                 (.42,-.5),(-.42,-.5),(-.5,-.4),(-.5,.4),(-.42,.5)]],.018,silver,bone)
        box(x,y,z,w,.03,.035,patina,bone)

    def band(shape, binding, bone, sections=32):
        # Rounded edge and inner lining prevent see-through hems as the
        # legs bend. The seam follows the slant of the cut around each leg.
        pts,faces=[],[]
        profile=[(0,-.045),(0,-.006),(.054,.011),(.5,.018),(.946,.011),(1,-.006),(1,-.045)]
        for k in range(sections):
            angle=2*pi*k/sections
            for j,(f,t) in enumerate(profile):
                pts.append(shape(angle,f,t))
                i=k*len(profile)+j
                b=(i+len(profile))%(sections*len(profile))
                if j: faces.append((i-1,b-1,b,i))
        piece(pts,faces,binding,bone)

    rings([(7.44,0,-.017,1.37,.78),(7.94,0,0,1.23,.741),(8.29,0,.03,1.09,.716),
           (8.76,0,.018,1.01,.679),(9.23,0,0,1.12,.73),(9.94,0,0,1.29,.82),
           (10.46,0,.015,1.35,.8),(10.85,0,0,1.49,.72),(11.09,0,-.02,1.56,.655),
           (11.32,0,-.054,1.26,.59),(11.51,0,-.043,.634,.512),(11.69,0,-.047,.494,.469)],
          skin,core,32)
    oval(0,8.35,.748,.038,.057,.013,0xBB7B64,core)

    # Wrap top with two diagonal gathers and cords below the rib band.
    rings([(9.15,0,0,1.14,.757),(9.28,0,0,1.191,.81),(9.43,0,.022,1.21,.817),
           (9.63,0,.047,1.27,.915),(9.75,0,.052,1.304,.936),(10.12,0,.058,1.388,.991),
           (10.45,0,.031,1.39,.888),(10.55,0,.021,1.40,.81)],jersey,back,36,True,.01)
    band(lambda a,t,r:((1.368+r+.053*t)*sin(a),10.36+.19*t+.046*sin(a),
                        .041+(.92-.083*t+r)*cos(a)),binding,back)
    for s in (-1,1):
        wire(piece,[(1.148*sin(a),9.14+s*.35*sin(a)-.088*(1-cos(a)),.748*cos(a))
                    for a in [k*pi/20 for k in range(-20,21)]],.035,tape,core)
        wire(piece,[(1.335*sin(a),9.86+s*.523*sin(a),.04+.986*cos(a)-.13*max(0,s*sin(a)))
                    for a in [k*pi/24 for k in range(-10,11)]],.018,thread,back)
        wire(piece,[(s*.928,10.43,.68),(s*.77,10.88,.689),(s*.465,11.38,.435),
                    (s*.361,11.545,.4),(s*.6,11.55,-.08),(s*.8,11.36,-.57),
                    (s*.845,10.88,-.65),(s*.981,10.38,-.634)],.033,tape,back)
        wire(piece,[(s*.51,11.46,.375),(s*.39,11.15,.66),(s*.13,10.71,.858)],.028,tape,back)

    # Collar and interlocking curb links, with a studded central tab.
    rings([(11.464,0,-.04,.649,.54),(11.532,0,-.04,.595,.534),
           (11.644,0,-.04,.56,.511)],tape,back,28)
    for i in range(20):
        a=i*pi/10
        def at(t):
            u=a+.207*cos(t)
            radius=.636+(-1)**i*.047*sin(t)
            return (radius*sin(u),11.638+.086*sin(t),-.04+radius*.93*cos(u))
        wire(piece,loop(12,at),.024,silver,back,5)
    rings([(10.52,0,.916,.164,.055),(10.84,0,.843,.204,.063),
           (11.21,0,.677,.235,.066),(11.53,0,.485,.279,.068)],binding,back,12)
    for y,z in [(10.69,.955),(10.90,.902),(11.11,.8),(11.32,.697)]:
        for s in (-1,1):
            oval(.102*s,y,z,.035,.038,.031,silver,back)
    wire(piece,loop(20,lambda a:(.113*cos(a),10.544+.118*sin(a),.982-.053*sin(a))),.022,silver,back)

    # Low-slung belt and adjustable straps down to the cut-out thigh panels.
    rings([(6.534,0,-.012,1.38,.77),(6.843,0,-.03,1.54,.9),
           (7.268,0,-.044,1.564,.899),(7.66,0,-.015,1.41,.84),
           (7.939,0,0,1.28,.772)],jersey,hip,32)
    band(lambda a,t,r:((1.503-.21*t+r)*sin(a),7.56+.398*t+.074*(1-cos(a)),
                        (.89-.081*t+r)*cos(a)),binding,hip)
    band(lambda a,t,r:((1.585-.063*t+r)*sin(a),7.17+.234*t+.222*sin(a),
                        (.939-.021*t+r)*cos(a)),tape,hip)
    buckle(.036,7.29,.967,.472,.268,hip)
    for s,tag in [(-1,'.L'),(1,'.R')]:
        thigh,shin,boot='thigh'+tag,'shin'+tag,'boot'+tag
        def leg(p):
            y=p[1]
            if y<1.53: return blend(boot,shin,(y-.84)/.69)
            if y<4.48: return blend(shin,thigh,(y-3.52)/.96)
            return blend(thigh,hip,(y-6.46)/.89)

        rings([(3.12,.975*s,.094,.461,.483),(3.74,.94*s,.19,.444,.481),
               (4,.94*s,.21,.458,.497),(4.38,.929*s,.17,.486,.509),
               (4.8,.883*s,.17,.527,.584),(5.24,.864*s,.12,.593,.653),
               (5.99,.832*s,.088,.658,.724),(6.62,.781*s,.014,.698,.75),
               (7.3,.725*s,-.035,.681,.81)],skin,leg,24)
        band(lambda a,f,t: (s*.784+(.738+t)*sin(a),6.396+.558*f+s*.28*sin(a),
                            (.81+.075*f+t)*cos(a)),jersey,leg)
        band(lambda a,f,t: (s*.82+(.701+t)*sin(a),5.87+.331*f+s*.303*sin(a),
                            .068+(.784+t)*cos(a)),tape,leg)
        wire(piece,[(s*1.155,7.68,.632),(s*1.22,7.11,.616),
                    (s*1.362,6.52,.62),(s*1.364,6.131,.621)],.076,binding,leg)
        buckle(s*1.291,6.652,.727,.214,.294,leg)
        wire(piece,[(s*.55,6.3,.808),(s*.42,5.75,.71),(s*.346,5.41,.601),
                    (s*.389,5.08,.61)],.053,binding,leg)
        buckle(s*.43,5.656,.736,.144,.209,leg)
        # Horizontally quilted shin guards and raised piping along both edges.
        def rib(a,h,r):
            radius=.508+h*.142+r
            return (s*(.925-.055*h)+radius*sin(a),4.12+h*1.28+s*.173*sin(a),
                    .19-.076*h+(radius+.058)*cos(a))
        band(lambda a,t,r:rib(a,t,r+.014),binding,leg,24)
        for i in range(7):
            band(lambda a,t,r:rib(a,(i+t)/7,r+.029+.039*sin(pi*t)),leather,leg,24)
        for j in (-1,1):
            wire(piece,[rib(1.046*j,k/7,.066) for k in range(8)],.026,lug,leg)
        band(lambda a,t,r:rib(a,.92+t*.222,r+.077),tape,leg,28)
        if s>0:
            # The small Namilia label follows the curvature of the left thigh.
            paths={
                'N': [[(0,0),(0,1),(1,0),(1,1)]],
                'A': [[(0,0),(.5,1),(1,0)],[(.21,.38),(.79,.38)]],
                'M': [[(0,0),(0,1),(.5,.4),(1,1),(1,0)]],
                'I': [[(.5,0),(.5,1)]], 'L': [[(0,1),(0,0),(1,0)]]}
            for j,char in enumerate('NAMILIA'):
                for path in paths[char]:
                    wire(piece,[rib((j-3.34)*.139+.094*u+.037*v,.984+.088*v,.111)
                                for u,v in path],.013,0xDFE1E3,leg,5)
        wire(piece,[(s*1.54,5.4,.15),(s*1.51,4.52,.113),(s*1.452,3.8,.02),
                    (s*1.566,3.28,-.026)],.07,jersey,leg)
        buckle(s*1.478,4.058,.175,.164,.208,leg)
        # Bunched cargo cuffs with a slit over each knee.
        x=s*1.034
        rings([(1.18,x,.042,.575,.568),(1.256,x,.041,.75,.721),
               (1.439,x,.097,.788,.737),(1.576,x,.048,.654,.641),
               (1.681,x+s*.04,0,.683,.69),(1.837,x,.054,.775,.717),
               (2.057,x,.041,.681,.69),(2.293,x,0,.698,.73),
               (2.984,x,.079,.586,.626),(3.31,.983*s,.131,.572,.598),
               (3.59,.96*s,.171,.526,.55)],jersey,leg,18,True,.071)
        band(lambda a,t,r:(.967*s+(.568+r)*sin(a),3.45+.292*t+s*.069*sin(a),
                            .161+(.611+r)*cos(a)),binding,leg,20)

        # Platform boots with individual lugs, welt, speed hooks and laces.
        x=s*1.084
        rings([(.09,x,.43,.634,1.175),(.158,x,.42,.675,1.21),
               (.334,x,.407,.667,1.22),(.414,x,.39,.61,1.18)],lug,boot,24,False)
        for j in range(9):
            z=(j-4)*.26
            box(x,.086,z+.418,1.275*(1-(z/1.204)**2)**.5,.166,.19,0x0C0D11,boot)
        rings([(.381,x,.39,.615,1.175),(.435,x,.39,.634,1.188),
               (.465,x,.39,.609,1.17)],thread,boot,24)
        rings([(.426,x,.394,.596,1.165),(.548,x,.405,.586,1.155),
               (.648,x,.33,.559,1.054),(.717,x,.22,.537,.87),
               (.905,x,.046,.483,.64),(1.37,x,0,.45,.501)],leather,boot,22)
        for k in range(5):
            y=.737+k*.104
            z=.938-.172*k+.014*k*k
            for j in (-1,1):
                oval(x+j*.289,y,z,.046,.038,.043,patina,boot)
                wire(piece,[(x+j*.289,y,z),(x,y+.058,z+.091),
                            (x-j*.289,y+.103,z-.118)],.034,tape,boot)
