"""랜딩 그림을 Blender 원본에서 렌더한다 (2026-11 미니룸 랜딩).

다섯 마리를 **같은 키 · 같은 바닥선**으로 찍는 것이 이 스크립트의 전부다. 가만히 선 첫 프레임에서
키와 바닥을 재고, 모든 컷을 그 틀로 찍는다 — 정사각형, 키의 1.7배 화면, 발은 아래에서 10% 자리.
그래서 랜딩 CSS 는 그림의 폭만 정하면 다섯의 발이 같은 줄에 선다. 틀을 바꾸면 `globals.css` 의
캐릭터 자리 계산(바닥 = 폭의 90%)도 함께 고친다.

Blender 원본(`<동물>_2.blend`)은 저장소에 없다. 손에 있는 사람이 돌린다.

    blender -b <동물>_2.blend --python scripts/render-landing-mascots.py -- <출력 폴더> <작업들> [한 변 px]

작업은 쉼표로 잇는다.
    still:<클립>:<프레임>:<시점>:<이름>[:바닥 비율]   한 장
    seq:<클립>:<시점>:<이름>                          클립 전체를 프레임마다
    grade:<png 파일>                                  이미 뜬 그림에 색 보정만 다시 건다
시점은 front(정면) · iso(미니룸) · side · y<요>p<피치>(예: y30p40 — 엎드려 자는 모습).

찍은 그림마다 마지막에 색 보정(`GRADE`)을 건다. 값은 사람이 색감 편집기에서 눈으로 맞춘 것이다.

seq 로 뽑은 프레임은 스프라이트 시트로 묶어 쓴다(춤 5×5 · 콕 6×6, 칸 360px). 프레임을 한 장에
묶는 이유는 `apps/web/components/MiniroomDemo.tsx` 맨 위 주석에 있다.
"""

import bpy, math, sys, os
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

# 색감 편집기(2026-12, 사람이 눈으로 맞춘 값)와 같은 보정. 앱 조명으로 렌더하면 앱과 같은 색이
# 나오지만, 랜딩의 파스텔 판 위에서는 가라앉아 보여서 한 겹 띄운다. 계산 순서가 결과를 바꾸므로
# 편집기와 같은 순서를 지킨다 — 밝기(선형 2^스톱) → 색온도(선형 R·B) → 중간 톤(v^(1/감마)) →
# 대비(0.5 축) → 채도(sRGB 휘도 축). 앞의 넷은 채널마다 따로라 256칸 표로 만든다.
GRADE = {'exposure': 0.31, 'warmth': -0.47, 'gamma': 1.41, 'contrast': 1.15, 'saturation': 1.26}

def grade_luts(g):
    v = np.arange(256, dtype=np.float64) / 255
    lin = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    def one(w):
        x = np.clip(lin * 2 ** g['exposure'] * w, 0, 1)
        x = np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
        x = x ** (1 / g['gamma'])
        return np.clip((x - 0.5) * g['contrast'] + 0.5, 0, 1).astype(np.float32)
    return [one(1 + 0.12 * g['warmth']), one(1.0), one(1 - 0.12 * g['warmth'])]

def grade(path, g=GRADE):
    # Blender 가 PNG 를 바이트 그대로(÷255) 읽고 쓰는 것을 확인했다 — 색 관리를 끄고 다룬다
    img = bpy.data.images.load(path, check_existing=False)
    img.colorspace_settings.name = 'Non-Color'
    px = np.empty(len(img.pixels), dtype=np.float32); img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    idx = np.rint(px[:, :3] * 255).astype(np.int32)
    lr, lg, lb = grade_luts(g)
    rgb = np.stack([lr[idx[:, 0]], lg[idx[:, 1]], lb[idx[:, 2]]], axis=1)
    y = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    rgb = np.clip(y[:, None] + (rgb - y[:, None]) * g['saturation'], 0, 1)
    px[:, :3] = np.floor(rgb * 255 + 0.5) / 255
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = path; img.file_format = 'PNG'; img.save()
    bpy.data.images.remove(img)

argv = sys.argv[sys.argv.index('--') + 1:]
out, jobs = argv[0], argv[1].split(',')
size = int(argv[2]) if len(argv) > 2 else 640
name = bpy.path.basename(bpy.data.filepath).split('_')[0]
sc = bpy.context.scene
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'):
        bpy.data.objects.remove(o)
try:
    sc.render.engine = 'BLENDER_EEVEE'
