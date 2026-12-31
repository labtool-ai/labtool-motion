import type { I18n } from '../locales/i18n'
// Only load the detector after a user chooses a recording or video. The decoded
// frames stay in the browser. Projects retain the sampled joints, not the video.
const root = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304'
const model =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
const indices = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 31, 32]
type Point = { x: number; y: number; z: number; visibility: number }
async function detector(tr: I18n['tr']) {
  try {
    const entry = root + '/vision_bundle.mjs'
    const { FilesetResolver, PoseLandmarker } = await import(entry)
    const files = await FilesetResolver.forVisionTasks(root + '/wasm')
    return await PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: model, delegate: 'CPU' },
      runningMode: 'VIDEO',
      numPoses: 1,
    })
  } catch {
    throw Error(tr('couldNotLoadThePoseModel'))
  }
}
function videoReady(el: HTMLVideoElement, event: string, signal: AbortSignal, tr: I18n['tr']) {
  return new Promise<void>((resolve, reject) => {
    const stop = new AbortController(),
      options = { signal: stop.signal }
    const abort = () => {
      stop.abort()
      reject(Error(tr('videoInterruptedTryADifferentFile')))
    }
    stop.signal.addEventListener('abort', () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
    })
    const timer = setTimeout(abort, 12000)
    el.addEventListener(
      event,
      () => {
        stop.abort()
        resolve()
      },
      options,
    )
    el.addEventListener('error', abort, options)
    signal.addEventListener('abort', abort, { once: true })
  })
}
export async function captureVideo(
  file: Blob,
  length: number,
  signal: AbortSignal,
  status: (s: string) => void,
  tr: I18n['tr'],
) {
  const video = document.createElement('video'),
    url = URL.createObjectURL(file)
  video.playsInline = true
  video.muted = true
  video.preload = 'auto'
  let runner
  try {
    const ready = videoReady(video, 'loadeddata', signal, tr)
    video.src = url
    await ready
    const duration = length || video.duration
    if (!(duration > 0.1 && duration <= 30.2)) throw Error(tr('chooseAFullBodyVideoOf'))
    status(tr('loadingPoseModel'))
    runner = await detector(tr)
    const n = Math.max(3, Math.ceil(duration * 12))
    const points: (number[] | null)[] = []
    for (let i = 0; i < n; i++) {
      signal.throwIfAborted()
      const t = (i * duration) / n
      if (i > 0) {
        const seek = videoReady(video, 'seeked', signal, tr)
        video.currentTime = t
        await seek
      }
      const frame: Point[] | undefined = runner.detectForVideo(video, Math.round(t * 1000))
        .worldLandmarks[0]
      const found = frame && [11, 12, 23, 24].every((k) => frame[k].visibility > 0.4)
      points.push(found ? indices.flatMap((k) => [frame[k].x, -frame[k].y, -frame[k].z]) : null)
      status(`${tr('extractingMotion')} ` + Math.round((100 * (i + 1)) / n) + '%')
    }
    const valid = points.filter(Boolean)
    if (valid.length < Math.max(2, n * 0.3)) throw Error(tr('tooFewClearFramesKeepOne'))
    // Fill brief occlusions and filter landmark jitter before retargeting.
    let previous = valid[0]!
    const filled = points.map((row) => (previous = row || previous))
    const frames = filled.map((row, i) =>
      row.map(
        (v, k) =>
          Math.round((v * 2 + (filled[i - 1] || row)[k] + (filled[i + 1] || row)[k]) * 250) / 1000,
      ),
    )
    return { type: 'capture', seconds: Math.min(30, duration), frames }
  } finally {
    runner?.close()
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
