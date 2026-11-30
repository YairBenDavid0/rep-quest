// Generates the app icons (pixel-art Iron Golem) as PNGs with no dependencies.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const ART = [
  '................',
  '.....######.....',
  '....#s####s#....',
  '....#cc##cc#....',
  '....########....',
  '.....#dddd#.....',
  '..####ssss####..',
  '.#####s##s#####.',
  '.###.######.###.',
  '.##s.##ss##.s##.',
  '.##..######..##.',
  '.gg..#s##s#..gg.',
  '.....##..##.....',
  '.....##..##.....',
  '....s##..##s....',
  '....###..###....',
]
const C = {
  bg: [11, 11, 30], '#': [61, 242, 255], s: [34, 133, 140], c: [246, 241, 216], d: [11, 11, 30], g: [255, 210, 63],
  frame: [255, 210, 63], floor: [52, 52, 138],
}

function grid(withFrame) {
  const N = 32
  const g = Array.from({ length: N }, () => Array(N).fill(C.bg))
  if (withFrame)
    for (let i = 2; i < N - 2; i++) {
      for (const [x, y] of [[i, 1], [i, N - 2], [1, i], [N - 2, i]]) g[y][x] = C.frame
    }
  // floor line
  for (let x = 6; x < 26; x++) g[25][x] = C.floor
  ART.forEach((row, y) => [...row].forEach((ch, x) => { if (C[ch]) g[y + 9][x + 8] = C[ch] }))
  return g
}

function png(size, g) {
  const N = g.length
  const raw = Buffer.alloc(size * (size * 3 + 1))
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0
    for (let x = 0; x < size; x++) {
      const p = g[Math.floor((y * N) / size)][Math.floor((x * N) / size)]
      const o = y * (size * 3 + 1) + 1 + x * 3
      raw[o] = p[0]; raw[o + 1] = p[1]; raw[o + 2] = p[2]
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data])
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
    return Buffer.concat([len, td, c])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

const framed = grid(true)
writeFileSync('public/icon-192.png', png(192, framed))
writeFileSync('public/icon-512.png', png(512, framed))
writeFileSync('public/apple-touch-icon.png', png(192, framed))
writeFileSync('public/icon-maskable-512.png', png(512, grid(false)))

// SVG favicon
const g = framed
let rects = ''
g.forEach((row, y) => row.forEach((p, x) => { if (p !== C.bg) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="rgb(${p.join(',')})"/>` }))
writeFileSync('public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect width="32" height="32" fill="rgb(11,11,30)"/>${rects}</svg>`)
console.log('icons written')
