// Generates the app icons as PNGs with no dependencies: three ink bars at
// 15:20:25 on white newsprint, standing on a cobalt baseline.
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const PAPER = [251, 251, 249]
const INK = [11, 11, 11]
const ACCENT = [22, 56, 212]

function grid() {
  const N = 32
  const g = Array.from({ length: N }, () => Array(N).fill(PAPER))
  const bars = [[8, 12], [14, 16], [20, 20]] // x start, height (15:20:25)
  for (const [x0, h] of bars) for (let x = x0; x < x0 + 4; x++) for (let y = 25 - h; y < 25; y++) g[y][x] = INK
  for (let x = 7; x < 25; x++) for (let y = 25; y < 27; y++) g[y][x] = ACCENT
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
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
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

const g = grid()
writeFileSync('public/icon-192.png', png(192, g))
writeFileSync('public/icon-512.png', png(512, g))
writeFileSync('public/apple-touch-icon.png', png(192, g))
writeFileSync('public/icon-maskable-512.png', png(512, g))
const rgb = (p) => `rgb(${p.join(',')})`
writeFileSync('public/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges"><rect width="32" height="32" fill="${rgb(PAPER)}"/><rect x="8" y="13" width="4" height="12" fill="${rgb(INK)}"/><rect x="14" y="9" width="4" height="16" fill="${rgb(INK)}"/><rect x="20" y="5" width="4" height="20" fill="${rgb(INK)}"/><rect x="7" y="25" width="18" height="2" fill="${rgb(ACCENT)}"/></svg>`)
console.log('icons written')
