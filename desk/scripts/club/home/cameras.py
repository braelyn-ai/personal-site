"""The camera shelf opposite the end of the sofa. Measurements in millimetres."""
from mesh import *

black, enamel, rubber, satin = 0x121417, 0x24272b, 0x222226, 0x393b40
silver, aluminium, champagne = 0xd6d5d0, 0xaaaeb2, 0xd9c9ad
glass = 0x153144

# On the detail sheet, shared with the gauges and the small workshop labels.
fuji, nikon, minolta, xt5 = (1328,790,224,42), (1560,790,134,42), (1702,790,204,42), (1914,790,120,42)
olympus, gr, alpha, lcd = (1328,1020,204,78), (1540,1020,80,54), (1628,1020,92,42), (1728,1020,130,48)
film_color, film_bw = (1328,1106,108,116), (1444,1106,106,116)
mode, shutter, iso, speed = [(1558+i*124,1106,116,116) for i in range(4)]


def badge(p,w,h,area,**angles):
    placard(p,w,h,area,kind=DETAIL,**angles)


def shell(rows,color,kind=PLASTIC):
    """Horizontal sections of a moulding. Each row gives y, width, depth,
    corner radius, and the x/z offset of that section."""
    points = []
    for y,w,d,r,x,z in rows:
        for i in range(4):
            cx = x+(1 if i in (0,3) else -1)*(w/2-r)
            cz = z+(1 if i<2 else -1)*(d/2-r)
            for j in range(4):
                a = pi/2*(i+j/3)
                points.append((cx+r*cos(a),y,cz+r*sin(a)))
    faces = [(a,a+16,b+16,b) for k in range(0,len(points)-16,16)
             for i in range(16) for a,b in [(k+i,k+(i+1)%16)]]
    faces.extend([tuple(range(16)),tuple(range(len(points)-1,len(points)-17,-1))])
    mesh(points,faces,color,kind,[True]*(len(faces)-2)+[False,False])


def body(x,y,z,w,h,d,r,color,kind=PLASTIC):
    shell([(y,w,d,r,x,z),(y+h,w,d,r,x,z)],color,kind)


def grip(p,axis,r,h,color,kind,count):
    # A shallow fluted edge catches light as the body turns.
    u,v = axis_frame(axis)
    edges = [u*cos(i*pi/count)+v*sin(i*pi/count) for i in range(2*count)]
    points = [V(p)+axis*y+edge*(r if i%2 else r*.962)
              for y in (0,h) for i,edge in enumerate(edges)]
    n = len(edges)
    mesh(points,[(i,j,n+j,n+i) for i in range(n) for j in [(i+1)%n]]+
         [tuple(reversed(range(n))),tuple(range(n,2*n))],color,kind)


def dial(x,y,z,r,h,color,face=None):
    tube((x,y-.5,z),(x,y+1,z),r-.4,black,STEEL,22)
    grip((x,y+1,z),Y,r,h-1,color,STEEL,32)
    tube((x,y+h,z),(x,y+h+.35,z),r-1.1,color,STEEL,28)
    if face:
        badge((x,y+h+.5,z),1.78*r,1.78*r,face,tilt=-pi/2)


def lugs(x,y):
    for side in (-1,1):
        tube(((x-2)*side,y,1),((x+1)*side,y,1),3.1,silver,CHROME,12)
        ring(((x+2.3)*side,y-3.6,1),Z,4.2,.73,aluminium,CHROME,14,4)


