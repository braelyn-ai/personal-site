"""Layered greenery, from the kitchen herbs to the trees beyond the glass."""
from mesh import *

earth, bark, moss = 0x281a14, 0x725336, 0x53702c
foliage = (0x45723b,0x598845,0x265032,0x315f31,0x346443,0x768c37)
lime = (0x79932c,0x53913e,0x5ba554,0x2d712d,0x64792a,0xacc346)
evergreen = (0x22422c,0x225341,0x21633a,0x27462a,0x346130,0x375c3e)


def vector(a): return V((cos(a),0,sin(a)))


def pot(r,h,paint,ceramic=True):
    finish = GLAZE if ceramic else STUCCO
    lathe(origin,Y,[(0,.64*r),(.1*h,.69*r),(.68*h,.966*r),(.9*h,.983*r),(h,.956*r),
                  (h,.885*r),(.839*h,.87*r)],paint,finish,18)
    tube((0,.85*h,0),(0,.887*h,0),r*.894,earth,MATTE,18)
    if r>.19:
        ring((0,h*.94,0),Y,r*.969,r*.029,tint(paint,.76),finish,18,4)
        lathe(origin,Y,[(.008,.71*r),(.031,.756*r),(.04,.756*r)],tint(paint,.9),finish,18)


def blade(a,b,r,width,sag,color,vein=False,sections=5):
    """Fold a tapering leaf around the midrib. Turn one edge toward light."""
    r = r.normalized()*width
    turn = Y*uniform(-.45,.45)*width
    rows, ribs = [],[]
    for i in range(sections+1):
        t = i/sections
        mid = a.lerp(b,t)+Y*(4*t*(1-t)*sag)
        ribs.append(mid)
        size = .013+.987*sin(pi*t)**.736*(1.17-.34*t)
        left,right = r*.454+turn,r*.454-turn
        rows.append([mid-(left+Y*width*.17)*size,mid,mid+(right-Y*width*.14)*size])
    strip(rows,color,LEAF,True)
    if vein:
        curve(ribs[:sections],width*.009,tint(color,1.51),LEAF,4)


def paradise(size,paint):
    """Strelitzia with arcing stems and several angular orange flowers."""
    h, r = size*.199, size*.124
    pot(r,h,paint,paint!=clay)
    for k in range(15):
        a = k*2.399963
        d, w = vector(a),vector(a+pi/2)
        q = (k+.2)/15
        stem = d*.29*r+Y*(.85*h)
        root = d*size*(.15-.139*q)+Y*size*(.29+q*.378+uniform(-.06,.07))
        tip = root + d*size*(.255-q*.178) + Y*size*(-.068+.429*q+uniform(-.037,.037))
        curve([stem,stem.lerp(root,.5)-d*size*.023,root],size*.0054,moss,LEAF,5)
        color = choose(evergreen+foliage)
        blade(root,tip,w,size*uniform(.081,.129),size*uniform(.026,.079),color,True,8)
    for k in range(3):
        d = vector(k*2.09)
        a = d*.61*r+Y*h*.871
        b = d*r*1.135 + Y*size*uniform(.57,.77)
        tube(a,b,size*.0047,moss,LEAF,6)
        for j in range(4):
            q = .237+j*.244
            tube(b,b+d*q*size*.078+Y*size*(.105-.096*q),.014*size,
                 choose((0xfa5913,0xda490d,0xf99812)),MATTE,5,.001)


def palm(size,paint):
    h = .183*size
    pot(size*.113,h,paint,False)
    for k in range(12):
        d = vector(k*2.39996)
        w = Y.cross(d)
        t = k/12
        a = d*size*.032+Y*h*.88
        b = d*size*(.484-.329*t)+Y*size*(.254+t*.71)
        def arc(v): return a.lerp(b,v) + Y*size*(.74*v*(1-v))-d*size*(.241*v*(1-v))
        stem = [arc(i/9) for i in range(10)]
        curve(stem,[size*(.0051-.0047*i/9) for i in range(10)],moss,LEAF,5)
        color = choose(foliage)
        for i in range(9):
            u=.314+i*.078
            length=size*(.181-.122*u)*uniform(.904,1.113)
            for s in (-1,1):
                p=arc(u+s*.012)
                q=p+(d*.53+w*.839*s-Y*.48)*length
                blade(p,q,d,length*.224,length*.16,tint(color,uniform(.77,1.21)),False,3)


def herbs(size,paint=milk):
    pot(size*.272,size*.343,paint)
    for i in range(16):
        d=vector(i*2.3996)
        a = d*size*.077+Y*size*.29
        b = size*(d*uniform(.09,.439)+Y*uniform(.401,1.04))
        blade(a,b,Y.cross(d),size*uniform(.073,.159),size*.118,choose(foliage+lime),False,4)


