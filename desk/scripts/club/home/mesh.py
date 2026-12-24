"""Small modelling primitives for the warehouse, in metres with Y up.

Keep a mesh per independently culled or moving assembly, not per screw.
Paint goes in COLOR_0. Opaque UVs carry finish and indirect visibility.
Printed surfaces have their own atlas coordinates and share one material.
"""
from collections import defaultdict
from contextlib import contextmanager
from math import cos, sin, pi, tau, sqrt
from random import Random

import bpy
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree

# Match the finish numbers in dev/src/home/daylight.frag.
MATTE, STEEL, CHROME, TIMBER, SLAB, BRICK, STUCCO, PAINT, RUBBER, FABRIC, LEAF, BULB, LED, RECORD, DISC, LAMP, TILE, GLAZE = range(18)
TERRAZZO, ZELLIGE, WEAVE, PEGBOARD, MURAL = 18, 19, 20, 21, 22
VISOR, GLASS, SKY, PRINT, DETAIL = 23, 24, 25, 26, 27
PEARL, LENS, HALOGEN, TREAD = 28, 29, 30, 31
CARBON, HIDE = 32, 33
SKIN, HAIR, RIB = 34, 35, 36
SATIN, VOILE, PLASTIC, FACEPLATE, STROBE = 37, 38, 39, 40, 41
PERFORATED = 42
OILED, CAST = 43, 44
LANTERN = 45
ink, tyre, iron, graphite, steel, alloy, bright = 0x141619, 0x232327, 0x333333, 0x454448, 0x717275, 0xb9b8b2, 0xe7e2db
ash, oak, walnut, brass, leather, clay = 0xca945d, 0xaf7342, 0x7d4426, 0xc8924f, 0xaf592e, 0xbd522f
milk, paper, amber, red, blue = 0xf3e7d4, 0xfff8eb, 0xffca70, 0xb32e1b, 0x0052aa
rng = Random(247)
uniform, choose = rng.uniform, rng.choice
X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
origin = V((0, 0, 0))
batch = defaultdict(lambda: ([], [], []))
frames = [('Hangar', Matrix.Identity(4))]


def pose(p, yaw=0, tilt=0, roll=0):
    return Matrix.Translation(p) @ Matrix.Rotation(yaw, 4, 'Y') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Rotation(roll, 4, 'Z')


@contextmanager
def group(name=None, p=origin, yaw=0, tilt=0, roll=0, scale=1):
    label, matrix = frames[-1]
    transform = matrix @ pose(p, yaw, tilt, roll)
    if scale != 1:
        transform = transform @ Matrix.Scale(scale, 4)
    frames.append((name or label, transform))
    try:
        yield
    finally:
        frames.pop()


def mesh(points, faces, color, kind=MATTE, smooth=False, uv=None, normals=None, weld=False):
    label, transform = frames[-1]
    material = {GLASS: 'Glass', VOILE: 'Glass', SKY: 'Exterior', PRINT: 'Print', DETAIL: 'Detail'}.get(kind, 'Solid')
    verts, polys, props = batch[label, material]
    base = len(verts)
    if weld:
        # Share positions across a UV seam. UVs and normals below still
        # refer to the original corners on each side.
        unique = {}
        indices = [unique.setdefault(tuple(p),len(unique)) for p in points]
        points = unique.keys()
    for p in points:
        x, y, z = transform @ V(p)
        verts.append((x, -z, y))
    if normals is not None:
        m = transform.to_3x3()
        normals = [(x, -z, y) for x, y, z in (m @ V(n) for n in normals)]
    for i, face in enumerate(faces):
        polys.append(tuple(base + (indices[v] if weld else v) for v in face))
        props.append((color[i] if isinstance(color, list) else color, kind,
                      smooth[i] if isinstance(smooth, list) else smooth,
                      [uv[v] for v in face] if uv else None,
                      [normals[v] for v in face] if normals is not None else None))