def finder(x,y,z,w,h,d,paint,label,brand_width):
    # Tapered viewfinder housing, front plate, accessory shoe and eyecup.
    shell([(y,w,d,2,x,z),(y+h*.45,w-2,d,2,x,z),
           (y+h-2,w*.69,d-5,2,x,z-1.5),(y+h,w*.6,d-9,1.5,x,z-2)],paint,STEEL)
    face = z+d/2
    box(x,y+h*.32,face,w*.86,h*.52,1.4,paint,STEEL,.6)
    badge((x,y+h*.32,face+.92),brand_width,h*.29,label)
    box(x,y+h+.3,z-6,19,1,18,black)
    for s in (-1,1):
        box(x+8*s,y+h+1.4,z-6,3,1.8,18,aluminium,STEEL)
    for i in range(-1,2):
        tube((x+i*4,y+h,z-8),(x+i*4,y+h+1,z-8),1.2,brass,STEEL,8)
    back = z-d/2
    box(x,y+h*.26,back,28,18,10,black,RUBBER,3)
    box(x,y+h*.26,back-5,18,11,1,satin,STEEL)
    box(x,y+h*.26,back-5.7,14,8,1,glass,GLAZE)


def element(z,r,tint):
    # Recessed glass, dark pupil and the edge of a second coated element.
    lathe(origin,Z,[(z-2,r),(z,r),(z+.38,r*.84),(z+.68,r*.66)],tint,LENS,32)
    ball((0,0,z+.62),(r*.72,r*.72,r*.18),0x0d1523,GLAZE,32,12)
    ring((0,0,z+.34),Z,r*.88,.034*r,0x546779,LENS,28,4)


def prime(x,y,start,model):
    # XF 35/2, Minolta AF 50/1.4 and Nikkor 50/1.8, in that order.
    r,front,opening,tint = [(29,46,12,0x225472),(33,44,19,0x423e79),(32,39,16,0x334986)][model]
    with group(None,(x,y,start)):
        lathe(origin,Z,[(-5,r-1),(0,r+1),(2,r+1),(3,r-1)],aluminium,STEEL,32)
        lip = [22,31,30][model]
        lathe(origin,Z,[(2,r-2),(4,r-.5),(13,r-.5),(16,r-2),(front-18,lip-.5),
                        (front-5,lip-.5)],enamel,PLASTIC,36)
        if model==0:
            grip((0,0,5),Z,r+.25,6,black,RUBBER,58)
            tube((0,0,26),(0,0,27),lip+1,aluminium,STEEL,36)
            tube((0,0,27),(0,0,30),lip+.2,black,STEEL,36)
            box(0,r,12,1,1,3,bright)
        elif model==1:
            box(0,32,14,24,2.4,10,black,RUBBER,1)
            box(0,33.3,14,20,.7,7,glass,GLAZE)
            box(0,33.7,14,.8,.42,6,amber)
            tube((0,0,3),(0,0,4.2),r+.15,red,STEEL,32)
        else:
            grip((0,0,4),Z,r+.2,5,black,RUBBER,42)
            tube((0,0,11),(0,0,14),r+.25,silver,STEEL,36)
            for i,c in enumerate((amber,bright,0x5592eb,red,bright,amber,bright)):
                with group(None,roll=(i-3)*.23):
                    box(0,r,10,1.4,1,2.3,c)
        if model!=1:
            for i in range(-9,10):
                with group(None,roll=i*.082):
                    box(0,r-.45,14,1.3 if i%2 else .65,.92,2.4 if i%2 else 1.4,bright)
        grip((0,0,front-17),Z,lip+1,13,rubber,RUBBER,76)
        tube((0,0,front-5),(0,0,front-3.8),lip+.65,satin,STEEL,40)
        lathe(origin,Z,[(front-5,lip),(front,lip),(front+.6,lip-1),
                        (front+.6,lip-1.8),(front-1,lip-2),(front-1,opening),
                        (front-5,opening-1)],black,PLASTIC,40,False)
        # A transparent annulus leaves the optical centre uncovered.
        badge((0,0,front-.68),2*(lip-2),2*(lip-2),(1328+178*model,842,168,168))
        element(front-4,opening,tint)
        ball((-r*.76,r*.65,5),(1.3,1.3,1.3),0xfe5021)


def screen(x,y,z,w,h):
    box(x,y,z,w,h,3,rubber,RUBBER,1)
    box(x,y,z-1.56,w-4,h-4,.6,black,STEEL)
    box(x,y,z-2,w-8,h-8,.55,0x111823,LENS)


