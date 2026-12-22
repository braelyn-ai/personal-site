"""An enamel fridge with a single hinged door and a well-stocked interior."""
from mathutils.geometry import delaunay_2d_cdt
from mesh import *

cream, seal, lining = 0xfff1cc, 0x383432, 0xe7f0e9
wax, marigold, cheddar, brie, bleu = 0xc9220a, 0xffbc22, 0xf78820, 0xffefd0, 0xfff3c6
rind = 0xb45315
stock = Random(621)


def sticker(p, w, h, style, yaw=0, tilt=0, roll=0, roundel=False):
    region = (style*256+8,104,144,144) if roundel else (style*256+6,4,244,88)
    placard(p,w,h,region,yaw,tilt,roll,kind=DETAIL)


def wheel(x,y,z,r,h,color,style,band=None):
    lathe((x,y,z),Y,[(0,r*.91),(.12*h,r*.978),(.41*h,r),(.84*h,r*.992),(h,.91*r)],
          color,GLAZE if color==wax else MATTE,18)
    if band:
        tube((x,y+.32*h,z),(x,y+.68*h,z),r+.001,band,MATTE,18)
    sticker((x,y+h+.001,z),r*1.35,r*1.35,style,stock.uniform(-.45,.45),-pi/2,roundel=True)
    # A paper strip is wrapped around the convex side of each wheel.
    a=stock.uniform(-.16,.16)
    width=min(1.81,h*2.18/r)
    cells=[(i/7,j) for j in (0,1) for i in range(8)]
    mesh([(x+(r+.002)*sin(a+(s-.5)*width),y+h*(.098+.787*t),z+(r+.002)*cos(a+(s-.5)*width))
          for s,t in cells],quads(2,8),0xffffff,DETAIL,True,[(style*256+6+244*s,92-88*t) for s,t in cells])


def block(x,y,z,w,h,d,color,style,yaw=0):
    with group(None,(x,y,z),yaw):
        box(0,h/2,0,w,h,d,color,MATTE,.005)
        box(0,h/2,0,w*.57,h+.0016,d+.0024,brie if style!=2 else milk)
        sticker((0,h*.53,d/2+.0026),w*.74,min(h*.81,w*.27),style)
        sticker((0,h+.0021,0),min(w,d)*.73,min(w,d)*.73,style,0,-pi/2,roundel=True)


def swiss(x,y,z,angle,size=1):
    """Cut recessed eyes into the open face of a piece of Emmental."""
    with group(None,(x,y,z),angle):
        w,h,d = .207*size,.107*size,.146*size
        shape=[(0,0,0),(w,0,0),(w,0,-d)]
        mesh(shape+[(a,h,c) for a,b,c in shape],[(2,1,0),(3,4,5),(0,3,5,2),(2,5,4,1)],
             [rind,0xffdb51,marigold,rind])
        path=[V((a,b)) for a,b in [(0,0),(w,0),(w,h),(0,h)]]
        constraints=[(i,(i+1)%4) for i in range(4)]
        holes=[(.115,.36,.076),(.236,.735,.135),(.4,.292,.155),(.54,.656,.077),
               (.748,.71,.184),(.873,.231,.102),(.634,.225,.067)]
        centres=[]
        count=9
        for a,b,radius in holes:
            u,v,r=w*a,h*b,h*radius
            centres.append((u,v,r))
            base=len(path)
            for i in range(count):
                path.append(V((u+r*cos(i*tau/count),v+r*sin(i*tau/count))))
                constraints.append((base+i,base+(i+1)%count))
            lathe((u,v,0),Z,[(-r*.64,.22*r),(-r*.45,.68*r),(-r*.17,.87*r),(0,r)],0xbb5c06,MATTE,count,False)
            tube((u,v,-r*.68),(u,v,-r*.637),r*.24,0x793607,MATTE,count)
        pts,_,tris,*_=delaunay_2d_cdt(path,constraints,[],0,1e-6)
        face=[]
        for tri in tris:
            a,b,c=(pts[i] for i in tri)
            cx,cy=(a+b+c)/3
            if all((cx-u)**2+(cy-v)**2>r*r for u,v,r in centres):
                face.append(tri)
        mesh([(a,b,0) for a,b in pts],face,0xffc336)
        for i,j in [(0,1),(3,2)]:
            tube((*path[i],0),(*path[j],0),.0025,0xf79315,MATTE,5)


