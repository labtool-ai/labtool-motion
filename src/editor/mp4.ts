/**
 * One silent, constant-rate AVC track. Each WebCodecs chunk is a length-prefixed
 * access unit. Store the samples in decode order, one contiguous mdat chunk.
 * The short export limit keeps all offsets and times within 32 bits.
 */
const ascii = (value: string) => new Uint8Array(new TextEncoder().encode(value))
const zeros = (size: number) => new Uint8Array(size)
const u16 = (...values: number[]) => new Uint8Array(values.flatMap((n) => [n >>> 8, n]))
const u32 = (...values: number[]) =>
  new Uint8Array(values.flatMap((n) => [n >>> 24, n >>> 16, n >>> 8, n]))
const concat = (...parts: Uint8Array[]) => {
  const data = zeros(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const part of parts) {
    data.set(part, offset)
    offset += part.length
  }
  return data
}
function box(type: string, ...parts: Uint8Array[]) {
  return concat(u32(8 + parts.reduce((n, p) => n + p.length, 0)), ascii(type), ...parts)
}
function full(type: string, ...parts: Uint8Array[]) {
  return box(type, u32(0), ...parts)
}
export interface Sample {
  data: Uint8Array<ArrayBuffer>
  key: boolean
  index: number
}
export function mux(width: number, height: number, rate: number, avcC: Uint8Array, samples: Sample[]) {
  const count = samples.length
  if (
    !count ||
    !samples[0].key ||
    !avcC.length ||
    new Set(samples.map((s) => s.index)).size !== count ||
    samples.some((s) => s.index < 0 || s.index >= count || !Number.isInteger(s.index))
  )
    throw Error('INVALID_TRACK')
  const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'))
  const matrix = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000)
  const times = u32(0, 0, rate, count)
  const mvhd = full('mvhd', times, u32(65536), u16(256), zeros(10), matrix, zeros(24), u32(2))
  const tkhd = box(
    'tkhd',
    u32(7, 0, 0, 1, 0, count),
    zeros(16),
    matrix,
    u32(width * 65536, height * 65536),
  )
  const mdhd = full('mdhd', times, u16(0x55c4, 0))
  const hdlr = full('hdlr', u32(0), ascii('vide'), zeros(12), ascii('VideoHandler\0'))
  const vmhd = box('vmhd', u32(1), zeros(8))
  const dinf = box('dinf', full('dref', u32(1), box('url ', u32(1))))
  const avc1 = box(
    'avc1',
    zeros(6),
    u16(1),
    zeros(16),
    u16(width, height),
    u32(72 << 16, 72 << 16, 0),
    u16(1),
    zeros(32),
    u16(24, 65535),
    box('avcC', avcC),
  )
  const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []))
  const offsets = samples.map((s, i) => s.index - i)
  const composition = offsets.some(Boolean)
    ? box('ctts', u32(1 << 24, count, ...offsets.flatMap((d) => [1, d])))
    : zeros(0)
  function metadata(offset: number) {
    const stbl = box(
      'stbl',
      full('stsd', u32(1), avc1),
      full('stts', u32(1, count, 1)),
      composition,
      full('stss', u32(keys.length, ...keys)),
      full('stsc', u32(1, 1, count, 1)),
      full('stsz', u32(0, count, ...samples.map((s) => s.data.length))),
      full('stco', u32(1, offset)),
    )
    return box('moov', mvhd, box('trak', tkhd, box('mdia', mdhd, hdlr, box('minf', vmhd, dinf, stbl))))
  }
  const moov = metadata(ftyp.length + metadata(0).length + 8)
  const size = 8 + samples.reduce((n, s) => n + s.data.length, 0)
  return new Blob([ftyp, moov, u32(size), ascii('mdat'), ...samples.map((s) => s.data)], {
    type: 'video/mp4',
  })
}