def box(x, y, z, w, h, d, color=iron, kind=MATTE, bevel=0):
    if bevel:
        # Inset all six faces, bridge the twelve edges and close the corners.
        half = (w/2, h/2, d/2)
        b = min(bevel, min(half)*.88)
        pts = [(x+i*(half[0]-b*(axis != 0)), y+j*(half[1]-b*(axis != 1)), z+k*(half[2]-b*(axis != 2)))
               for k in (-1, 1) for j in (-1, 1) for i in (-1, 1) for axis in range(3)]
        faces = []
        for face, axis in zip(cube, (2, 2, 1, 1, 0, 0)):
            faces.append(tuple(i*3+axis for i in face))
            for i, j in zip(face, face[1:]+face[:1]):
                other = 3 - axis - (i ^ j).bit_length() + 1
                if other > axis:
                    faces.append((j*3+axis, i*3+axis, i*3+other, j*3+other))
        for i in range(8):
            corner = (i*3, i*3+1, i*3+2)
            faces.append(corner if i.bit_count() % 2 else corner[::-1])
        mesh(pts, faces, color, kind)
    else:
        pts = [(x+i*w/2, y+j*h/2, z+k*d/2) for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)]
        mesh(pts, cube, color, kind)


cube = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]


def axis_frame(axis):
    axis = V(axis).normalized()
    u = axis.orthogonal().normalized()
    return u, axis.cross(u)


def lathe(p, axis, profile, color, kind=MATTE, n=20, caps=True, smooth=True):
    """Profile pairs run (axial distance, radius), facing out along the axis."""
    p, axis = V(p), V(axis).normalized()
    u, v = axis_frame(axis)
    ring = [u*cos(i*tau/n) + v*sin(i*tau/n) for i in range(n)]
    pts = [p + axis*t + radial*r for t, r in profile for radial in ring]
    faces = [(k+i, k+(i+1) % n, k+n+(i+1) % n, k+n+i)
             for k in range(0, len(pts)-n, n) for i in range(n)]
    normals = [smooth] * len(faces)
    if caps:
        faces += [tuple(reversed(range(n))), tuple(range(len(pts)-n, len(pts)))]
        normals += [False, False]
    mesh(pts, faces, color, kind, normals)


def tube(a, b, r, color=iron, kind=MATTE, n=10, r2=None, caps=True):
    delta = V(b) - V(a)
    lathe(a, delta, [(0, r), (delta.length, r if r2 is None else r2)], color, kind, n, caps, n >= 7)


def ring(p, axis, radius, r, color=steel, kind=STEEL, n=24, m=6):
    lathe(p, axis, [(sin(j*tau/m)*r, radius+cos(j*tau/m)*r) for j in range(m+1)],
          color, kind, n, False)


def ball(p, size, color, kind=MATTE, n=12, m=6):
    a, b, c = size
    pts = [V(p) + V((a*cos(t)*cos(h), b*sin(h), -c*sin(t)*cos(h)))
           for j in range(m+1) for h in [pi*(j/m-.5)*.995] for t in (tau*i/n for i in range(n))]
    faces = [(k+i, k+(i+1)%n, k+n+(i+1)%n, k+n+i) for k in range(0, m*n, n) for i in range(n)]
    mesh(pts, faces, color, kind, True)


def curve(points, r, color=iron, kind=MATTE, n=6):
    """Continuous parallel-transport tube for cables, pipes and stems."""
    points = list(map(V, points))
    axis = (points[1]-points[0]).normalized()
    u, _ = axis_frame(axis)
    pts = []
    for i, p in enumerate(points):
        tangent = (points[min(len(points)-1, i+1)]-points[max(i-1, 0)]).normalized()
        u = axis.rotation_difference(tangent) @ u
        axis = tangent
        v = axis.cross(u)
        rr = r[i] if isinstance(r, list) else r
        pts.extend(p + (u*cos(t)+v*sin(t))*rr for t in (tau*j/n for j in range(n)))
    faces = [(k+i, k+(i+1)%n, k+n+(i+1)%n, k+n+i)
             for k in range(0, len(pts)-n, n) for i in range(n)]
    mesh(pts, faces, color, kind, True)


def beam(a, b, w, d, color=iron, kind=STEEL):
    delta, centre = V(b) - V(a), (V(a)+V(b))/2
    rot = Y.rotation_difference(delta)
    mesh([centre+rot @ V((i*w/2, j*delta.length/2, k*d/2))
          for k in (-1, 1) for j in (-1, 1) for i in (-1, 1)], cube, color, kind)


def quads(rows, cols):
    return [(k, k+1, k+cols+1, k+cols)
            for i in range(rows-1) for j in range(cols-1) for k in (i*cols+j,)]


def strip(rows, color, kind=MATTE, smooth=False):
    mesh([p for row in rows for p in row], quads(len(rows), len(rows[0])), color, kind, smooth)