def cellar():
    # A drawer of red wax rounds and a shelf of cheddar below the big wheels.
    for i in range(6):
        x=-.311+i*.124
        for j in range(2):
            wheel(x,.164+j*.069,.079,.059,.068,wax if (i+j)%3 else marigold,3)
        block(x,.378,.062,.105,.15,.159,cheddar if i%2 else marigold,0,stock.uniform(-.07,.07))
    for x in (-.188,.188):
        box(x,.242,.154,.367,.161,.013,0xa9d2db,GLASS,.006)
        box(x,.323,.154,.367,.014,.025,alloy,STEEL,.004)
        box(x,.278,.171,.128,.018,.032,bright,STEEL,.005)
    wheel(-.203,.602,-.034,.168,.148,0xffa719,5,0xbe5c15)
    for i in range(2):
        wheel(.161,.602+.09*i,-.039,.181,.089,wax,3)
    for i in range(4):
        x=-.279+.185*i
        for j in range(3):
            block(x,.826+j*.055,.043,.169,.054,.181,
                  (cheddar,bleu,marigold,paper)[i],(0,1,5,4)[i],stock.uniform(-.07,.07))
    for i in range(3):
        wheel(-.254,1.049+.062*i,.013,.117,.061,brie,2)
    swiss(-.117,1.049,.106,-.119,1.14)
    block(.244,1.049,.045,.197,.082,.173,0xff8e15,0,-.106)
    block(.25,1.131,.064,.179,.067,.138,0xeb9428,0,.112)
    for i in range(2):
        wheel(.247,1.273+.09*i,.023,.122,.089,wax,3)
        for j in range(2):
            wheel(-.303+.161*i,1.273+j*.084,.054,.076,.083,brie,4,0x89ae77)
    swiss(-.049,1.273,.142,.092,.765)
    swiss(-.343,1.49,.117,.1,1.29)
    for i in range(2):
        wheel(.04,1.49+i*.078,.033,.1,.077,brie,2)
    wheel(.259,1.49,.029,.109,.147,0xffc937,5)
    for i in range(5):
        wheel(-.291+.145*i,1.707,.059,.068,.126,bleu if i%2 else paper,1 if i%2 else 7)
    # More stock in the second row, visible between the stacks.
    for y in (.164,.378,.826,1.049,1.273,1.49,1.707):
        for i in range(4):
            box(-.273+i*.182,y+.073,-.217,.172,.146,.154,stock.choice((paper,marigold,cheddar,wax)),MATTE,.008)


def pockets():
    # Local +Z points into the fridge and labels face the kitchen when open.
    with group(None,(0,0,.36),pi):
        for j in range(5):
            y=.248+j*.334
            box(0,y-.012,.079,.71,.022,.159,lining,GLAZE,.008)
            for s in (-1,1):
                box(s*.347,y+.062,.072,.022,.139,.147,cream,GLAZE,.009)
            box(0,y+.031,.147,.687,.064,.013,0xb7d4ca,GLASS)
            tube((-.347,y+.061,.15),(.347,y+.061,.15),.007,alloy,CHROME)
            for i in range(5):
                x=-.264+.132*i
                if j in (0,3):
                    for k in range(2):
                        wheel(x,y+k*.088,.073,.06,.087,wax if j==0 else brie,(3,4)[int(j>0)])
                elif j==2:
                    tube((x,y,.078),(x,y+.182,.078),.05,brie,MATTE,10,.055)
                    tube((x,y+.18,.078),(x,y+.193,.078),.059,0x2a6473,GLAZE,12)
                    sticker((x,y+.133,.134),.088,.041,7)
                else:
                    block(x,y,.072,.115,.175+.04*(i%2),.114,
                          (marigold,cheddar,bleu)[i%3],(6,0,1)[i%3])

def door():
    box(0,1.017,.443,.885,1.847,.149,cream,PAINT,.038)
    box(0,1.018,.365,.811,1.784,.027,lining,GLAZE,.013)
    # A chrome grip, raised script and a couple of souvenir magnets.
    for y in (.774,1.228):
        tube((-.343,y,.512),(-.343,y,.583),.027,alloy,CHROME,12,.018)
    tube((-.343,.756,.583),(-.343,1.246,.583),.018,bright,CHROME,12)
    placard((.23,1.78,.522),.27,.065,(1374,269,448,91),kind=DETAIL)
    for x,y,a,i in ((-.146,1.526,.072,0),(.081,1.314,-.16,1),(.204,1.489,-.024,2)):
        with group(None,(x,y,.522),roll=a):
            strip([[(a,b,z) for a,b in ((-.09,-.06),(.09,-.06),(.09,.06),(-.09,.06),(-.09,-.06))]
                   for z in (-.005,0)],paper)
            placard((0,0,0),.18,.12,(163+256*i,113,88,59),kind=DETAIL)
            tube((.014,.042,0),(.014,.042,.017),.016,(brass,red,blue)[i],GLAZE,12)
    pockets()


def refrigerator():
    # The casing, rails and baskets are separate from the swinging door.
    box(0,.067,.002,.844,.129,.711,graphite,STEEL,.013)
    for i in range(5):
        box(0,.017+i*.015,.362,.781,.006,.015,steel,STEEL)
    box(0,1.021,-.364,.885,1.861,.076,cream,PAINT,.024)
    for s in (-1,1):
        box(s*.414,1.023,-.01,.066,1.817,.752,cream,PAINT,.013)
        box(s*.412,1.022,.368,.052,1.811,.012,seal,RUBBER)
    for y in (.126,1.915):
        box(0,y,-.021,.886,.076,.778,cream,PAINT,.019)
        box(0,y,.366,.856,.051,.011,seal,RUBBER)
        tube((.43,y-.03,.401),(.43,y+.03,.401),.019,alloy,CHROME,10)
    with group('Cheese'):
        for s in (-1,1):
            box(s*.382,1.02,.224,.011,1.667,.021,0xfff6df,BULB)
        for y in (.378,.602,.826,1.049,1.273,1.49,1.707):
            box(0,y-.007,-.072,.764,.013,.493,0xc0d9dc,GLASS)
            box(0,y-.011,.171,.77,.022,.021,bright,GLAZE,.004)
            for s in (-1,1):
                box(s*.372,y-.019,-.088,.022,.024,.471,lining,GLAZE)
        cellar()
    with group('FridgeDoor'):
        door()
