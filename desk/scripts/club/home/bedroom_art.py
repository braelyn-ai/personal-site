"""Small prints and things collected on the bedroom walls."""
from mesh import *
from interior import book, bone
from plants import trailing, paradise, herbs

black, ashwood, wine = 0x201c24, 0x825244, 0x662335
oat, rose, copper = 0xe9ceae, 0xc36a61, 0xca754d


def disc(x,y,z,r,color):
    pts = [(x+r*cos(a),y+r*sin(a),z) for a in (i*tau/32 for i in range(32))]
    mesh(pts,[tuple(range(32))],color)


def frame(w,h,mat,color,edge=black):
    box(0,0,.019,w,h,.038,edge,TIMBER,.005)
    panel(0,0,.04,w-.035,h-.035,mat)
    panel(0,0,.044,w-.113,h-.113,color)


def sound_print():
    # A two-colour screen print of an analogue signal, with a second
    # pass of ink slightly out of register.
    frame(.585,.733,bone,black)
    disc(0,.034,.048,.181,rose)
    for i in range(29):
        x=(i-14)*.014
        a=.033+.153*cos(21*x)**4+.029*sin(i*.87)
        y=.064*cos(i*.27)-.017
        panel(x+.004,y-.005,.051,.007,a+.059,wine)
        panel(x,y,.055,.006,a+.059,oat)
    for x,w in ((-.143,.102),(-.038,.07),(.169,.05)):
        panel(x,-.247,.05,w,.011,oat)


def record_sleeve():
    box(0,0,0,.321,.321,.018,rose)
    disc(-.015,.009,.012,.137,black)
    for i in range(6):
        r=.064+i*.012
        curve([(-.015+r*cos(t),.009+r*sin(t),.015) for t in (tau*j/28 for j in range(29))],
              .0015,0x645052,MATTE,3)
    disc(-.015,.009,.019,.045,oat)
    disc(-.015,.009,.022,.01,black)
    panel(.12,.119,.021,.043,.043,bone)


def eclipse():
    # A brass moon phase wall hanging between the drape and the lamp.
    tube((0,.348,.007),(0,.348,.078),.019,black,STEEL)
    curve([(-.212,.163,.072),(0,.355,.072),(.212,.163,.072)],.004,brass,STEEL)
    tube((-.25,.156,.072),(.25,.156,.072),.008,brass,STEEL)
    for i in range(-2,3):
        x=i*.101
        y=-.143+.058*abs(i)
        tube((x,y,.072),(x,.159,.072),.003,brass,STEEL,5)
        ball((x,y+.089,.072),(.014,.019,.014),brass,CHROME,7,4)
        crescent=[]
        for j in range(17):
            a=pi*(j/16-.5)
            r=.042*cos(a)
            crescent.append([(x+r*side,y+.044*sin(a),.073)
                             for side in (-1+.79*max(i,0),1+.79*min(i,0))])
        strip(crescent,0xdeb077,STEEL)
        if not i:
            curve([(0,y-.042,.072),(0,y-.163,.072)],.004,brass,STEEL,5)
            lathe((0,y-.153,.072),-Y,[(0,.013),(.033,.023),(.104,.001)],brass,CHROME,7)


def wall_ledge():
    box(0,-.021,.116,1.457,.042,.233,ashwood,TIMBER,.005)
    box(0,.009,.223,1.458,.031,.02,ashwood,TIMBER,.004)
    for x in (-.537,.537):
        beam((x,-.229,.011),(x,-.037,.208),.022,.025,black,STEEL)
        box(x,-.133,.008,.031,.237,.016,black,STEEL)
    with group(None,(-.103,.364,.088),tilt=-.119):
        sound_print()
    with group(None,(.227,.162,.169),-.038,-.196):
        record_sleeve()
    for i,tone in enumerate((wine,black,rose)):
        book(-.519,.007+i*.036,.113,.276,.035,.174,tone,.057*sin(i*7))
    trailing((.559,.001,.131),.678,.12,0xb55a39)


def decorations():
    # These are built after the bedding. Keep a separate seed for the
    # leaves and paper so a new pot never moves anything downstairs.
    previous = rng.getstate()
    rng.seed(1989)
    try:
        # Behind the vanity, across the long empty return wall.
        with group(None,(-.919,0,-15.0),-pi/2):
            with group(None,(-1.669,1.632,0)):
                wall_ledge()
            with group(None,(1.247,1.789,0),roll=-.016):
                frame(.657,.877,oat,0x412c41,ashwood)
                # Receding arches, printed in three inks on uncoated stock.
                disc(.09,.17,.047,.107,copper)
                for i in range(5):
                    r=.213-i*.034
                    points=[(-r,-.319,.05)]
                    points += [(r*cos(a),-.02+r*sin(a),.05) for a in (pi*j/20 for j in range(20,-1,-1))]
                    curve(points+[(r,-.319,.05)],.009,rose if i%2 else oat,MATTE,5)
            with group(None,(1.144,1.037,0),roll=.035):
                frame(.393,.438,bone,wine)
                disc(0,0,.047,.109,rose)
                disc(.024,.012,.051,.077,wine)
        with group(None,(-5.776,1.605,-17.889)):
            eclipse()
        with group(None,(-1.524,.013,-17.13),-.5):
            paradise(1.47,0x92614d)
        with group(None,(-2.187,1.001,-17.816)):
            herbs(.336,0x47343c)
        # Hanging pot beside the bed, with vines in front of the side wall.
        trailing((-5.755,2.184,-16.216),.969,.153,0xc86f4a,.991)
    finally:
        rng.setstate(previous)