def panel(x, y, z, w, h, color, kind=MATTE, nx=1, ny=1):
    strip([[(x+(i/nx-.5)*w, y+(j/ny-.5)*h, z) for i in range(nx+1)] for j in range(ny+1)], color, kind)


def placard(p, w, h, region, yaw=0, tilt=0, roll=0, color=0xffffff, kind=PRINT):
    with group(None, p, yaw, tilt, roll):
        a, b, c, d = region
        mesh([(-w/2, -h/2, 0), (w/2, -h/2, 0), (w/2, h/2, 0), (-w/2, h/2, 0)],
             [(0, 1, 2, 3)], color, kind, uv=[(a,b+d), (a+c,b+d), (a+c,b), (a,b)])


def tint(rgb, strength):
    return sum(min(255, max(0, int(((rgb >> shift) & 255)*strength))) << shift for shift in (16,8,0))


def contact_patches(tree, size, samples):
    """Unfold the upper floor, plaster panels and the camera shelf into
    the green channel of the floor map. Blender axes are X, depth, up."""
    values = [1.] * (size*size)
    step = 19/size

    def patch(u,v,w,h,start,right,up,scale=1):
        normal = right.cross(up)
        rays = [right*d.x + up*d.y + normal*d.z for d in samples]
        for j in range(int(v/step),int((v+h)/step)+1):
            base = V(start)+up*(((j+.5)*step-v)/scale)
            for i in range(int(u/step),int((u+w)/step)+1):
                p = base+right*(((i+.5)*step-u)/scale)
                if normal.z and abs(p.x+4.267)<1.70 and abs(p.y-15.661)<1.49:
                    p.z = 3.562  # top of the rug
                blocked = 0.
                for d in rays:
                    dist = tree.ray_cast(p,d,1.45/scale)[3]
                    if dist is not None:
                        blocked += 1/(1+dist*3.1*scale)
                values[j*size+i] = max(.085,1-1.42*blocked/len(rays))

    # In the shader the floor samples the same UVs as downstairs. The
    # walls occupy two strips below it with room to filter at the edges.
    patch(.14,13.,8.55,5.02,(-9.36,13.,3.538),X,Y)
    patch(.14,.3,8.55,3.21,(-9.36,17.886,3.52),X,Z)
    patch(.14,4.3,3.28,3.21,(-9.36,15.891,3.52),X,Z)
    patch(10.,.3,5.,3.21,(-9.284,13.,3.52),Y,Z)
    patch(10.,4.3,5.,3.21,(-.922,18.,3.52),-Y,Z)
    # Two smaller islands, with enough density for individual film cans.
    patch(.4,8.,16.12,2.782,(-5.125,.009,1.4114),X,Y,13)
    patch(9.2,11.3,9.5,6.,(-5.455,.0037,2.06),X,-Z,5)
    return values


def contact_light(tree, destination):
    """Measure incident diffuse light near the floor at 3 cm intervals.

    The small field catches individual stool legs, bike tyres and tools
    without making every few centimetres of the slab a separate vertex.
    """
    size = 640
    samples = []
    for i in range(32):
        z = sqrt((i+.5)/32)
        r = sqrt(1-z*z)
        samples.append(V((cos(i*2.39996)*r, sin(i*2.39996)*r, z)))
    patches = contact_patches(tree,size,samples)
    values = []
    for j in range(size):
        for i in range(size):
            x,y = 19*((i+.5)/size-.5),19*(j+.5)/size
            blocked = 0.
            if y < 13.15 or x < -.67:
                # Sample the top of the kilim rather than its underside.
                rug = abs(x+5.906) < 2.01 and abs(y-3.181)<1.957
                p = V((x,y,.027 if rug else .009))
                for d in samples:
                    dist = tree.ray_cast(p,d,2.1)[3]
                    if dist is not None:
                        blocked += 1/(1+dist*2.3)
            shade = max(.064,1-1.42*blocked/len(samples))
            values.extend((shade,patches[j*size+i],shade,1.))
    field = bpy.data.images.new('Floor irradiance',width=size,height=size,alpha=False)
    field.colorspace_settings.name = 'Non-Color'
    field.pixels.foreach_set(values)
    field.file_format = 'PNG'
    field.filepath_raw = str(destination)
    field.save()
    bpy.data.images.remove(field)


