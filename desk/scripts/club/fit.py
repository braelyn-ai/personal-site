"""One-time import from Am Wriezener Bahnhof's MakeHuman export (CC0).
blender -b --python scripts/club/fit.py -- path/to/assets/human.glb path/to/work/build.npz
The second input is the intermediate mesh made by tools/human/s2_build.py.
The derived mesh data is checked in. Normal builds don't need the simulator.
"""
import json
from pathlib import Path
import struct
import sys
import tempfile

import numpy as np


class Anatomy:
    def __init__(self, path):
        data = Path(path).read_bytes()
        length = struct.unpack_from('<I',data,12)[0]
        self.glb = json.loads(data[20:20+length])
        self.blob = data[28+length:]

    def view(self, index):
        view=self.glb['bufferViews'][index]
        start=view.get('byteOffset',0)
        return memoryview(self.blob)[start:start+view['byteLength']]

    def array(self, index):
        a = self.glb['accessors'][index]
        size = dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)[a['type']]
        dtype = {5120:'i1',5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        n=a['count']
        def read(i,count):
            stride=self.glb['bufferViews'][i].get('byteStride',np.dtype(dtype).itemsize*size)
            return np.ndarray((count,size),dtype=dtype,buffer=self.view(i),strides=(stride,np.dtype(dtype).itemsize))
        if 'sparse' in a:
            sparse=a['sparse']
            ix=np.frombuffer(self.view(sparse['indices']['bufferView']),dtype='<u2')
            out=np.zeros((n,size),dtype=dtype)
            out[ix]=read(sparse['values']['bufferView'],len(ix))
        elif 'bufferView' in a:
            out=read(a['bufferView'],n)
        else:
            out=np.zeros((n,size),dtype=dtype)
        if a.get('normalized'):
            return out.astype(np.float32)*(a.get('extras',{}).get('scale',1.)/np.iinfo(dtype).max)
        return out

    def shape(self, name, morphs):
        mesh=next(m for m in self.glb['meshes'] if m['name']==name)
        p=mesh['primitives'][0]
        a=p['attributes']
        v=self.array(a['POSITION']).copy()
        for key,target in zip(mesh['extras']['targetNames'],p['targets']):
            if key in morphs:
                v+=self.array(target['POSITION'])*morphs[key]
        return v,self.array(p['indices']).reshape(-1,3),{k:self.array(i) for k,i in a.items() if k!='POSITION'}

    def skeleton(self):
        skin=self.glb['skins'][0]
        names=[self.glb['nodes'][i]['name'] for i in skin['joints']]
        xyz=np.linalg.inv(self.array(skin['inverseBindMatrices']).reshape(-1,4,4))[:,3,:3]
        return names,xyz


# Aim for distinct profiles in silhouette as well as differences in skin,
# brow, eye and the amount the dancer is smiling or squinting.
looks = [
    ('m_light_mid','brown',dict(male=.57,asian=.47,jaw_wide=.25,brow_heavy=.34,eyes_slant=.32,blink=.66)),
    ('f_tan_young','brown',dict(female=.87,thin=.42,cheekbones=.34,lips_full=.5,nose_up=.19,smile=.36,blink=.86)),
    ('m_tan_young','brownlight',dict(male=.84,muscular=.31,lips_full=.22,nose_hump=.38,squint=.3,jaw_wide=.27)),
    ('f_dark_young','brown',dict(female=.7,african=.79,nose_wide=.28,smile=.58,blink=.51,cheeks_full=.43)),
    ('f_light_mid','green',dict(female=.47,old=.2,cheekbones=.6,nose_big=.25,eyes_hooded=.38,blink=.13)),
    ('m_light_young','grey',dict(male=.66,thin=.45,face_long=.3,brow_heavy=.32,nose_big=.41,eyes_bags=.32)),
    ('f_light_young2','lightblue',dict(female=.96,face_round=.26,chin_strong=.25,eyes_big=.33,blink=.79,smile=.26)),
    ('m_dark_mid','brown',dict(male=.51,african=.55,thin=.29,nose_big=.22,eyes_hooded=.15,blink=.19)),
]


def unit(v):
    return v/np.linalg.norm(v)


def tailor(body,xyz,idx,shape):
    # Remap the torso and sleeves to the same rest pose as the two-link
    # IK solver. Keep a single continuous surface over the shoulders.
    p=body['body.pos'].copy()
    for key,weight in shape.items():
        src='body.m.'+key
        if src in body:
            p+=body[src]*weight
    layers=idx in (0,3,7)
    tank=idx in (1,2,6)
    jacket=idx in (0,3,5,7)
    def dress(p,j,w):
        x,y,z=p.T
        def influence(*bones):
            return (np.isin(j,bones)*w).sum(axis=1)
        arm=influence(10,34)
        fore=influence(11,12,35,36)
        sleeve=arm+fore
        lower=influence(0)
        hood=((y-1.446)/.145).clip(0,1)
        # Match the jaw and nape exactly to each head.
        upper=(p-[0,1.7261,.004])*8.57+[0,12.76,0]
        torso=(p-[0,1.019,.022])*[9.05,7.63,7.95]+[0,7.36,0]
        torso[:,2]+=.16*hood
        out=torso*(1-sleeve[:,None])
        def frame(start,end):
            axis=unit(end-start)
            right=unit(np.cross([0,0,1],axis))
            return np.column_stack([right,axis,np.cross(axis,right)])
        for s,bone in [(-1,34),(1,10)]:
            elbow=np.array([s*1.88,8.61,.12])
            shoulder=np.array([s*1.55,11.03,0])
            wrist=np.array([s*2.,6.52,.38])
            for b,start,end in [(bone,shoulder,elbow),(bone+1,elbow,wrist)]:
                ratio=np.linalg.norm(end-start)/np.linalg.norm(xyz[b+1]-xyz[b])
                th=8.67 if b==bone else 8.19
                q=(p-xyz[b])@frame(xyz[b],xyz[b+1])
                q=start+(q*[th,ratio,th])@frame(start,end).T
                amount=influence(b,b+1) if b==bone+1 else influence(b)
                out+=q*amount[:,None]
        neck=((y-1.557)/.061).clip(0,1)
        out=out*(1-neck[:,None])+upper*neck[:,None]
        xx,yy,zz=out.copy().T
        # Loosen the shirt, taper it towards the belt. Project the outside
        # of its sleeves separately so the creases don't follow the torso.
        margin=11.34+.236*np.abs(xx)-yy
        if tank:
            margin=np.minimum(margin,np.minimum((.275-sleeve)*1.5,1.083+.29*(11.35-yy)-abs(xx)))
        elif not layers:
            margin=np.minimum(margin,np.maximum((.37-sleeve)*2,yy-9.51))
        if idx in (1,6):
            margin=np.minimum(margin,yy-9.21)
        cloth=margin>=0
        # A hem, a seam under each arm and transverse folds at the waist.
        r=np.sqrt((xx/1.53)**2+(zz/.957)**2)
        az=np.arctan2(zz,xx)
        ripple=np.sin(18*yy+2.7*np.sin(az*3)+.45*idx)
        taper=(1.+.04*np.sin(yy*2.7))*(1.096 if jacket else .993)
        hem=.048*ripple*np.exp(-((yy-8.3)/.72)**2)
        expand=((taper+hem)/r.clip(.7,1.44)-1.).clip(-.19,.46)
        base=.12 if jacket else .045
        drift=(expand*.71+base)*(1-hood)*(1-sleeve)*cloth
        out[:,0]+=drift*xx
        out[:,2]+=drift*zz
        axis_x=np.interp(yy,[6.52,8.61,11.03],[2.,1.88,1.55])*np.sign(xx)
        axis_z=np.interp(yy,[6.52,8.61,11.03],[.38,.12,0])
        coat=(.21+.13*ripple+.38*fore)*sleeve*cloth
        out[:,0]+=coat*(xx-axis_x)
        out[:,2]+=coat*(zz-axis_z)
        tuck=((8.51-yy)*2).clip(0,1)*(1-sleeve)
        out[:,0]*=1-.12*tuck
        out[:,2]-=tuck*.19
        out[:,2]*=1-.15*tuck
        # RGB multiplier and material selector. AO in the underarm, neck
        # and cuffs is stored once per vertex for the moving lights.
        armpit=np.exp(-((abs(xx)-1.4)**2+(yy-10.45)**2+zz**2)*4)
        shadow=1-.39*armpit-.29*np.exp(-((yy-11.78)**2+xx**2)*3)
        fold=(.95+.13*ripple+.11*np.sin(9*yy+4*np.sin(az+idx)))
        tint=np.where(cloth,fold*shadow,shadow)
        binding=np.column_stack([lower,1-lower-sleeve,arm,fore])
        tilt=((yy-11.46)/.67).clip(0,1)
        binding[:,1]*=1-tilt
        binding=np.column_stack([binding,tilt])
        primary=np.argsort(-binding,axis=1)[:,:2]
        factor=np.take_along_axis(binding,primary,axis=1)
        strength=factor[:,1]/factor.sum(axis=1).clip(.001)
        joint=np.array([0,1,6,7,2],dtype=int)[primary]
        joint+=6*((xx>0)[:,None] & (joint>=6)).astype(int)
        attrs=np.column_stack([joint,np.rint(strength*255),127+np.rint(margin.clip(-1,1)*100)]).astype('u1')
        return out,np.tile(np.rint(tint[:,None]*160),(1,3)).astype('u1'),attrs
    v,c,bind=dress(p,body['body.j'],body['body.w'])
    f=body['body.idx']
    # The existing belted trousers cover everything below the shirt.
    limit=7.6 if not jacket else 7.18
    keep=(v[:,1]>limit)|(bind[:,0]>=6)
    f=f[keep[f].all(1)]
    return dress,(v,f,c,body['body.weld'],bind)


def add_blinks(model, data):
    """Keep the original blink as a sparse displacement on each fitted head."""
    head=model.shape('head',{})[0]
    delta=(model.shape('head',{'blink':1})[0]-head)*8.57
    moving=np.flatnonzero(np.any(delta!=0,axis=1))
    data['blink']=np.rint(delta[moving]*8192).astype('<i2')
    for i,(_,_,shape) in enumerate(looks):
        # Welding and fitting the neckline changes the indices for each
        # outfit. Match the lids in the same fixed-point space as pack().
        name='top'+str(i)
        fitted={tuple(p):j for j,p in enumerate(data[name].tolist())}
        v=model.shape('head',shape)[0][moving]
        xyz=np.rint(((v-[0,1.7261,.004])*8.57+[0,12.76,0])*2048)
        ids=[fitted[tuple(p)] for p in xyz]
        assert len(set(ids))==len(moving)
        data[name+'Lids']=np.array(ids,dtype='<u2')


def extract(model, body, work):
    import bpy
    atlas = {}

    def sample(name, uv):
        if name not in atlas:
            image=next(i for i in model.glb['images'] if i['name']==name)
            file=work/(name.replace('/','_')+'.webp')
            file.write_bytes(model.view(image['bufferView']))
            texture=bpy.data.images.load(str(file))
            texture.colorspace_settings.name='Non-Color'
            w,h=texture.size
            pixels=np.empty((h,w,4),dtype=np.float32)
            texture.pixels.foreach_get(pixels.ravel())
            atlas[name]=pixels[::-1]
            bpy.data.images.remove(texture)
        pixels=atlas[name]
        h,w=pixels.shape[:2]
        return pixels[(uv[:,1]*h).astype(int).clip(0,h-1),(uv[:,0]*w).astype(int).clip(0,w-1)]

    data={}
    def pack(name, v, f, anchors, **details):
        # Remove splits along texture seams so normals stay continuous.
        _, ix, inv=np.unique(anchors,return_index=True,return_inverse=True)
        used, order=np.unique(inv.ravel()[f],return_inverse=True)
        src=ix[used]
        data[name]=np.rint(v[src]*(2048 if name.startswith('top') else 10000)).astype('<i2')
        data[name+'Faces']=order.reshape(-1,3).astype('<u2')
        for field,array in details.items():
            data[name+field]=array[src]

    names,xyz=model.skeleton()
    for i,(skin,iris,shape) in enumerate(looks):
        dress,shirt=tailor(body,xyz,i,shape)
        parts=[]
        for mesh in ('head','eyeL','eyeR','brows','lashes'):
            v,f,c=model.shape(mesh,shape)
            uv=c['TEXCOORD_0']
            if mesh=='head':
                region=c['_WELD'][:,1]
                face=region==0
                keep=face | (region==1)
                f=f[keep[f].all(1)]
                colors=sample('skin/'+skin+'/head',uv)[:,:3]
                tone=np.median(colors[face&(v[:,1]>1.74)&(v[:,2]>.055)],axis=0)
                ao=(.66+.34*((v[:,1]-1.598)/.065).clip(0,1))
                colors=colors/tone.clip(.17)*ao[:,None]
                colors[~face]=1.
            elif mesh.startswith('eye'):
                colors=sample('eye/'+iris,uv)[:,:3]*.64
            else:
                value=sample(mesh,uv[f].mean(axis=1))
                alpha=value[:,3] if value[:,3].min()<.99 else value[:,0]
                f=f[alpha>.28]
                colors=np.tile((.19,.137,.116),(len(v),1))
            verts=(v-[0,1.7261,.004])*8.57+[0,12.76,0]
            rgb=np.rint(colors.clip(0,1.5)*160).astype('u1')
            bind=np.tile([2,1,0,27],(len(v),1)).astype('u1')
            if mesh=='head':
                weld=body['head.weld']
                fitted,dye,weights=dress(v,body['head.j'],body['head.w'])
                verts[~face]=fitted[~face]
                bind[~face]=weights[~face]
                rgb[~face]=dye[~face]
            else:
                weld=np.arange(len(v))+1000000*len(parts)
            parts.append((verts,f,rgb,weld,bind))
        js,fs,cs,ws,bs=[],[],[],[],[]
        for v,f,rgb,weld,bind in parts+[shirt]:
            fs.append(f+sum(len(vv) for vv in js))
            js.append(v)
            cs.append(rgb)
            ws.append(weld)
            bs.append(bind)
        pack('top'+str(i),np.concatenate(js),np.concatenate(fs),np.concatenate(ws),Tone=np.concatenate(cs),Bind=np.concatenate(bs))

    # A hand-local frame with a radial axis (thumb), the direction along
    # the fingers and the back of the hand. Mirror this when fitting the left.
    p=xyz[names.index('RightHand')]
    first=[xyz[names.index('RightHand'+f+'1')] for f in ('Index','Middle','Ring','Pinky')]
    r=unit(first[0]-first[-1])
    n=unit(np.cross(np.mean(first,axis=0)-p,r))
    matrix=np.column_stack([r,unit(np.cross(r,n)),n])*7.9
    for name in ('handR','handR_lod'):
        v,f,c=model.shape(name,{})
        v=(v-p)@matrix
        uv=c['TEXCOORD_0']
        nail=sample('skin/roughness',uv)[:,1]
        pack(name,v,f,c['_WELD'][:,0],Rough=np.rint(nail*255).astype('u1'))
    add_blinks(model,data)
    return data


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as work:
        geometry=extract(Anatomy(sys.argv[-2]),np.load(sys.argv[-1]),Path(work))
        np.savez_compressed(Path(__file__).with_name('anatomy.npz'),**geometry)
