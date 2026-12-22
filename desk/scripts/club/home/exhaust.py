"""Right-hand systems. Coordinates relative to the engine, measured in metres."""
from mesh import *

titanium, weld, burnish = 0xc3bdb3, 0x997756, 0xa59c8d


def bend(points, radii, seams):
    """Butt joints and heat discolouration on the mandrel bends."""
    curve(points, radii, burnish, SATIN, 18)
    for i in seams:
        axis = (V(points[i+1]) - V(points[i-1])).normalized()
        r = radii[i]
        lathe(points[i], axis, [(-.004,r), (-.002,r+.001), (.003,r+.001), (.007,r)], weld, SATIN, 18, False)
        ring(points[i], axis, r+.0009, .0014, 0x897262, CHROME, 18, 5)


def tension_spring(a,b):
    # The hooks sit inside small welded loops, with a black sleeve over the coil.
    axis = (b-a).normalized()
    u,v = axis_frame(axis)
    curve([a+u*.002, a+u*.007, a+axis*.006+u*.01, a+axis*.012+u*.007], .0012,steel,CHROME,5)
    curve([b+u*.002, b+u*.007, b-axis*.006+u*.01, b-axis*.012+u*.007], .0012,steel,CHROME,5)
    p,q = a+axis*.011+u*.007,b-axis*.011+u*.007
    curve([p.lerp(q,i/96)+(u*cos(i*pi/3)+v*sin(i*pi/3))*.004 for i in range(97)],
          .00115,alloy,CHROME,4)
    tube(p.lerp(q,.23),p.lerp(q,.82),.0056,ink,RUBBER,10)


def sleeve(start,axis,r0,r1,length,mark,area,angle=0):
    """Wrap the transfer and two rows of hollow rivets onto the tapered can."""
    up = axis.cross(-X).normalized()
    out = up.cross(axis)
    def wall(t,a,extra):
        return start+axis*t+(out*cos(a)+up*sin(a))*(r0+(r1-r0)*t/length+extra)
    lathe(start,axis,[(0,r0-.002),(.002,r0),(length-.002,r1),(length,r1-.001)],
          titanium,SATIN,40,False)
    x,y,w,h = mark
    left,right,arc = area
    grid = [(i/8,j/14) for j in range(15) for i in range(9)]
    mesh([wall(left+(right-left)*u,angle+arc*(.5-v),.00065) for u,v in grid],
         quads(15,9),0xffffff,DETAIL,True,[(x+u*w,y+v*h) for u,v in grid])
    for t in (.012,length-.013):
        for i in range(6):
            a = (i+.5)*tau/6
            p = wall(t,a,-.0006)
            d = out*cos(a)+up*sin(a)
            lathe(p,d,[(0,.0056),(.0018,.0056),(.0029,.0038),(.0026,.0019)],bright,CHROME,10,False)
            tube(p,p+d*.00255,.0021,ink,STEEL,8)
    return up,out


def gp2():
    # The short link turns out below the right footrest then follows
    # the swingarm. The tab picks up the bottom rearset bolt.
    start = V((-.234,.267,-.398))
    axis = V((-.084,.438,-.895)).normalized()
    bend([(-.073,.19,-.101),(-.137,.19,-.151),(-.186,.191,-.201),
          (-.209,.2,-.25),(-.222,.218,-.297),start-axis*.073,start-axis*.037,start+.018*axis],
         [.038,.037,.036,.035,.036,.037,.039,.043],(2,4,6))
    lathe(start,axis,[(-.051,.039),(-.047,.042),(-.015,.043),(-.005,.051),(0,.059)],
          burnish,SATIN,32,False)
    ring(start-axis*.043,axis,.0415,.0013,steel,CHROME,26,5)
    beam((-.221,.236,-.305),(-.192,.313,-.242),.033,.006,burnish)
    tube((-.186,.312,-.242),(-.216,.312,-.242),.009,steel,CHROME,8)
    beam((-.187,.312,-.242),(-.156,.335,-.21),.024,.008,graphite)
    length = .2
    up,out = sleeve(start,axis,.058,.065,length,(1029,1544,372,116),(.173,.023,1.05),.035)
    for a in (1.13,-1.25):
        d = up*sin(a)+out*cos(a)
        tension_spring(start-.07*axis+d*.036,start+.009*axis+d*.058)

    # A thin black slash cut, with a return lip and a deep, open bore.
    tip = start+axis*length
    ring(tip,axis,.064,.0012,steel,CHROME,32,5)
    rows = []
    for t,skew,r in ((-.002,0,.064),(.002,0,.065),(.014,.011,.063),
                     (.016,.012,.06),(.016,.012,.053),(.012,.012,.0515),(-.103,0,.047)):
        rows.append([tip+axis*(t+skew*sin(a))+(out*cos(a)+up*sin(a))*r
                     for a in (tau*i/36 for i in range(37))])
    strip(rows,0x1b1b1d,STEEL,True)
    tube(tip-axis*.107,tip-axis*.099,.049,0x090809,RUBBER,28)
    ring(tip-axis*.063,axis,.048,.0018,graphite,STEEL,32,5)