def finish_scene(bake, destination):
    """Trace short occlusion rays, leaving long shadows to the live sun."""
    scene = bpy.context.scene
    # The moving meshes export at ground level, but spend most of their
    # time raised. Avoid baking four black tyre marks into the floor.
    def offset(name):
        moving = ('FC','LiftArms','LeftEye','RightEye','Hood','Engine','Leads','Struts','Pistons')
        return V((0,0,.91)) if name in moving else origin
    points, faces = [], []
    for (name, material), (verts, polys, props) in batch.items():
        if (material != 'Solid' and name != 'EllieInk') or name == 'Hood' or name.startswith(('Outside', 'PalmCanopy', 'FridgeDoor')):
            continue
        base = len(points)
        faces.extend(tuple(base+v for v in face) for face in polys)
        height = offset(name)
        points.extend(V(v)+height for v in verts)
    tree = BVHTree.FromPolygons(points, faces) if bake else None
    if bake:
        contact_light(tree,destination.with_name('footprint.png'))
    directions = [V((cos(i*2.39996)*sqrt(1-z*z), sin(i*2.39996)*sqrt(1-z*z), z))
                  for i in range(24) for z in [(i+.5)/12-1]]
    for (label, surface), (points, faces, props) in batch.items():
        name = label+'_'+surface
        height = offset(label)
        geom = bpy.data.meshes.new(name)
        geom.from_pydata(points, [], faces)
        geom.update()
        obj = bpy.data.objects.new(name, geom)
        scene.collection.objects.link(obj)
        mat = bpy.data.materials.get(surface)
        if mat is None:
            mat = bpy.data.materials.new(surface)
            mat.use_nodes = True
            nt = mat.node_tree
            colors = nt.nodes.new('ShaderNodeVertexColor')
            colors.layer_name = 'Paint'
            shader = nt.nodes.get('Principled BSDF')
            nt.links.new(colors.outputs[0], shader.inputs['Base Color'])
            if surface == 'Glass':
                shader.inputs['Alpha'].default_value = .18
                shader.inputs['Roughness'].default_value = .12
        geom.materials.append(mat)
        geom.uv_layers.new(name='Surface')
        colors = geom.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='CORNER')
        uv = geom.uv_layers['Surface']
        normals = []
        ao = {}
        for face, (rgb, kind, smooth, coords, custom) in zip(geom.polygons, props):
            face.use_smooth = smooth
            n = face.normal
            col = tuple(((rgb >> shift & 255) / 255)**2.2 for shift in (16,8,0))
            trace = tree is not None and (surface == 'Solid' or label == 'EllieInk') and kind not in (BULB, LED, LAMP, HALOGEN, RECORD) and not label.startswith(('Outside','FridgeDoor')) and label != 'Slab'
            for index, j in enumerate(face.loop_indices):
                vi = geom.loops[j].vertex_index
                shade = 1.
                if trace:
                    key = (vi, 0 if smooth else max(range(3), key=lambda k: abs(n[k]))+1)
                    if key not in ao:
                        # The two sides of the tattoo seam share a normal
                        # and position. Trace the same rays from both sides.
                        vertex = geom.vertices[vi].co
                        if label == 'EllieInk':
                            outward = V(custom[index])
                            p = vertex + outward*.004 + height
                        else:
                            outward = n
                            p = vertex.lerp(face.center, .08) + outward*.004 + height
                        blocked, weight = 0., 0.
                        for d in directions:
                            cosine = outward.dot(d)
                            if cosine <= .04:
                                continue
                            weight += cosine
                            dist = tree.ray_cast(p, d, 1.65)[3]
                            if dist is not None:
                                blocked += cosine/(1+dist*4.)
                        ao[key] = max(.13, 1. - blocked / max(.001, weight))
                    shade = ao[key]
                # The two sleeves use both texture coordinates for ink.
                # Carry their contact shade in the free vertex colour.
                colors.data[j].color = (shade,shade,shade,1.) if label=='EllieInk' else (*col,1.)
                if coords:
                    u, v = coords[index]
                    uv.data[j].uv = (u/2048, 1.-v/(3072 if kind == PRINT else 2048))
                else:
                    uv.data[j].uv = ((kind+.5)/64, 1.-shade)
                normals.append(custom[index] if custom else (0.,0.,0.))
        if any(prop[4] for prop in props):
            geom.normals_split_custom_set(normals)
        geom.update()
        print('Built', name, len(geom.vertices), flush=True)