def buttons(x,y,z,n):
    for i in range(n):
        lathe((x,y-i*10,z),-Z,[(-1,3.55),(1.4,3.55),(2.3,2.85)],enamel,PLASTIC,12)
        if i==0:
            ring((x,y,z-2.36),Z,1.35,.35,bright,MATTE,10,4)
        else:
            box(x,y-i*10,z-2.45,2.4,.74,.3,aluminium)
            if i==1:
                box(x,y-i*10,z-2.45,.74,2.4,.3,aluminium)


def selector(x,y,z):
    with group(None,(x,y,z)):
        grip(origin,-Z,10.5,2.6,enamel,STEEL,30)
        tube((0,0,-2.6),(0,0,-3.3),9.75,satin,PLASTIC,24)
        tube((0,0,-3.3),(0,0,-4),5.4,black,STEEL,20)
        for i in range(4):
            with group(None,roll=i*pi/2):
                box(0,7.5,-3.45,2.3,.82,.39,bright)
                box(5.4,5.4,-3.45,.5,2.4,.35,black)


def film_door(w,y,z):
    for s in (-1,1):
        tube((w*s,6,z),(w*s,y,z),1.2,black,RUBBER,10)
        for h in (9,y-4):
            tube((w*s,h,z),(w*s,h+3,z),1.4,steel,STEEL,10)
    box(0,y,z,w*2,.75,.66,black)


def x_t5():
    body(0,0,0,129,4,42,7,silver,STEEL)
    body(0,3,0,129,59,42,7,rubber,HIDE)
    shell([(0,27,42,9,-50,10),(5,30,45,11,-49,12),
           (32,29,44,12,-49.5,12),(57,33,45,11,-48,11),
           (64,30,44,10,-49,9)],rubber,HIDE)
    body(0,62,0,128.8,11,42.4,6,silver,STEEL)
    body(-49,62,10,30,10,43,9,silver,STEEL)
    box(-48,65,31.7,19,5.5,2,black,RUBBER,.85)
    grip((-48,63,26),Y,7,4,satin,STEEL,28)
    finder(10,68,0,49,21,51,silver,fuji,30)
    dial(-52,72,-8,10,5,silver,iso)
    dial(-25,73,3,13,9,silver,shutter)
    dial(46,73,1,13,9,silver,iso)
    dial(-48,72,17,7,3,satin)
    tube((-48,75,17),(-48,78,17),5.2,silver,CHROME,20)
    # Front remote socket, focus mode switch, release and AF lamp.
    for x,y,r,d in [(-23,54,4,23.5),(-16,12,5,24),(49,13,6,24),(51,53,4,23),(-23,67,3,22)]:
        tube((x,y,20),(x,y,d),r+.7,aluminium,STEEL,20)
        tube((x,y,d),(x,y,d+.7),r-.34,amber if y==67 else black,RUBBER,20)
    box(49,16,25,2.1,10,1,graphite)
    badge((46,67.1,21.45),16,3.8,xt5)
    prime(10,35,27,0)
    screen(16,30,-22,79,52)
    buttons(-54,49,-21,3)
    buttons(-33,50,-21,2)
    buttons(55,66,-21,1)
    buttons(45,66,-21,1)
    selector(-41,18,-21)
    box(-48,65,-21,18,6,2,satin,RUBBER,.75)
    grip((-48,63,-17),Y,7,4,black,STEEL,26)
    lugs(64,65)


