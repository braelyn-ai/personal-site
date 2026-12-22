"""Close-range detail on the artist's rig. Dimensions in hall units."""
from math import cos, exp, sin
import numpy as np


def ease(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)


def crop(p):
    x,y,z=p
    # Short sides and a soft, slightly receding hairline at the temples.
    edge=12.71+.56*z+.16*abs(x)+.047*cos(x*9+.27)
    temple=ease(.4,.68,abs(x))*ease(.23,.61,z)
    return y-edge-.126*temple


def prepare(vertices,polygons,tone,binding):
    # The source rig includes opaque cards for lashes/eyebrows, meant for
    # viewing across the room. Keep the two corneas and the primary skin
    # shell. Rebuild the detail on the actual curved surface instead.
    skin,eyes=5189,5595
    assert len(vertices)==5877
    triangles=[tuple(map(int,f)) for f in polygons if f.max()<eyes]
    pts=vertices[:eyes].tolist()
    tones=tone[:eyes].tolist()
    bones=binding[:eyes].tolist()
    pupil=[i>=skin for i in range(eyes)]

    # Refine only the long edges over the beard and hairline. Split either
    # side of a shared edge once, preserving the original skin weights.
    for _ in range(3):
        mid={}
        out=[]
        for i,j,k in triangles:
            if max(pts[i][1],pts[j][1],pts[k][1])<11.53:
                out.append((i,j,k))
                continue
            cuts=[]
            for a,b in ((i,j),(j,k),(k,i)):
                v,w=pts[a],pts[b]
                x,y,z=((m+n)*.5 for m,n in zip(v,w))
                if y<11.53:
                    cuts.append(None)
                    continue
                line=abs(crop((x,y,z)))
                brow=12.77<y<12.965 and z>.62
                beard=11.6<y<12.5 and z>.21
                # Finer near the moustache, brows and iris.
                threshold=.024 if pupil[a] or brow else .043 if line<.14 or beard else .16
                if sum((m-n)**2 for m,n in zip(v,w))<threshold**2:
                    cuts.append(None)
                    continue
                key=(min(a,b),max(a,b))
                if key not in mid:
                    mid[key]=len(pts)
                    pts.append([x,y,z])
                    tones.append([(m+n)*.5 for m,n in zip(tones[a],tones[b])])
                    u=bones[a]
                    h=bones[b]
                    bones.append([u[0],u[1],(u[2]+h[2])//2,u[3]] if u[:2]==h[:2] else u)
                    pupil.append(pupil[a])
                cuts.append(mid[key])
            count=3-cuts.count(None)
            if count==0:
                out.append((i,j,k))
            elif count==3:
                a,b,c=cuts
                out.extend([(i,a,c),(a,j,b),(b,k,c),(a,b,c)])
            else:
                verts=[i,j,k]
                for r in range(3):
                    a,b,c=cuts[r:]+cuts[:r]
                    if a is not None and c is None:
                        x,y,z=verts[r:]+verts[:r]
                        out.extend([(x,a,z),(a,y,z)] if count==1 else [(x,a,z),(a,y,b),(a,b,z)])
                        break
        triangles=out

    # Dye follows the anatomy, rather than a jagged row of whole triangles.
    # The cloth binding controls the existing hem splitter in crowd.py.
    for i,point in enumerate(pts):
        x,y,z=point
        # The source rig swaps abruptly between shoulder and skull at the
        # clavicle. Fade both into the spine at the neck of the tee.
        if 10.37<y<11.77 and abs(x)<1.36:
            if bones[i][1] in (6,12):
                shoulder=1.-ease(10.37,11.06,y)*(1.-ease(.72,1.36,abs(x)))
                bones[i][2]=round(bones[i][2]*shoulder)
            elif bones[i][0]==1 and bones[i][1]==2:
                bones[i][2]=round(bones[i][2]*ease(11.42,11.72,y))
        if y>11.63 and not pupil[i]:
            length=ease(-.026,.155,crop(point))
            wave=.012*sin(19*x+9*y)+.014*cos(21*z-13*x)
            point[0]+=.058*x*length
            point[1]+=(.075+wave)*length
            point[2]+=.056*z*length
        if y>10.9:
            margin=min(11.62-y,11.27-y-.207*z+.41*min(1,x*x))
            bones[i][3]=round(127+min(119,max(-110,margin*247)))
        if 8.86<y<10.36 and bones[i][0] in (6,12):
            bones[i][3]=round(127+min(117,max(-105,(y-9.472+.054*(abs(x)-1.65))*182)))
    # Soften the transition onto the deltoid along the shirt surface.
    # Running this over mesh edges keeps the inner sleeve and chest separate.
    xyz=np.array(pts)
    faces=np.array(triangles)
    x,y,_=xyz.T
    mask=(y>10.23)&(y<11.63)&(abs(x)>.73)
    strength=np.array([255.-q if a in (6,12) else q if b in (6,12) else 0. for a,b,q,_ in bones])
    i,j=faces.ravel(),faces[:,[1,2,0]].ravel()
    i,j=i[mask[i]],j[mask[i]]
    w=1./np.maximum(.04,np.linalg.norm(xyz[i]-xyz[j],axis=1))
    w/=np.bincount(i,w)[i]
    rate=[.78*ease(.73,1.08,abs(u))*ease(10.23,10.74,v) for u,v in xyz[mask,:2]]
    for _ in range(8):
        avg=np.bincount(i,w*strength[j],minlength=len(pts))
        strength[mask]+=rate*(avg[mask]-strength[mask])
    for i in np.flatnonzero(mask):
        bones[i][:3]=[1,6 if x[i]<0 else 12,round(strength[i])]
    return xyz,faces,np.array(tones),np.array(bones),pupil


def portrait(p,base,pupil):
    x,y,z=p
    side=abs(x)
    if pupil:
        d=((side-.262)**2+(y-12.715)**2)**.5
        shade=ease(.04,.053,d)
        light=(1.-ease(0,.013,((x-.016-.258*(1 if x>0 else -1))**2+(y-12.732)**2)**.5))
        iris=ease(.021,.028,d)*(1.-ease(.035,.044,d))
        col=[20+shade*s+light*155+iris*i for s,i in zip((123,109,91),(40,22,10))]
    elif y>11.53:
        grain=sin(276*x-52*z)*cos(173*y+117*z)
        line=crop(p)+grain*.022
        hair=ease(-.082,.141,line)
        sideburn=ease(.53,.69,side)*ease(12.145,12.67,y)*(1.-ease(.33,.56,z))
        hair=max(hair,sideburn*.8)
        # Cheek line, jaw, and a narrow moustache with a break at the lip.
        beard=ease(.21,.49,z)*ease(11.55,11.76,y)*(1.-ease(11.938,12.049,y-.83*side))
        bare=(1.-ease(.173,.252,side))*ease(11.938,12.042,y)
        beard*=1.-bare
        lip=12.219-.419*side
        moustache=ease(.88,.97,z)*(1.-ease(.18,.25,side))*ease(-.017,.02,y-lip)*(1.-ease(.064,.091,y-lip))
        beard=max(beard,moustache)*(.75+.144*grain)
        h=12.851+.023*sin(10*side-1.6)-.037*ease(.337,.496,side)
        width=.032-.021*ease(.248,.51,side)
        brow=ease(.63,.74,z)*ease(.084,.145,side)*(1.-ease(.438,.524,side))
        brow*=1.-ease(width-.011,width+.014,abs(y-h+.006*grain))
        beard=max(beard,.911*brow)
        hair=max(hair,beard)
        # Slightly cooler shadows at the brow bone and below the lower lip.
        shadow=exp(-((side-.261)/.207)**2-((y-12.79)/.104)**2)*ease(.59,.72,z)
        light=(1-.31*shadow)*(1+.022*grain)
        dye=1.+.14*grain+.21*brow
        col=[v*light*(1-hair)+h*hair*dye for v,h in zip(base,(36,30,33))]
    else:
        return None
    r,g,b=(max(0,min(255,round(v))) for v in col)
    return (r<<16)|(g<<8)|b


def edge_weight(a,b,t):
    # Interpolate the binding where a new seam crosses an edge. Keep
    # two influences, the same limit used by the GPU palette.
    weights={}
    for pair,amount in ((a,1-t),(b,t)):
        for joint,value in ([(pair,1.)] if isinstance(pair,str) else pair):
            weights[joint]=weights.get(joint,0.)+amount*value
    top=sorted(weights.items(),key=lambda entry:-entry[1])[:2]
    total=sum(amount for _,amount in top)
    return [(joint,amount/total) for joint,amount in top]


def shirt(verts,triangles,colors,seam,margins,weights,source):
    """Raise the tee off the torso, closing each sleeve and the crew neck
    with a narrow turned hem. Inner and outer edges have paired weights."""
    hems={n:seam[i,j,False] for (i,j,fabric),n in seam.items() if fabric}
    p=np.asarray(verts)
    t=np.asarray(triangles)
    # Interpolate the original normals across each cut. The tiny slivers
    # either side of the hem pull in different directions if split first.
    a,b,c=p[source].transpose(1,0,2)
    normals=np.zeros_like(p)
    area=np.cross(b-a,c-a)
    for j in range(3):
        np.add.at(normals,source[:,j],area)
    normals/=np.maximum(1e-10,np.linalg.norm(normals,axis=1)[:,None])
    for (a,b,fabric),i in seam.items():
        if fabric:
            w=margins[a]/(margins[a]-margins[b])
            normals[i]=normals[a]*(1.-w)+normals[b]*w
    normals/=np.maximum(1e-10,np.linalg.norm(normals,axis=1)[:,None])
    for i in [*np.flatnonzero(margins>=0),*hems]:
        x,y,z=p[i]
        drape=.046+.018*sin(11*y+3*x+.6*sin(8*x))+.008*cos(16*x+6*z-7*y)
        if i in hems:
            drape=.046 if y>10.9 else .06
            colors[i]=0x27262b
        verts[i]=p[i]+drape*normals[i]
    # Roll the edge into the opening. The gradient of the neckline
    # projected onto the torso also works at the top of the shoulders.
    edges={}
    for i,inner in hems.items():
        x,y,z=p[i]
        n=normals[i]
        if y>10.9:
            g=np.array([-.82*x,1.,.207])
            r=.046
        else:
            g=np.array([0.,-1.,0.])
            r=.06
        g-=n*np.dot(g,n)
        g/=max(.45,np.linalg.norm(g))
        edges[i]=[i,len(verts),len(verts)+1,inner]
        verts.extend([p[i]+r*(.824*n+.354*g),p[i]+r*(.281*n+.396*g)])
        weights.extend([weights[i],weights[i]])
        colors.extend([0x302e32,0x15151a])
    for tri in t:
        for i,j in zip(tri,(tri[1],tri[2],tri[0])):
            if i in hems and j in hems:
                for k in range(3):
                    a,b=edges[i][k:k+2]
                    d,c=edges[j][k:k+2]
                    triangles.extend([(d,a,b),(b,c,d)])
