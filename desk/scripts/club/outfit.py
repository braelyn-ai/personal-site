"""First-person kit. Panels, hardware, linings and shoes share the dance rig."""
from math import asin, cos, exp, sin, pi
from hands import wire, loop, silver, patina
from kicks import platforms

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

    rings([(7.44,0,-.017,1.37,.78),(7.94,0,0,1.24,.748),(8.11,0,.012,1.169,.742),
           (8.29,0,.03,1.114,.716),(8.395,0,.029,1.079,.698),
           (8.63,0,.012,1.028,.688),(8.84,0,.018,1.034,.689),
           (9.13,0,.006,1.101,.714),(9.31,0,0,1.138,.731)],skin,core,52)
    oval(0,8.331,.743,.035,.069,.011,0xC18172,core)
    oval(-.006,8.346,.75,.023,.042,.005,0x80483E,core)

    # Fit the wrap and the skin above it as a continuous surface. A shallow
    # bridge of stretched jersey spans the sternum. It relaxes towards the
    # rib band and blends into the upper chest at the bound edge.
    def chest(x,y):
        left = exp(-((x+.644)/.483)**2)
        right = exp(-((x-.644)/.483)**2)
        peak = 10.075-.021*x
        slope = .583 if y>peak else .443
        volume = .442*(left+right)*exp(-((y-peak)/slope)**2)
        bridge = .097*exp(-(x/.371)**2-((y-10.01)/.406)**2)
        return volume+bridge

    # Height, half width, depth of ribs, centre and the pull from the side
    # seams. More rings along the top avoid a faceted silhouette at the eye.
    wrap = [(9.127,1.152,.759,.0,0),(9.18,1.183,.792,.007,0),(9.243,1.197,.79,.012,0),
            (9.306,1.198,.784,.009,0),(9.41,1.22,.813,.016,.005),
            (9.46,1.241,.825,.015,.013),(9.511,1.234,.794,.015,-.004),
            (9.58,1.246,.796,.016,0),(9.653,1.276,.811,.02,.008),
            (9.74,1.303,.818,.018,.012),(9.795,1.317,.81,.015,-.007),
            (9.86,1.335,.814,.018,.004),(9.94,1.355,.812,.02,0),
            (10.02,1.365,.809,.02,0),(10.1,1.378,.808,.023,0),
            (10.18,1.386,.805,.023,.001),(10.26,1.39,.803,.021,.006),
            (10.34,1.391,.8,.019,0),(10.416,1.388,.8,.014,0),
            (10.471,1.386,.795,.015,0),(10.514,1.386,.795,.015,0)]
    collar = [(10.57,1.373,.779,.012),(10.637,1.372,.774,.009),
              (10.699,1.376,.771,.004),(10.78,1.393,.762,-.002),
              (10.862,1.463,.745,-.011),(10.946,1.542,.72,-.016),
              (11.03,1.602,.696,-.023),(11.13,1.615,.658,-.03),
              (11.226,1.57,.62,-.04),(11.283,1.528,.589,-.042),
              (11.325,1.458,.572,-.044),(11.35,1.345,.566,-.044),
              (11.371,1.207,.561,-.044),(11.395,1.078,.555,-.043),
              (11.43,.912,.533,-.044),(11.48,.746,.517,-.044),
              (11.573,.534,.474,-.047),(11.69,.494,.469,-.047)]
    def cut(a):
        return -.043*sin(a)-.024*cos(a*4)*max(0,cos(a))-.021*sin(a)**2

    def top(a,layer):
        y,w,d,z,gather = wrap[layer]
        hem = max(0,1-(y-9.127)/.69)
        y += cut(a)*max(0,(y-9.88)/.634)+hem*(.111*sin(a)+.03*cos(2*a+.41))
        slack = gather*(.72+.75*sin(a*4+8*y))+.004*sin(6*a+y*4)
        x = (w+slack)*sin(a)
        return (x,y,z+(d+slack)*cos(a)+chest(x,y)*min(1,max(0,cos(a)*2)))

    def neckline(a,layer):
        if not layer:
            return top(a,-1)
        y,w,d,z = collar[layer-1]
        y += cut(a)*max(0,(10.79-y)/.276)
        x = w*sin(a)
        return (x,y,z+d*cos(a)+chest(x,y)*min(1,max(0,cos(a)*2)))

    count = 88
    def surface(n,fn,color):
        pts = [fn(k*pi*2/count,j) for j in range(n) for k in range(count)]
        quads = []
        for j in range(n-1):
            for k in range(count):
                i,m = j*count+k,j*count+(k+1)%count
                quads.append((i,m,m+count,i+count))
        piece(pts,quads,color,back)

    surface(len(wrap),top,jersey)
    surface(len(collar)+1,neckline,skin)
    # Close the neck in the source model, too.
    rim = [neckline(k*pi*2/count,len(collar)) for k in range(count)]
    piece(rim,[tuple(range(count))],skin,back)
    for j,w,c in [(0,.032,binding),(1,.008,thread),(-2,.012,thread),(-1,.026,binding)]:
        wire(piece,loop(count,lambda a:top(a,j)),w,c,back)
    for s in (-1,1):
        def cord(a):
            y=9.082+s*.347*sin(a)-.093*(1-cos(a))
            return ((1.046+.264*max(0,y-8.74))*sin(a),y,.011+(.721+.08*max(0,y-8.85))*cos(a))
        wire(piece,loop(64,cord),.034,tape,core)
        # Run the two fine halter straps along the actual contour. They
        # catch the binding as it rises over the bust and wrap the collar.
        strap,inside = [],[]
        for j,(y,w,_,_) in enumerate([(10.514,1.386,0,0)]+collar):
            if y>11.49:
                break
            a = asin(s*(.912-.488*(y-10.51))/w)
            x,h,z = neckline(a,j)
            strap.append((x,h,z+.018))
            if y>10.655:
                t = asin(s*(.131+.452*(y-10.655))/w)
                x,h,z = neckline(t,j)
                inside.append((x,h,max(z+.022,.868-.465*(y-10.655))))
        strap += [(s*.362,11.538,.401),(s*.51,11.536,.206),(s*.63,11.534,-.074),
                  (s*.693,11.44,-.427),(s*.732,11.338,-.56),
                  (s*.863,10.846,-.653),(s*.981,10.38,-.6)]
        wire(piece,strap,.025,tape,back)
        wire(piece,inside,.022,tape,back)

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
    rings([(10.552,0,.941,.143,.05),(10.84,0,.827,.171,.058),
           (11.21,0,.653,.197,.058),(11.53,0,.484,.231,.062)],binding,back,20)
    for y,z in [(10.703,.94),(10.91,.854),(11.12,.756),(11.33,.653)]:
        for s in (-1,1):
            oval(.078*s,y,z,.029,.03,.027,silver,back,12)
    wire(piece,loop(32,lambda a:(.105*cos(a),10.53+.111*sin(a),.998-.043*sin(a))),.019,silver,back,8)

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
        rings([(1.36,x,.014,.556,.534),(1.43,x,.022,.696,.638),
               (1.571,x,.062,.776,.673),(1.636,x,.048,.642,.596),
               (1.729,x+s*.04,0,.683,.69),(1.85,x,.054,.775,.717),
               (2.057,x,.041,.681,.69),(2.293,x,0,.698,.73),
               (2.984,x,.079,.586,.626),(3.31,.983*s,.131,.572,.598),
               (3.59,.96*s,.171,.526,.55)],jersey,leg,18,True,.071)
        band(lambda a,t,r:(.967*s+(.568+r)*sin(a),3.45+.292*t+s*.069*sin(a),
                            .161+(.611+r)*cos(a)),binding,leg,20)

        platforms(piece, oval, s, boot)