def trailing(p,drop,r=.23,paint=milk,mount=0):
    with group(None,p):
        pot(r,r*1.21,paint)
        if mount:
            a = V((0,mount,0))
            b = V((0,r*2.63,0))
            tube(a,b,.007,ink,STEEL,6)
            for i in range(3):
                tube(b,vector(i*tau/3)*r+Y*r,.005,brass,STEEL,5)
        for i in range(8):
            d = vector(i*tau/8)
            start = Y*r*1.16
            tip = d*r*1.41+Y*r
            tendril = [start,start.lerp(tip,.5)+Y*r*.63,tip]
            count = max(4,int(drop/r*uniform(1.33,2.52)))
            length = drop*uniform(.38,1.26)
            color = choose(foliage+lime)
            w = Y.cross(d)
            for j in range(count):
                v = (j+1)/count
                a = tendril[-1]
                b = tip + w*(r*.36*sin(9*v+i)) + d*r*.25*sin(8*v) - Y*(length*v)
                tendril.append(b)
                s = 1 if j%2 else -1
                end = a + (s*.52*w + d*.23 - Y*.63)*r*uniform(.55,1.03)
                blade(a,end,d*.31+w*s,r*uniform(.315,.648),r*.112,tint(color,uniform(.79,1.21)),False,3)
            curve(tendril,.0037,moss,LEAF,4)
            blade(start,tip+Y*uniform(.07,.23),w,r*.69,r*.256,choose(lime))


def ficus(size, paint):
    pot(size*.114,size*.18,paint,False)
    start = Y*size*.147
    for j in range(4):
        d = vector(j*2.3996)
        w = Y.cross(d)
        low = start + d*size*.033
        high = Y*size*(.65+j*.089)+d*size*.103
        curve([low,low.lerp(high,.51)-w*size*.047,high],[size*.014,size*.011,size*.004],bark,TIMBER,7)
        for k in range(9):
            a=low.lerp(high,.39+.072*k)-w*size*(.038-.004*k)
            axis = vector(k*2.399+j)
            branch = a + (axis*uniform(.43,1)+Y*.49)*size*(.2-.009*k)
            tube(a,branch,.0056*size,bark,TIMBER,5,.002*size)
            for i in range(6):
                dv = vector(i*2.399+k*2.17)
                base = a.lerp(branch,.36+.128*i)
                tip = base + (dv*uniform(.62,1.22)+Y*uniform(-.57,.79))*size*.102
                blade(base,tip,Y.cross(dv),size*.064,size*.025,choose(evergreen+foliage),False,4)


def tree(base,height):
    # Sparse outer crowns break up the sash shadows. Avoid a solid mass
    # in front of the glazing, particularly at eye level.
    with group(None,base):
        trunk=V((uniform(-.28,.28),height*.62,uniform(-.32,.32)))
        curve([origin,trunk*.476+X*.115,trunk],[.241,.132,.076],bark,TIMBER,8)
        for i in range(13):
            d = vector(i*2.399)
            u = uniform(.3,1)
            a = trunk*u
            b = a + d*uniform(.93,2.38)+Y*uniform(1.11,2.37)
            curve([a,a.lerp(b,.6)-Y*.3,b],[.076,.042,.019],bark,TIMBER,6)
            for j in range(8):
                leafdir = vector(uniform(0,tau))
                shoot = b+leafdir*uniform(.18,.972)+Y*uniform(-.54,.8)
                tube(a.lerp(b,.84),shoot,.021,bark,TIMBER,4,.008)
                for k in range(9):
                    w = vector(uniform(0,tau))
                    p = shoot+w*uniform(0,.29)+Y*uniform(-.22,.19)
                    end = p+w*uniform(.11,.38)-Y*uniform(-.1,.207)
                    width = Y.cross(w)*uniform(.059,.14)
                    mid = p.lerp(end,.39)+Y*.065
                    mesh([p,mid-width,end,mid+width],[(0,1,2),(2,3,0)],choose(foliage),LEAF)


def build_garden():
    for label,plants in [
        ('Windowsill',[(8.569,-1.06,3.54,ficus,milk),(7.329,-.796,1.81,paradise,clay),
                       (8.977,-3.557,1.412,palm,0xbb976a),(8.766,-10.318,2.735,paradise,milk),
                       (7.802,-11.401,1.38,palm,clay)]),
        ('ListeningGarden',[(-6.932,-6.184,2.23,palm,clay),(-6.851,-.699,2.931,paradise,0x15676a),
                           (-5.984,-.545,1.014,herbs,clay),(-3.17,-.74,2.467,ficus,milk),
                           (-2.158,-.592,1.38,paradise,clay)]),
        ('GalleryFern',[(-6.384,-11.865,2.041,paradise,clay),(-6.791,-11.293,1.421,palm,0x305b50),
                        (2.647,-12.208,1.498,paradise,0xb3673c),(1.371,-.546,1.418,palm,clay)]),
    ]:
        with group(label):
            for x,z,h,fn,paint in plants:
                with group(None,(x,0,z)): fn(h,paint)
    with group('Trails'):
        for i,(x,y,z,drop) in enumerate((
                (-7.38,4.295,-11.054,2.01),(-3.755,3.807,-12.441,.807),(-1.26,3.873,-12.467,1.823),
                (-8.742,3.21,-1.37,.97),(-8.502,3.43,-4.786,1.34),
                (8.67,4.163,-3.569,2.03),(8.814,4.214,-7.2,1.678),(8.34,3.238,-11.529,1.158),
                (.41,3.531,-12.411,1.61),(3.923,4.527,-12.222,1.919),(7.314,3.961,-12.394,1.231))):
            trailing((x,y,z),drop,.215 if i%2 else .254,clay if i%3==0 else milk,7.398-y)
        for j in range(2):
            with group(None,(8.897,1.016,-3.011-j*.929)):
                herbs(uniform(.267,.586),choose((milk,clay,graphite)))
    # These are genuine shadow casters, separate from the skyline.
    with group('Garden'):
        for x,z,h in ((12.71,-4.2,6.1),(13.72,-12.96,8.52),(3.47,-16.97,6.31)):
            tree((x,-1.269,z),h)