def nikon_fe():
    body(0,0,0,142,6,39,13,silver,STEEL)
    body(0,6,0,141,49,38.5,13,black,HIDE)
    body(0,55,0,141,15,39,13,silver,STEEL)
    body(9,53,1,52,15,51,3,aluminium,STEEL)
    box(9,32,23,55,61,13,silver,STEEL,3)
    finder(9,63,2,46,24,51,silver,nikon,28)
    dial(-24,70,0,12,8,enamel,speed)
    dial(-50,70,0,10,4,silver)
    tube((-50,74,0),(-50,77,0),6,satin,STEEL,24)
    with group(None,(-50,0,0),yaw=.36):
        box(-9,74,0,27,2.8,7,aluminium,STEEL,1)
        box(-21,74,0,10,4,8,black,RUBBER,1.3)
    dial(51,70,0,14,4,silver,iso)
    tube((51,74.5,0),(51,77,0),10,enamel,STEEL,24)
    box(51,77,0,5,1.5,17,silver,STEEL,.6)
    tube((-46,69,11),(-46,74,11),4.5,aluminium,STEEL,16)
    tube((-46,74,11),(-46,74.6,11),1.5,black,STEEL,10)
    prime(9,35,31,2)
    tube((-29,21,19),(-29,21,25),5.7,silver,STEEL,18)
    tube((-29,21,25),(-29,21,26),4.95,black,HIDE,18)
    box(-29,32,22,4.7,18,4,black,STEEL,.7)
    box(-29,37,24.3,1.5,6,1,amber)
    tube((52,62,19),(52,62,23),4,silver,STEEL,18)
    tube((52,62,23),(52,62,23.4),2,enamel,STEEL,16)
    # Steel channels on the film door hold a torn carton end.
    box(3,30,-20,36,37,2,enamel,STEEL,1)
    badge((3,30,-21.2),32,34,film_bw,yaw=pi)
    film_door(56,54,-19.2)
    box(42,60,-19.5,11,5,2,ink)
    box(42,60,-20.56,6,3,.32,red)
    for x in (-14,20):
        box(x,30,-22,2.9,37,2,black,STEEL,.75)
    lugs(70,59)


def alpha_seven():
    # The Minolta's deep moulded grip wraps around an angled shutter
    # release. The two rows of contacts down the front are grip sensors.
    shell([(0,134,41,12,-1,0),(6,143,46,11,0,0),
           (60,143,46,11,0,0),(74,138,45,10,-1,0),
           (79,122,42,9,-2,0)],enamel)
    shell([(0,32,47,10,-53,8),(6,38,61,14,-53,11),
           (53,37,64,14,-54,12),(64,37,61,12,-54,12),
           (75,38,51,12,-52,7),(79,32,40,9,-51,2)],rubber,HIDE)
    for x in (-56,-51):
        for i in range(4):
            box(x,15+10*i,42+.55*i,1.45,7,.95,steel,STEEL,.25)
    with group(None,(-52,71,29),tilt=.62):
        dial(0,-2,0,9,3,satin)
        tube((0,1.2,0),(0,3,0),6,black,LENS,20)
    body(9,4,12,77,65,40,12,black)
    finder(9,68,3,57,27,60,enamel,minolta,34)
    for x,face in [(-41,mode),(51,speed)]:
        dial(x,78,-1,14,8,black,face)
    box(-31,61,24,12,10,3,0x390e14,GLAZE,.95)
    badge((54,65,23.5),16,5.6,alpha)
    box(51,35,23,9,15,6,satin,RUBBER,2)
    tube((54,14,22),(54,14,28),7,enamel,STEEL,16)
    with group(None,(54,14,28),roll=-.57):
        box(0,0,0,3,12,3,black,STEEL,.9)
    prime(9,38,33,1)
    film_door(54,58,-23.3)
    screen(7,33,-24,67,47)
    box(7,33,-26.4,55,32,1,0x839184)
    badge((7,33,-27),51,29,lcd,yaw=pi)
    selector(-44,30,-23)
    for x in (-17,-4,9,22,35):
        box(x,7,-24,8,4,3,satin,PLASTIC,1)
    buttons(50,53,-23,5)
    buttons(-45,64,-23,2)
    lugs(71,63)


