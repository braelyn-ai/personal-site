"""Fitted hairlines and swept locks for the crowd, in hall units (+Y up)."""
from math import atan2, cos, hypot, pi, sin, sqrt, tau
from random import Random

from mathutils import Vector
from mathutils.bvhtree import BVHTree

from clubwear import Dye, hair, lead, nickel
from hands import wire

Y = Vector((0,1,0))
Z = Vector((0,0,1))


def fade(t):
    t = min(1.,max(0.,t))
    return t*t*(3-2*t)


def tint(rgb, amount, under=0):
    return sum(int(min(255, ((rgb>>k)&255)*amount + ((under>>k)&255)*(1-amount))) << k
               for k in (16,8,0))


def fibre(colour, u, tangent):
    # One coordinate across the lock, two for its direction. Octahedral
    # encoding leaves a constant value around a ring for meshopt to pack.
    x,y,z=tangent/sum(map(abs,tangent))
    if z<0:
        x,y=(1-abs(y))*(1 if x>=0 else -1),(1-abs(x))*(1 if y>=0 else -1)
    return Dye(colour,hair,(round(u*256)/256,round(x*64)/64,round(y*64)/64))


def sample(path, widths, subdivisions):
    """Catmull-Rom through the guide points. Carry the taper along the curve."""
    knots=[Vector((*p,r)) for p,r in zip(path,widths)]
    rows=[]
    for i,(p,q) in enumerate(zip(knots,knots[1:])):
        prev,nxt=knots[max(i-1,0)],knots[min(i+2,len(knots)-1)]
        for j in range(subdivisions):
            t=j/subdivisions
            rows.append(p+.5*t*(q-prev+t*(2*prev-5*p+4*q-nxt+t*(3*(p-q)+nxt-prev))))
    rows.append(knots[-1])
    return rows


class Groom:
    def __init__(self,geo,idx,colour,vertices,faces):
        self.geo,self.idx,self.colour=geo,idx,colour
        self.rand=Random(235+idx).uniform
        self.pole=Vector((0,12.79,.138))
        # Sample only the cranium. Keep the braids behind the ear, clear
        # of glasses, earrings and the collar when the neck turns.
        self.tree=BVHTree.FromPolygons(vertices,faces[(vertices[faces,1]>12).all(axis=1)],all_triangles=True)

    def edge(self,a):
        # Hairline measured from the crown. Temples, the arch over each
        # ear and a soft point at the nape follow different arcs.
        d=abs(atan2(sin(a),cos(a)))
        return (1.01+.28*fade((d-.54)/.54)+.31*fade((d-1.11)/.11)-
                .11*fade((d-1.35)/.2)+.78*fade((d-1.63)/.94)+
                .032*cos(6*d)+.017*sin(11*a+.75*self.idx))

    def skin(self,p,paint):
        x,y,z=p
        if y<11.73: return paint
        if self.idx==2 and z>.53:
            # Faded beard, following the lower jaw.
            beard=fade((12.16+abs(x)*.25-y)*8)
            paint=tint(self.colour,.91*beard,paint)
        if y<12.14: return paint
        d=z-self.pole.z
        a=atan2(x/.64,d/.83)
        elevation=atan2(hypot(x/.64,d/.83),(y-self.pole.y)/.89)
        reach=self.edge(a)-elevation
        if reach<-.08: return paint
        cropped=self.idx in (0,2,4,5,10,13)
        amount=fade((reach+.08)/(.47 if cropped else .19))
        if cropped:
            # A close buzz follows the skull. Darken towards the roots
            # of the crest without a second, nearly coplanar surface.
            grain=sin(233*x+97*y)*cos(173*z-43*y)
            shade=tint(self.colour,.91+.085*grain)
            return tint(shade,amount,paint)
        return tint(self.colour,amount,paint)

    def crown(self,a,f,extra=0):
        theta=f*self.edge(a)
        v=Vector((.64*sin(a)*sin(theta),.89*cos(theta),.84*cos(a)*sin(theta)))
        distance=self.tree.ray_cast(self.pole,v,1.3)[3]
        radius=distance if distance and distance>.54 else v.length
        return self.pole+v.normalized()*(radius+extra)

    def scalp(self):
        # Lay a continuous base against the actual head under the loose
        # pieces. The last row turns into the skin along a broken hairline.
        n=60
        height=.067
        verts,polys,colours=[],[],[]
        for j,f in enumerate((.018,.21,.4,.6,.77,.89,.953,.987,1.014)):
            for k in range(n):
                a=tau*k/n
                h=height*(1-.82*fade((f-.72)/.28))-.013*fade((f-.98)/.033)
                p=self.crown(a,f,h)
                verts.append(p)
                shade=(.73+.24*f+.066*sin(a*13))*self.rand(.95,1.05)
                theta=f*self.edge(a)
                tangent=Vector((.64*sin(a)*cos(theta),-.89*sin(theta),.84*cos(a)*cos(theta)))
                colours.append(fibre(tint(self.colour,shade),p.x+.15*p.z+.06*sin(a*2),tangent))
                if j:
                    i=(j-1)*n+k
                    m=(j-1)*n+(k+1)%n
                    polys.append((i,i+n,m+n,m))
        polys.append(tuple(range(n)))
        self.geo.piece(verts,polys,colours,'head')

    def brows(self):
        # A tapered arch just above the skin in place of the old cutout
        # cards. Lift the outer third a little on the finer brows.
        fine=self.idx in (1,3,6,8,9,12,14,15)
        colour=0x5c4234 if self.idx in (6,10) else 0x281b1a
        for side in (-1,1):
            pts,faces,colours=[],[],[]
            for i in range(17):
                t=i/16
                x=side*(.097+.398*t)
                arch=(.038 if fine else .024)*sin(pi*t*.84)-.051*fade((t-.58)/.44)
                y=12.827+arch+(.016 if fine else 0)+.004*side*sin(self.idx)
                width=(.022 if fine else .029)*(.23+.77*fade(t*5))*(1-.96*t*t)
                for j in range(3):
                    h=y+width*(j-1)
                    p=self.tree.ray_cast((x,h,1.3),(0,0,-1),.8)[0]
                    pts.append((x,h,p.z+.007+.003*(j==1)))
                    colours.append(tint(colour,1+.42*abs(j-1)+1.08*(1-fade(5*t))))
                    if i and j:
                        k=3*i+j
                        quad=(k-4,k-1,k,k-3)
                        faces.append(quad if side>0 else quad[::-1])
            self.geo.piece(pts,faces,colours,'head')

    def lock(self,path,widths,colour=None,flat=.63,sides=6,sub=2,twist=0):
        """Transport an oval section along a strand without frame flips."""
        rows=sample(path,widths,sub)
        colour=self.colour if colour is None else colour
        phase=self.rand(0,tau)
        bias=self.rand(.83,1.16)
        width=max(widths)
        pts,faces,colours=[],[],[]
        axis=(rows[1]-rows[0]).xyz.normalized()
        radial=rows[0].xyz-self.pole
        u=axis.cross(radial).normalized()
        if u.length<.01: u=axis.orthogonal().normalized()
        for i,row in enumerate(rows):
            p=row.xyz
            t=i/(len(rows)-1)
            tangent=(rows[min(i+1,len(rows)-1)]-rows[max(i-1,0)]).xyz.normalized()
            u=axis.rotation_difference(tangent) @ u
            axis=tangent
            v=axis.cross(u)
            # A common coordinate at each cross section keeps filaments
            # running right down into the tapered tips.
            shade=bias*(.64+.41*fade(t*3.2)-.14*fade(4*t-3))
            for k in range(sides):
                a=k*tau/sides
                w=a+t*twist
                r=max(.003,row.w)*(1+.055*sin(3*a+phase+t*2))
                pts.append(p+r*(u*cos(w)+v*(flat*sin(w))))
                value=tint(colour,shade*(1+.094*cos(3*a+phase)))
                colours.append(fibre(value,phase*.24+width*cos(a),tangent))
                if i:
                    b=(i-1)*sides+k
                    e=(i-1)*sides+(k+1)%sides
                    faces.append((b,e,e+sides,b+sides))
        faces.extend([tuple(reversed(range(sides))),tuple(range(len(pts)-sides,len(pts)))])
        self.geo.piece(pts,faces,colours,'head')

    def loose(self,path,colour=None,amount=.042):
        # Fine locks peel off the silhouette and curl back towards the tip.
        phase=self.rand(0,tau)
        points=[]
        for i,p in enumerate(path):
            u=i/(len(path)-1)
            d=amount*fade(u*2.7)
            points.append(Vector(p)+Vector((d*cos(phase+u*5),d*sin(phase+u*4),d*sin(phase+u*3))))
        self.lock(points,[.014-.011*i/(len(path)-1) for i in range(len(path))],
                  colour,flat=.83,sides=3)

    def wisps(self,length=1):
        for s in (-1,1):
            for i in range(3):
                x=.576+i*.045
                h=13.22-length*self.rand(.83,1.47)
                pts=[(.327*s,13.47,.73),(.487*s,13.254,.762),((x-.014)*s,12.969,.699-i*.071),
                     ((x+.043)*s,(12.941+h)*.5,.634-i*.058),
                     ((x+.115)*s,h+.118,.65-i*.059),((x+.056)*s,h,.709-i*.054)]
                self.lock(pts,[.04,.05,.038,.025,.014,.003],sides=5)
                if i==1: self.loose(pts)

    def gathered(self):
        # Brush back from the temples to the tie, leaving the skin visible
        # at the roots. A few finer locks escape around the nape.
        for k in range(25):
            a=tau*(k+.41)/25
            s=1 if sin(a)>0 else -1
            points=[self.crown(a,.963,-.004),self.crown(a+.074*s,.81,.043),
                    self.crown(a+.176*s,.55,.076),self.crown(a+s*.304,.34,.088)]
            if self.idx==8:
                points.extend([(.459*s,13.688,-.12),(.63*s,13.665,-.307)])
            else:
                points.extend([(.282*sin(a),13.728+.12*cos(a),-.326),
                               (.144*sin(a),13.633+.11*cos(a),-.633)])
            self.lock(points,[.021,.066,.087,.076,.057,.039],flat=.37,sides=5)
            if k%3==0: self.loose(points)

    def knots(self):
        double=self.idx==8
        for sign in (-1,1) if double else (1,):
            anchor=Vector((.617*sign,13.69,-.262) if double else (.053,13.729,-.57))
            scale=.91 if double else 1.
            for k in range(10):
                a=tau*k/10
                path=[]
                for j in range(7):
                    t=j/6
                    theta=a+1.66*t
                    r=.336*sin(t*3.13)*self.rand(.96,1.08)
                    offset=Vector((r*cos(theta),r*sin(theta),.301*cos(t*pi)))
                    path.append(anchor+scale*offset)
                self.lock(path,[.082,.139,.128,.136,.123,.089,.027],flat=.92,sides=5)
                if k%3==0: self.loose(path,amount=.092)
            # Coil the loose end around the knot and tuck in at one side.
            wrap=[anchor+scale*Vector((.389*cos(t),.389*sin(t),.086-.181*t/tau))
                  for t in (tau*j/16 for j in range(18))]
            self.lock(wrap,[.048]*17+[.013],sides=5,sub=1)
            if double:
                wire(self.geo.piece,[(s*sign,y,z) for s,y,z in
                     ((.289,13.647,.231),(.557,13.433,.061),(.817,13.352,-.133),
                      (.936,13.493,-.352))],.018,nickel,'head',5)

    def pony(self):
        short=self.idx==11
        tie=0x1b141e if short else 0x48212a
        self.geo.oval(.018,13.627,-.641,.238,.243,.223,tie,'head',11)
        for k in range(16):
            a=k*tau/16
            x,d=sin(a),cos(a)
            if short:
                h=self.rand(12.49,13.32)
                flick=.087*sin(7*a+.18)
                pts=[(.13*x,13.64,-.634+.092*d),(.274*x,13.928,-.775+.186*d),
                     (.477*x,14.012+.104*d,-.965+.326*d),(.623*x,13.785,-1.13+.397*d),
                     (.626*x+flick,13.448,-1.22+.383*d),(.566*x+.03,h+.17,-1.175+.357*d),
                     (.582*x-flick,h,-1.224+.39*d)]
                radii=[.066,.136,.166,.136,.109,.063,.008]
            else:
                h=self.rand(10.27,11.02)
                pts=[(.14*x,13.618,-.644+.108*d),(.213*x,13.688+.103*d,-.904+.043*d),
                     (.295*x,13.365,-1.063+.198*d),(.31*x-.053,12.729,-1.163+.267*d),
                     (.354*x-.023,12.024,-1.17+.234*d),(.372*x+.119,11.459,-1.335+.216*d),
                     (.283*x+.161,h+.243,-1.43+.263*d),(.335*x+.13,h,-1.35+.32*d)]
                radii=[.082,.107,.116,.11,.119,.114,.071,.007]
            self.lock(pts,radii,flat=.78,twist=.38*sin(3*a))
            if k%2==0: self.loose(pts,amount=.102)

    def bob(self):
        short=self.idx==9
        for k in range(22):
            a=(k-10.5)*.212
            x,d=sin(a),cos(a)
            if short:
                tail=11.757+.542*x+self.rand(-.101,.086)
                curl=.065*sin(4*a)
                pts=[(.094*x,13.677,.04-.22*d),(.469*x,13.585,.042-.576*d),
                     (.667*x,13.147,.071-.81*d),(.721*x,12.68,.083-.839*d),
                     (.761*x-.024,tail+.192,.076-.869*d),(.675*x+curl-.032,tail,.155-.79*d)]
                radii=[.087,.144,.158,.158,.146,.072]
                hue=0xaca4ab if k<5 or k==14 else self.colour
            else:
                tail=self.rand(9.25,9.89)
                wave=.11*sin(7*a+.5)
                pts=[(.094*x,13.677,.063-.228*d),(.5*x,13.606,.05-.63*d),
                     (.666*x,13.245,.071-.782*d),(.729*x,12.628,.044-.856*d),
                     (.763*x+wave,11.882,-.312-.795*d),(.874*x+.041,11.241,-.931-.45*d),
                     (.96*x+wave,10.602,-1.062-.315*d),(.829*x+.052,tail+.171,-1.09-.255*d),
                     (.776*x+.122-wave,tail,-1.182-.268*d)]
                radii=[.081,.132,.155,.173,.155,.161,.148,.083,.012]
                hue=0x3b2425 if k%5==1 else self.colour
            self.lock(pts,radii,hue,twist=.29*x)
            if short or k%2==0: self.loose(pts,hue,.096)
        for side in (-1,1):
            for i in range(5):
                h=12.023+i*.087+(.32*side if short else 0)
                c=0xbeb9bb if short and side<0 and i<4 else self.colour
                pts=[(.042*side,13.696,.269-i*.083),(.261*side,13.585,.663-.076*i),
                     ((.414+.047*i)*side,13.25,.931-.103*i),((.625+.03*i)*side,12.916,.743-.086*i),
                     ((.694+.027*i)*side,h+.24,.597-.061*i),((.718+.021*i)*side,h,.631-.067*i)]
                self.lock(pts,[.04,.092,.121,.092,.068,.018],c)
                if i%2==0: self.loose(pts,c,.096)

    def braids(self):
        tied=self.idx==15
        if tied:
            self.geo.oval(0,13.624,-.616,.223,.207,.22,0x211d25,'head',10)
        for k in range(11):
            a=tau*k/11 if tied else (k-5)*.411
            x,d=sin(a),cos(a)
            if tied:
                h=self.rand(9.53,10.59)
                pts=[(.127*x,13.647,-.701+.176*d),(.328*x,13.359,-1.067+.262*d),
                     (.351*x,12.389,-1.159+.264*d),(.354*x,11.357,-1.285+.266*d),
                     (.45*x+.145,h+.17,-1.37+.286*d),(.456*x+.166,h,-1.342+.291*d)]
                radii=[.092,.131,.112,.103,.08,.019]
            else:
                pts=[(.23*x,13.58,.121-.422*d),(.53*x,13.37,.077-.633*d),
                     (.654*x,13.005,.111-.861*d),(.713*x,12.421,.028-.847*d),
                     (.782*x,11.896,-.108-.922*d),(.802*x,11.061+.263*sin(9*a),-.276-.911*d)]
                radii=[.077,.116,.132,.129,.11,.027]
            # Tightly twist two counterposed bundles around the guide.
            for sign in (-1,1):
                lock=[]
                widths=[]
                rows=sample(pts,radii,5)
                for i,row in enumerate(rows):
                    t=i/(len(rows)-1)
                    theta=a+t*(29 if tied else 23)
                    lock.append(row.xyz+sign*row.w*Vector((.483*cos(theta),0,.498*sin(theta))))
                    widths.append(row.w*.692)
                self.lock(lock,widths,sides=4,sub=1,flat=.91)
            if k%4==0: self.loose(pts,amount=.109)
            if tied and k%2==0:
                u,v,w=pts[-2]
                self.geo.rings([(v,u,w,.106,.104),(v+.137,u,w,.105,.104)],lead,'head',8)

    def curls(self):
        # Vary parting, handedness, curl radius and length. The small
        # ringlets break up the silhouette in front of the stage lights.
        dyed=self.idx==12
        for i in range(64):
            a=i*2.39996
            f=sqrt((i+.5)/64)
            root=self.crown(a,.963*f,.017)
            outward=(root-self.pole).normalized()
            u=outward.cross(Y).normalized()
            v=outward.cross(u)
            delta=outward*self.rand(.21,.41)+u*self.rand(-.11,.12)
            if dyed: delta+=Vector((-.093,.031,.047))
            c=0x672233 if dyed and i%4==1 else self.colour
            angle=self.rand(6.7,9.3)*(-1 if i%2==0 else 1)
            radius=self.rand(.089,.146)
            path=[]
            for j in range(11):
                t=j*.1
                r=radius*(.21+sin(pi*t*.88))
                path.append(root+delta*sin(2.27*t)-Y*(.17*t*t+f*.08*t)+
                            r*(u*cos(a+t*angle)+v*sin(a+t*angle)))
            self.lock(path,[.065,.104,.116,.116,.11,.103,.08,.063,.045,.028,.008],
                      c,sides=5,sub=1,flat=.84)
            if i%5==1: self.loose(path,c,.072)
        if dyed:
            for s in (-1,1):
                for i in range(4):
                    length=self.rand(1.02,1.65)
                    path=[]
                    for j in range(16):
                        a=i+j*.765
                        path.append((s*(.722+.105*sin(a)),13.011-length*j/15,
                                     .258-.207*i+.091*cos(a)))
                    self.lock(path,[.09*(1-(j/15)**3)+.008 for j in range(16)],sub=1,sides=5)

    def cropped(self):
        if self.idx==10:
            self.geo.box(.351,12.912,.931,.039,.134,.034,nickel,'head')
            return
        for k in range(43):
            a=k*2.39996
            r=sqrt((k+.5)/43)
            if self.idx==2:
                # Follow the cranium in a narrow strip from front to nape.
                theta=.958-3.039*k/43
                v=Vector((.113*sin(a),.89*cos(theta),.84*sin(theta)))
                d=self.tree.ray_cast(self.pole,v,1.3)[3]
                p=self.pole+v.normalized()*(d or v.length)
                delta=Vector((.032*sin(a),.109*cos(theta),.091*sin(theta)-.071))
                w=.088
            else:
                p=self.crown(a,r*.69,.003)
                delta=Vector((self.rand(.156,.34),self.rand(.207,.444),self.rand(-.411,-.184)))
                w=.131
            c=0x58352f if self.idx==13 and k%5==1 else self.colour
            out=(p-self.pole).normalized()
            pts=[p-out*.051,p+out*(w*.64),p+delta*.57+out*(w*.81),p+delta+out*w]
            self.lock(pts,[.6*w,w,.54*w,.006],c,flat=.71,sides=5)
            if self.idx==13 and k%3==1: self.loose(pts,c,.072)

    def build(self):
        self.brows()
        if self.idx in (0,4,5): return
        if self.idx in (2,10,13):
            self.cropped()
            return
        self.scalp()
        if self.idx in (1,6,8,11,15):
            self.gathered()
            self.wisps(.86 if self.idx==6 else 1.)
        if self.idx in (1,11): self.pony()
        elif self.idx in (3,12): self.curls()
        elif self.idx in (6,8): self.knots()
        elif self.idx in (7,15): self.braids()
        elif self.idx in (9,14): self.bob()