def grille(p,axis,r):
    """Shallow domed perforated insert tucked under the rolled outlet."""
    u,v = axis_frame(axis)
    def point(x,y):
        return p+axis*(.006-.012*(x*x+y*y)/(r*r))+u*x+v*y
    cell = .0059
    for i in range(-6,7):
        x = cell*1.5*i
        for j in range(-5,6):
            y = cell*sqrt(3)*(j+.5*(i%2))
            if x*x+y*y>(r+cell)**2: continue
            # Trim the outer course of the mesh to the mouth.
            row = []
            for size,sink in ((cell,0),(.00495,0),(.0048,.0022)):
                for k in range(7):
                    a = k*pi/3
                    xx,yy = x+size*cos(a),y+size*sin(a)
                    f = min(1.,r/sqrt(xx*xx+yy*yy))
                    row.append(point(f*xx,f*yy)-axis*sink)
            mesh(row,quads(3,7),[0xd7d5cc]*6+[graphite]*6,SATIN)


def evolution():
    # LC8 two-into-one collector. Both headers flow into a resonator
    # under the engine. A low, short link leaves the single-sided hub clear.
    lathe((-.017,.191,-.044),Z,[(-.164,.036),(-.118,.059),(-.091,.066),
          (.056,.067),(.095,.06),(.128,.047)],burnish,SATIN,22)
    for z in (-.139,.018):
        ring((-.017,.191,z),Z,.066,.0026,steel,CHROME,22,5)
    bend([(-.132,.197,-.101),(-.104,.198,-.047),(-.056,.191,-.003)],
         [.026,.026,.03],(1,))
    start = V((-.211,.221,-.335))
    axis = V((-.139,.471,-.871)).normalized()
    bend([(-.014,.191,-.177),(-.054,.185,-.218),(-.108,.185,-.236),
          (-.156,.187,-.247),(-.194,.197,-.28),start-axis*.028,start+.013*axis],
         [.037,.034,.033,.033,.034,.035,.039],(1,3,5))
    # Heel guard, attachment flange and slotted mounting lug.
    beam((-.193,.248,-.316),(-.166,.344,-.231),.009,.047,steel)
    tube((-.161,.331,-.246),(-.205,.331,-.246),.013,steel,STEEL,10)
    tube((-.205,.331,-.246),(-.209,.331,-.246),.007,alloy,CHROME,6)
    lathe(start,axis,[(-.015,.035),(-.01,.04),(-.003,.045),(.002,.047)],weld,SATIN,24,False)
    length = .164
    up,out = sleeve(start,axis,.046,.069,length,(8,1769,256,256),(.143,.046,1.81),.14)
    tip = start+axis*length
    ring(tip,axis,.068,.0018,alloy,CHROME,38,5)
    # Twelve pressed flutes run around the cap, with a narrow polished rim.
    rows = []
    for t,r,press in ((0,.068,0),(.006,.068,0),(.008,.0678,.0022),(.023,.062,.0027),
                      (.026,.06,0),(.03,.055,0),(.032,.052,0),(.033,.051,0)):
        rows.append([tip+axis*t+(out*cos(a)+up*sin(a))*(r-press*min(1.,max(0.,cos(12*a)*2)))
                     for a in (tau*i/96 for i in range(97))])
    strip(rows,titanium,SATIN,True)
    lathe(tip,axis,[(.032,.051),(.034,.051),(.035,.05),(.034,.048),
          (.031,.048),(-.006,.049)],burnish,CHROME,40,False)
    tube(tip-axis*.01,tip+.003*axis,.057,0x070709,RUBBER,32)
    grille(tip+axis*.023,axis,.0485)