def stylus_epic():
    # Clamshell slid left. The inside edge curves around the exposed 35.
    shell([(0,99,26,10,0,0),(5,108,32,11,0,0),(45,108,33,12,0,0),
           (55,104,30,11,0,0),(59,93,26,9,0,0)],champagne)
    with group(None,(4,24,16)):
        lathe(origin,Z,[(-5,19),(1,19),(2,17),(5,16),(5,11),(3,10)],silver,STEEL,32)
        tube((0,0,3),(0,0,6),11,black,RUBBER,28)
        badge((0,0,6.18),30,30,(1866,1020,76,76))
        element(6,8.4,0x653a77)
    # Outer cover and its reveal follow the outline of the lens.
    with group(None,(-35,0,0)):
        rows = [(0,18,13),(6,20,20),(15,21,23),(24,17,23),
                (35,19,22),(43,23,21),(56,21,17),(59,18,13)]
        shell([(y,29+edge,d+5,9,(edge-29)/2,(d-5)/2) for y,edge,d in rows],champagne,SATIN)
        badge((-5,27,23.6),35,13.4,olympus)
    curve([(9,55,14.4),(17,48,16.3),(28,43,16.5),(42,41,16.5),(50,40,13.8)],.53,steel,STEEL)
    curve([(18,9,15.9),(32,13,16.2),(43,14,16.2),(51,14,13)],.56,aluminium,STEEL)
    body(-3,58,-5,22,1.2,10,3,satin)
    body(-3,59,-5,19,.5,8,2,0x596152)
    film_door(41,40,-16.3)
    box(-5,47,16.3,32,17,3,black,PLASTIC,1.4)
    box(-6,51,18.1,23,6,1.3,bright,GLAZE,.5)
    for i in range(9):
        box(-15+i*2.35,51,18.85,.85,5,.25,silver)
    for x,c in ((-12,glass),(-3,0x293d41),(5,0x5d3030)):
        tube((x,43,17),(x,43,18.5),2.65,c,LENS,12)
    badge((-4,5,16.8),14,2.8,(1952,1020,80,22))
    ball((-36,58,1),(8,2,5),brass,STEEL,16,6)
    box(-5,49,-16,18,10,3,black,RUBBER,1)
    box(-5,49,-18,11,6,1,glass,LENS)
    box(35,25,-17,10,25,1.8,satin,PLASTIC,.75)
    box(35,25,-18,6,19,1,0x62544b,GLAZE)
    for x in (-37,-28,-19):
        tube((x,41,-16),(x,41,-18),2.65,black,RUBBER,12)


def gr_iii_ing():
    # ING Edition. Green leather on both sides, with the original graphite
    # shell exposed around the controls and along the bottom of the grip.
    leather, anodised, graphite = 0x147957, 0x16a677, 0x303235
    body(0,0,0,109,61,25,6,graphite)
    box(0,50,12.5,101,.52,.45,black)
    body(-37,0,6,35,4,28,6,graphite)
    body(-37,4,6,35.6,46,28.8,6,leather,HIDE)
    shell([(50,35,28,6,-37,6),(55,35,28,6,-37,6),(61,35,21,6,-37,3)],graphite)
    grip((-36,54,13),Y,8,4,black,STEEL,28)
    dial(-40,61,-4,9,4,black,mode)
    body(-27,61,5,16,1.3,9,4,black,STEEL)
    body(-27,62.3,5,14,1.2,7,3.4,anodised,STEEL)
    tube((-12,61,1),(-12,62.2,1),3.7,black,RUBBER,14)
    ring((-12,62.2,1),Y,3,.32,anodised,STEEL,20,5)
    box(11,62,0,19,2,16,black,STEEL,.65)
    for s in (-1,1):
        box(11+8*s,63,0,3,1,16,iron,STEEL)
    box(11,63,0,13,.85,16,steel,STEEL,.3)
    badge((11,63.58,0),10.5,8.5,(1952,1048,84,48),yaw=pi,tilt=-pi/2)
    badge((44,7,12.8),12,6,gr)
    tube((-15,51,12.5),(-15,51,14),2.6,0x513b2a,LENS,16)
    with group(None,(13,30,12)):
        # A separate bevel lets the green ring catch light all around
        # the black telescoping barrel, including when seen edge-on.
        lathe(origin,Z,[(0,29),(2,29),(2,26),(6,26),(7,24),
                       (14,24),(15,23),(15,21),(20,21),(21,20),(21,13)],black,STEEL,48)
        lathe(origin,Z,[(2,28.8),(5.4,28.8),(6,28.15),(6,26),(5.5,25.9)],
              anodised,STEEL,64,caps=False)
        badge((0,0,21.2),41,41,(1862,842,168,168))
        box(0,0,19.5,25,21,5,enamel,PLASTIC,2)
        element(22,9,0x226288)
    # The rear thumb patch narrows around the circular selector.
    shell([(y,right+54.8,7.6,3.2,(right-54.8)/2,-10.2) for y,right in
           [(15,-48),(25,-48),(30,-45),(34,-37),(46,-37)]],leather,HIDE)
    screen(13,30,-14,75,52)
    box(-49,42,-14,6,7,2,black,RUBBER,.75)
    box(-49,42,-15,4.7,5.7,1,leather,PLASTIC,.45)
    for x,y in [(-31,34),(-43,7),(-31,7)]:
        buttons(x,y,-12.5,1)
    selector(-37,21,-12.5)
    grip((-34,48,-10),Y,6.6,4,black,STEEL,24)