except TypeError:
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
sc.render.film_transparent = True
sc.render.resolution_x = size
sc.render.resolution_y = size
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'
# 조명은 앱의 캐릭터 창(`apps/desktop/src/renderer/pet/scene.ts` 의 `addLighting`)을 그대로 옮긴다.
# 랜딩 그림이 받은 뒤 바탕화면에서 보게 될 색과 같아야 하기 때문이다 — 예전에는 따로 맞춘 밝은
# 조명이라 앱보다 한 톤 밝게 나왔다. 앱이 톤 매핑 없이 sRGB 로 내보내므로 보기 변환은 Standard 다.
# three.js 의 방향광 세기는 Blender 태양광 세기와 단위가 같아(둘 다 확산 = 색 × 세기 × cos / π) 그대로
# 쓴다. 반구광은 하늘로 옮긴다 — three.js 는 법선 쪽 색을 섞어 쓰고, 하늘은 반구를 적분하므로
# 위아래 차이를 3/2 배로 늘려야 같은 값이 나온다. 앱의 캐릭터는 그림자를 받지 않으므로 그림자도 끈다.
def lin(h):
    c = [((h >> s_) & 255) / 255 for s_ in (16, 8, 0)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
nt = w.node_tree
for n in list(nt.nodes):
    if n.type != 'OUTPUT_WORLD': nt.nodes.remove(n)
HEMI, SKY, GROUND = 1.15, lin(0xffffff), lin(0xcbb9a4)
mid = [HEMI * (a + b) / (2 * math.pi) for a, b in zip(SKY, GROUND)]
tilt = [1.5 * HEMI * (a - b) / (2 * math.pi) for a, b in zip(SKY, GROUND)]
tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
z3 = nt.nodes.new('ShaderNodeCombineXYZ'); ma = nt.nodes.new('ShaderNodeVectorMath'); ma.operation = 'MULTIPLY_ADD'
bg = nt.nodes.new('ShaderNodeBackground'); out_ = next(n for n in nt.nodes if n.type == 'OUTPUT_WORLD')
nt.links.new(tc.outputs['Generated'], sep.inputs[0])
for i in range(3): nt.links.new(sep.outputs[2], z3.inputs[i])
nt.links.new(z3.outputs[0], ma.inputs[0]); ma.inputs[1].default_value = tilt; ma.inputs[2].default_value = mid
nt.links.new(ma.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1
# three.js 의 반구광은 확산광만 준다 — 하늘이 광택에 비치면 앱에 없는 잿빛이 한 겹 덮인다
lp = nt.nodes.new('ShaderNodeLightPath'); mix = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(lp.outputs['Is Glossy Ray'], mix.inputs[0]); nt.links.new(bg.outputs[0], mix.inputs[1])
nt.links.new(mix.outputs[0], out_.inputs[0])

# [three.js 위치(카메라 기준 — 앱 카메라는 거의 정면이다), 색, 세기]. 카메라를 따라 돌려 어느 시점에서
# 찍어도 앱 창에서처럼 왼쪽 위 앞에서 빛이 든다.
SUNS = {'key': ((2.6, 5.4, 4.2), 0xfff4e2, 2.1), 'fill': ((-3.4, 2.2, -2.6), 0xcfe2ff, 0.55),
        'rim': ((0, 1.4, -4.5), 0xffffff, 0.45)}
suns = {}
for nm, (_, hexc, power) in SUNS.items():
    d = bpy.data.lights.new(nm, 'SUN'); d.energy = power; d.color = lin(hexc); d.use_shadow = False
    o = bpy.data.objects.new(nm, d); sc.collection.objects.link(o); suns[nm] = o

def aim_lights():
    m = cam.matrix_world.to_3x3()
    right, up, back = m.col[0], m.col[1], m.col[2]
    for nm, ((x, y, z), _, _) in SUNS.items():
        to_light = (right * x + up * y + back * z).normalized()
        suns[nm].rotation_euler = to_light.to_track_quat('Z', 'Y').to_euler()

cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam

def bbox():
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.hide_render: continue
        ev = o.evaluated_get(dg); m = ev.to_mesh()
        for v in m.vertices:
            p = ev.matrix_world @ v.co
            lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
        ev.to_mesh_clear()
    return lo, hi

def use(clip, frame):
    if clip in bpy.data.actions:
        arm.animation_data.action = bpy.data.actions[clip]
    sc.frame_set(frame)

# 기준은 가만히 선 첫 프레임 — 키와 바닥을 여기서 재서 모든 컷에 같이 쓴다
use('idle', 0)
lo, hi = bbox()
H = hi.z - lo.z
root = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
O = H * 1.7  # 뛰거나 팔을 들어도 잘리지 않을 여유

def place(view, floor=0.10):
    if view == 'front':
        yaw, pitch = math.radians(-18), math.radians(6)
    elif view.startswith('y'):
        y_, p_ = view[1:].split('p')
        yaw, pitch = math.radians(float(y_)), math.radians(float(p_))
    elif view == 'side':
        yaw, pitch = math.radians(-62), math.radians(22)
    else:
        yaw, pitch = math.radians(-35), math.radians(28)
    c = root + Vector((0, 0, H * 0.55)); d = 12
    cam.location = c + Vector((math.sin(yaw) * math.cos(pitch) * d, -math.cos(yaw) * math.cos(pitch) * d, math.sin(pitch) * d))
    cam.rotation_euler = (math.radians(90) - pitch, 0, yaw)
    cd.ortho_scale = O; cd.shift_x = 0; cd.shift_y = 0
    bpy.context.view_layer.update()
    for _ in range(3):
        p = world_to_camera_view(sc, cam, root)
        cd.shift_x += (p.x - 0.5)
        cd.shift_y += (p.y - floor)
        bpy.context.view_layer.update()
    aim_lights()

for job in jobs:
    parts = job.split(':')
    kind = parts[0]
    if kind == 'still':
        _, clip, frame, view, tag = parts[:5]
        place(view, float(parts[5]) if len(parts) > 5 else 0.10); use(clip, int(frame))
        sc.render.filepath = os.path.join(out, f'{name}_{tag}.png')
        bpy.ops.render.render(write_still=True)
        grade(sc.render.filepath)
    elif kind == 'seq':
        _, clip, view, tag = parts
        place(view)
        act = bpy.data.actions[clip]
        f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
        os.makedirs(os.path.join(out, f'{name}_{tag}'), exist_ok=True)
        for f in range(f0, f1):
            use(clip, f)
            sc.render.filepath = os.path.join(out, f'{name}_{tag}', f'{f - f0:03d}.png')
            bpy.ops.render.render(write_still=True)
            grade(sc.render.filepath)
        print(f'SEQ {name} {clip} {f0}-{f1} fps={sc.render.fps}')
    elif kind == 'grade':
        grade(job.split(':', 1)[1])
