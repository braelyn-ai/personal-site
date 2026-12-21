"""Hand-built black M-106 platforms for the visitor, in rig coordinates."""
from math import cos, sin, pi
from hands import wire, loop, silver, patina


def platforms(piece, oval, s, bone):
    rubber, tread, welt = 0x1B191F, 0x111015, 0x2F2D37
    calf, facing, welt_top, lace = 0x373743, 0x282731, 0x454451, 0x19191D
    x = s*1.047

    # Last from heel to toe. The raised instep and round toe box
    # continue under the tongue and eyestays. Outside edge is fuller.
    last = [(-.814,.094,.653,.955),(-.787,.302,.656,1.165),
            (-.726,.455,.655,1.294),(-.579,.539,.647,1.398),
            (-.347,.556,.614,1.517),(-.08,.544,.579,1.554),
            (.26,.537,.542,1.528),(.48,.594,.521,1.408),
            (.743,.626,.505,1.226),(.952,.64,.501,1.111),
            (1.14,.636,.504,1.056),(1.307,.584,.517,1.042),
            (1.463,.497,.541,1.012),(1.603,.354,.572,.916),
            (1.669,.186,.607,.799),(1.692,.044,.624,.71)]

    def last_at(z):
        for a,b in zip(last,last[1:]):
            if b[0]>=z:
                t=max(0,(z-a[0])/(b[0]-a[0]))
                return tuple((1-t)*a[k]+t*b[k] for k in (1,2,3))
        return last[-1][1:]

    def centre(z):
        return x+s*(.043*sin(2.4*z)-.032*max(0,z-.74))

    def seam(points, width, material, n=5):
        wire(piece,points,width,material,bone,n)

    # A closed cross-section with its right edge running upwards, swept
    # in the toe direction. Gaps between sections reveal the sole core.
    def sweep(sections, material, smooth=True):
        n = len(sections[0])
        verts = [p for section in sections for p in section]
        faces = [tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))]
        for k in range(0,len(verts)-n,n):
            for j in range(n):
                a,b=k+j,k+(j+1)%n
                faces.append((a,b,b+n,a+n))
        piece(verts,faces,material,bone,smooth)

    def platform(z, inset, y0, y1):
        w = max(.014,last_at(z)[0]-inset)
        h = y1-y0
        return [(centre(z)+u*(w-r), y0+v*h, z) for u,v,r in [
            (-1,0,.03),(1,0,.03),(1,.11,0),(1,.94,.012),(1,1,.031),
            (-1,1,.031),(-1,.94,.012),(-1,.11,0)]]

    sweep([platform(z,.056,.19+.046*(z-.54)**2,h-.031) for z,w,h,_ in last],rubber)
    for begin,end in [(-.806,-.64),(-.636,-.387),(-.385,-.17),(.259,.482),
                      (.483,.759),(.76,1.029),(1.03,1.312),(1.313,1.53),(1.531,1.688)]:
        def block(t):
            z = begin+(end-begin)*t
            toe = max(0,z-1.11)
            y = .37*toe**2+.13*max(0,-.655-z)
            w,h,_ = last_at(z)
            bevel = (.024 if t==0 or t==1 else 0)
            return platform(z,bevel,y+bevel,h-.028)
        sweep([block(t) for t in (0,.12,.5,.88,1)],tread,False)
    for lo,hi,r,c in [(-.059,-.012,-.005,rubber),(-.022,.025,.002,welt),(.019,.046,.026,rubber)]:
        sweep([platform(z,r,h+lo,h+hi) for z,w,h,_ in last],c)

    def upper(z,u,r=0):
        w,h,top = last_at(z)
        width = max(.035,w-.075)
        # u runs from -1 to 1 over the crown. The sides of the toe are
        # deliberately steeper than an ellipse, with a broad flat vamp.
        a = abs(u)
        depth = .057+.034*(z<-.15)
        return (centre(z)+u*(width+r),h+.032+(top-h-.032)*max(0,1-a**2.5)**.38+r,
                z+depth*(.1 if z>-.68 else .53))
    cross = [-1,-.983,-.91,-.76,-.55,-.3,0,.3,.55,.76,.91,.983,1]
    sweep([[upper(z,u) for u in reversed(cross)] for z,_,_,_ in last],calf)
    for z in [1.207,1.235]:
        seam([upper(z-.071*u*u,u,.009) for u in cross],.012,welt)
    # Welt stitching follows the edge of the last, including the tail.
    for z in [-.704+i*.101 for i in range(23)]:
        for j in (-1,1):
            seam([(centre(k)+j*(last_at(k)[0]-.038),last_at(k)[1]+.045,k)
                  for k in (z,z+.059)],.008,welt_top,4)
    for j in (-1,1):
        seam([(centre(z)+j*(w-.036),h+.03,z) for z,w,h,_ in last],.014,welt_top)
        seam([upper(z,j*u,.012) for z,u in zip(
            [-.623,-.539,-.24,.088,.321,.474,.592,.727,.946,1.032,1.067],
            [.77,.879,.906,.846,.658,.558,.627,.67,.762,.888,.998])],.021,facing)
        # Rear quarter overlay, a seam behind the eyelets and a soft
        # compression crease rising from the bend at the toes.
        for z in (.108,.148):
            seam([upper(z+.126*t,j*u,.012) for t,u in [
                (0,.991),(.24,.969),(.53,.931),(.77,.85),(1,.744)]],.013,welt)
        seam([upper(1.038+.043*t,j*u,.015) for t,u in [
            (0,.995),(.35,.957),(.72,.884),(1,.841)]],[.017,.023,.019,.004],calf)
        # Riveted heel counter.
        for z,u in [(-.463,.827),(-.39,.971),(-.15,.948)]:
            oval(*upper(z,j*u,.021),.029,.028,.03,patina,bone,6)

    # Cushion under the lacing and folded over at the top.
    sweep([[upper(z,j*.46,.026+r) for j,r in [(1,0),(1,.042),(.75,.064),(0,.064),
            (-.75,.064),(-1,.042),(-1,0)]] for z in [.318,.455,.702,.924,1.178]],facing)
    for side in (-1,1):
        for i in range(5):
            z = 1.095-.164*i
            u = .657-i*.011
            a = upper(z,u*side,.026)
            oval(*a,.071,.061,.084,welt_top,bone)
            seam(loop(9,lambda t:upper(z+.056*cos(t),side*u+.092*sin(t),.082)),.014,patina)
            seam([upper(z+t*.157,side*j,.083+r) for t,j,r in [
                (0,u,.005),(-.11,.42,.04),(-.5,0,.072+.019*side),
                (-.88,-.43,.04),(-1,-u,.003)]],.031,lace,7)
    for z in (1.066,.797,.517):
        # The three polished bars flare into pairs of tips.
        seam([upper(z+.018*(1-u*u),u,.16-.052*u*u) for u in [-.46,-.32,-.17,0,.17,.32,.46]],
             [.037,.046,.039,.037,.039,.046,.037],silver,7)
        for j in (-1,1):
            for d in (-1,1):
                seam([upper(z+u*d,j*v,h) for u,v,h in [
                    (.002,.343,.155),(.053,.452,.144),(.085,.493,.122)]],[.037,.032,.013],silver)
    for j in (-1,1):
        seam([upper(z,j*u,r) for z,u,r in [(.365,.09,.16),(.308,.44,.173),(.256,.92,.11),
              (.381,1.,.092),(.465,.887,.075),(.416,.551,.128),(.334,.09,.164)]],.034,lace)
        seam([upper(z,j*u,r) for z,u,r in [(.33,.22,.148),(.413,.71,.143),
              (.44,.961,.118),(.497,1.,.04),(.593,.992,-.01)]],.027,lace)

    # A two-slot metal guard wraps the toe of the platform. Follow the
    # actual arc so its rim catches the light from directly overhead.
    def guard(u,v):
        return (centre(1.67)+u,.34+v+.035*(1-(u/.393)**2),1.71-.888*u*u)
    for h in [-.116,.016,.149]:
        seam([guard(.387*i/9,h) for i in range(-9,10)],.031,silver,8)
    for j in (-1,1):
        seam([guard(j*u,v) for u,v in [(.327,-.111),(.399,-.095),(.405,.02),
             (.393,.133),(.337,.149)]],.039,silver)
        seam([guard(j*u,v) for u,v in [(.083,-.113),(.028,-.117),(.013,-.156),(0,-.113),
             (.022,-.021),(.018,.014),(.02,.049),(.054,.141)]],.027,silver)
        # Inset webbing along the arch and steel ribs over the heel.
        def rail(z,y,w=.008):
            return centre(z)+j*(last_at(z)[0]+w),y,z
        for offset in (-.127,0,.127):
            seam([rail(z+offset,y) for z,y in [
                (-.09,.216),(-.047,.375),(.016,.413),(.057,.402),(.127,.207)]],.021,patina)
        seam([rail(-.558,.09),rail(-.558,.299),rail(-.569,.538)],.029,silver)
        seam([rail(-.558,.315),rail(-.675,.321),rail(-.733,.328),
              (x+j*.349,.334,-.781),(x+j*.118,.344,-.827)],.033,silver)
    seam(loop(16,lambda a:(x+.142*cos(a),.34+.142*sin(a),-.842)),.029,silver)
    oval(x,.342,-.812,.115,.115,.061,rubber,bone)
