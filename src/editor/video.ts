import { mux, type Sample } from './mp4'
export async function encode(
  canvas: HTMLCanvasElement,
  duration: number,
  draw: (t: number) => void,
  signal: AbortSignal,
  onProgress: (t: number) => void,
  fps = 30,
) {
  const { width, height } = canvas
  if (!window.VideoEncoder) throw Error('UNSUPPORTED')
  const settings = {
    width,
    height,
    framerate: fps,
    bitrate: Math.round(width * height * 5.6),
    latencyMode: 'realtime',
    avc: { format: 'avc' },
  } as const
  let config: VideoEncoderConfig | undefined
  for (const codec of ['avc1.42002a', 'avc1.4d002a', 'avc1.64002a']) {
    const candidate = { ...settings, codec }
    if ((await VideoEncoder.isConfigSupported(candidate)).supported) {
      config = candidate
      break
    }
  }
  if (!config) throw Error('UNSUPPORTED')
  const samples: Sample[] = []
  let description: Uint8Array | undefined
  let failure: DOMException | undefined
  const encoder = new VideoEncoder({
    output(chunk, meta) {
      const avcC = meta?.decoderConfig?.description
      if (avcC)
        description = ArrayBuffer.isView(avcC)
          ? new Uint8Array(avcC.buffer, avcC.byteOffset, avcC.byteLength).slice()
          : new Uint8Array(avcC).slice()
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      samples.push({ data, key: chunk.type === 'key', index: Math.round((chunk.timestamp * fps) / 1e6) })
    },
    error: (e) => {
      failure = e
    },
  })
  const total = Math.max(2, Math.round(duration * fps))
  const ts = (n: number) => Math.round((n * 1e6) / fps)
  try {
    encoder.configure(config)
    for (let i = 0; i < total; i++) {
      signal.throwIfAborted()
      if (failure) throw failure
      draw(i / (total - 1))
      const frame = new VideoFrame(canvas, { timestamp: ts(i), duration: ts(i + 1) - ts(i) })
      try {
        encoder.encode(frame, { keyFrame: i % 60 === 0 })
      } finally {
        frame.close()
      }
      if (i % 4 === 0) {
        onProgress(i / total)
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
      if (encoder.encodeQueueSize > 6) await encoder.flush()
    }
    await encoder.flush()
    signal.throwIfAborted()
    if (failure || !description || samples.length !== total) throw failure ?? Error('INCOMPLETE')
    return mux(width, height, fps, description, samples)
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
}
