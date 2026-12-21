/**
 * 캐릭터 썸네일을 굽는 화면. `scripts/make-thumbnails.js` 가 이걸 띄워 결과를 받아 간다.
 * 앱 동작과는 무관하다 — 배포본에는 들어가지 않는다(package.json 의 files 참고).
 *
 *   npm run thumbnails
 *
 * 팀 창의 썸네일은 예전에 창을 열 때마다 이 그림을 그렸다. glb 다섯 개(약 15MB)를 받아
 * 풀고 WebGL 로 그리는 동안 칸이 비어 있었다. 그런데 결과가 늘 똑같으므로 개발할 때 한 번
 * 굽고 커밋한다 (앱 아이콘과 같은 방식, `scripts/make-app-icon.js`). 앱은 구운 그림을
 * 번들에 담아 처음부터 들고 뜬다 (`team/thumbnails.ts`).
 */

import * as THREE from 'three'
import { CHARACTERS } from '@simsim-friends/shared/characters'
import { loadMascot, disposeMascot, scaleMascot, isRageMesh } from '../pet/mascot'
import { addLighting } from '../pet/scene'

/** 화면에 걸리는 크기(가장 큰 것이 캐릭터 고르기의 52×58)보다 넉넉히, 배율 2 로 뜬다 */
const WIDTH = 132
const HEIGHT = 148
const PIXEL_RATIO = 2
/** 40px 남짓으로 보이는 그림이라 이 정도면 손실이 눈에 띄지 않는다 */
const WEBP_QUALITY = 0.9

/** @returns 캐릭터 키 → WebP data URL */
async function renderCharacterThumbnails(): Promise<Record<string, string>> {
  // 모델을 먼저 다 불러 둔다. 그리는 동안에는 컨텍스트를 짧게 쥐고 있으려는 것이다.
  const mascots = await Promise.all(CHARACTERS.map((spec) => loadMascot(spec.key)))

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(PIXEL_RATIO)
  renderer.setSize(WIDTH, HEIGHT, false)

  const scene = new THREE.Scene()
  addLighting(scene)

  const camera = new THREE.PerspectiveCamera(30, WIDTH / HEIGHT, 0.1, 40)
  camera.position.set(0, 1.5, 6.6)
  camera.lookAt(0, 0.95, 0)

  const stand = new THREE.Group()
  stand.rotation.y = -0.3
  scene.add(stand)

  const thumbnails: Record<string, string> = {}
  CHARACTERS.forEach((spec, index) => {
    const mascot = mascots[index]
    /*
     * 쉬는 자세(바인드 포즈)가 아니라 `idle` 첫 프레임으로 세운다. 볼 붉힘·눈웃음 같은
     * 표정 부품은 동작 안에서 숨겨 두는 것이라, 쉬는 자세에서는 얼굴에 그대로 드러난다.
     */
    const mixer = new THREE.AnimationMixer(mascot.model)
    const idle = mascot.clips.find((clip) => clip.name === 'idle')
    if (idle) {
      mixer.clipAction(idle).play()
      mixer.update(0)
    }
    // 버럭의 붉은 겹은 접혀 있어도 머리 둘레에 몇 픽셀 비칠 수 있어, 캐릭터 창처럼 아예 끈다
    mascot.model.traverse((object) => {
      if (isRageMesh(object)) object.visible = false
    })
    stand.scale.setScalar(scaleMascot(mascot))
    stand.add(mascot.root)
    renderer.render(scene, camera)
    thumbnails[spec.key] = renderer.domElement.toDataURL('image/webp', WEBP_QUALITY)
    mixer.stopAllAction()
    mixer.uncacheRoot(mascot.model)
    disposeMascot(mascot)
  })

  renderer.dispose()
  renderer.forceContextLoss()
  return thumbnails
}

const target = window as unknown as { thumbnails?: Record<string, string>; thumbnailError?: string }
renderCharacterThumbnails().then(
  (thumbnails) => {
    target.thumbnails = thumbnails
    document.body.setAttribute('data-ready', 'true')
  },
  (error: unknown) => {
    target.thumbnailError = String(error)
    document.body.setAttribute('data-ready', 'true')
  },
)