def carton(x,y,z,yaw,mono):
    with group(None,(x,y,z),yaw):
        color = 0xe9e6d9 if mono else 0xffb21a
        box(0,19,0,35,38,59,color,MATTE,.7)
        badge((0,19,29.8),35,38,film_bw if mono else film_color)
        box(0,38.2,0,24,.5,39,black if mono else 0xb12423)
        for side in (-1,1):
            box(side*17.6,18,0,.4,14,57,0x25382e if mono else 0xac2722)


def canister(x,z,a):
    with group(None,(x,0,z),a):
        lathe(origin,Y,[(0,13),(2,13),(2,12),(44,12),(44,13),(46,13),(46,6),(49,6)],black,PLASTIC,24)
        tube((0,4,0),(0,42,0),12.2,0xf7a918,MATTE,24)
        tube((0,16,0),(0,21,0),12.4,0x9d1c1e,MATTE,24)
        box(12,23,2,7,44,5,black)
        for i in range(6):
            with group(None,yaw=(i-2)*.24):
                box(0,9,12.2,1.2,6,.45,enamel)


def camera_shelf():
    # A shallow board on black steel angles. The edge stays inside the
    # clearance already reserved along the brick wall.
    with group('CameraShelf',(-4.505,1.411,-.007),pi,scale=.001):
        box(0,-16,109,1240,32,214,oak,TIMBER,3)
        for x in (-471,471):
            box(x,-126,4,29,212,9,black,STEEL,1.4)
            box(x,-36,101,29,8,198,black,STEEL,1.4)
            beam((x,-182,6),(x,-37,153),14,11,black,STEEL)
            for y in (-206,-68):
                tube((x,y,7),(x,y,13),5,steel,STEEL,6)
        for name,x,z,yaw,build in [
            ('FujiXT5',-415,93,.22,x_t5),
            ('OlympusMju',-212,142,-.13,stylus_epic),
            ('MinoltaA7',-14,99,-.07,alpha_seven),
            ('RicohGR3',185,127,.23,gr_iii_ing),
            ('NikonFE',385,89,-.29,nikon_fe),
        ]:
            with group(name,(x,0,z),yaw):
                build()

        carton(554,0,87,-.27,True)
        carton(552,38,87,-.19,False)
        carton(-310,0,85,.19,False)
        canister(501,138,-.45)
        canister(-130,126,.23)
        canister(-135,83,-.12)
        # A spare lens and a loose pinch cap.
        with group(None,(-554,0,91)):
            lathe(origin,Y,[(0,29),(6,30),(10,32),(51,33),(66,31),(70,31)],enamel,PLASTIC,32)
            grip((0,17,0),Y,34,26,black,RUBBER,54)
            tube((0,56,0),(0,58,0),33,0x942514,STEEL,36)
            tube((0,68,0),(0,72,0),32,black,RUBBER,32)
            box(0,72,0,35,1,18,satin)
        with group(None,(277,0,158),-.38):
            tube(origin,(0,7,0),27,black,PLASTIC,28)
            for s in (-1,1):
                box(14*s,7,0,9,1,24,satin)
