"""Preview pictures of the kits: the light and ground they stand on, and a camera without perspective."""
import math

import bpy
from mathutils import Vector

import build_wilds


def stage(size, ground='#8BE36A'):
    for o in list(bpy.data.objects):
        if o.type in ('LIGHT', 'CAMERA', 'FONT') or o.name.startswith('Preview ground'):
            bpy.data.objects.remove(o, do_unlink=True)
    old = bpy.data.materials.get('Preview ground')
    if old is not None:
        bpy.data.materials.remove(old)
    build_wilds._preview_studio(size, ground=ground)


def camera(elev, yaw, target, ortho, distance=40.0):
    data = bpy.data.cameras.new('Preview camera')
    data.type = 'ORTHO'
    data.ortho_scale = ortho
    cam = bpy.data.objects.new('Preview camera', data)
    bpy.context.scene.collection.objects.link(cam)
    e, a = math.radians(elev), math.radians(yaw)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam.location = Vector(target) + d * distance
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam
