/* Generate The Murojaah Favicon Set: An Eight Pointed Star On Emerald, The Same Shape As The Ayah Number Marker.
   Run: node scripts/generatefavicon.mjs. Output goes to public, no image dependency, PNG and ICO are encoded here. */
import { writeFile } from 'node:fs/promises'
import { deflateSync, crc32 } from 'node:zlib'

const BACKGROUND_COLOR = [21, 122, 75]
const STAR_COLOR = [255, 255, 255]
const STAR_OUTER_RADIUS = 0.37
const STAR_INNER_RADIUS = 0.25
const CENTER_DISC_RADIUS = 0.1
const ROUNDED_CORNER_RADIUS = 0.22
const SUPERSAMPLE_GRID = 4

/* Star Polygon In Unit Coordinates, Sixteen Points Alternating Outer And Inner Radius. */
const starPointList = Array.from({ length: 16 }, (unused, pointIndex) => {
  const radius = pointIndex % 2 === 0 ? STAR_OUTER_RADIUS : STAR_INNER_RADIUS
  const angle = -Math.PI / 2 + (pointIndex * Math.PI) / 8
  return [0.5 + radius * Math.cos(angle), 0.5 + radius * Math.sin(angle)]
})

/* Even Odd Point In Polygon Test. */
function isInsideStar(x, y) {
  let isInside = false
  for (let index = 0, previous = starPointList.length - 1; index < starPointList.length; previous = index++) {
    const [currentX, currentY] = starPointList[index]
    const [previousX, previousY] = starPointList[previous]
    if ((currentY > y) !== (previousY > y) && x < ((previousX - currentX) * (y - currentY)) / (previousY - currentY) + currentX) {
      isInside = !isInside
    }
  }
  return isInside
}

/* Whether A Unit Point Lies Inside The Rounded Square, Full Bleed Squares Skip The Rounding. */
function isInsideSquare(x, y, isRounded) {
  if (!isRounded) return true
  const cornerX = Math.min(x, 1 - x)
  const cornerY = Math.min(y, 1 - y)
  if (cornerX >= ROUNDED_CORNER_RADIUS || cornerY >= ROUNDED_CORNER_RADIUS) return true
  return Math.hypot(ROUNDED_CORNER_RADIUS - cornerX, ROUNDED_CORNER_RADIUS - cornerY) <= ROUNDED_CORNER_RADIUS
}

/* Colour Of One Unit Point As RGBA, Star Over Emerald With A Hollow Centre, Transparent Outside The Square. */
function sampleColor(x, y, isRounded) {
  if (!isInsideSquare(x, y, isRounded)) return [0, 0, 0, 0]
  const isCenterDisc = Math.hypot(x - 0.5, y - 0.5) <= CENTER_DISC_RADIUS
  return [...(isInsideStar(x, y) && !isCenterDisc ? STAR_COLOR : BACKGROUND_COLOR), 255]
}

/* Render A Square Icon With Supersampling, Returns Raw RGBA Bytes. */
function renderIcon(size, isRounded) {
  const pixelBuffer = Buffer.alloc(size * size * 4)
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const total = [0, 0, 0, 0]
      for (let subRow = 0; subRow < SUPERSAMPLE_GRID; subRow += 1) {
        for (let subColumn = 0; subColumn < SUPERSAMPLE_GRID; subColumn += 1) {
          const sample = sampleColor((column + (subColumn + 0.5) / SUPERSAMPLE_GRID) / size, (row + (subRow + 0.5) / SUPERSAMPLE_GRID) / size, isRounded)
          for (let channel = 0; channel < 3; channel += 1) total[channel] += sample[channel] * sample[3]
          total[3] += sample[3]
        }
      }
      const offset = (row * size + column) * 4
      const sampleCount = SUPERSAMPLE_GRID * SUPERSAMPLE_GRID
      for (let channel = 0; channel < 3; channel += 1) pixelBuffer[offset + channel] = total[3] === 0 ? 0 : Math.round(total[channel] / total[3])
      pixelBuffer[offset + 3] = Math.round(total[3] / sampleCount)
    }
  }
  return pixelBuffer
}

/* Encode RGBA Bytes As A PNG File. */
function encodePng(size, pixelBuffer) {
  const rowLength = size * 4
  const filtered = Buffer.alloc((rowLength + 1) * size)
  for (let row = 0; row < size; row += 1) {
    pixelBuffer.copy(filtered, row * (rowLength + 1) + 1, row * rowLength, (row + 1) * rowLength)
  }
  const buildChunk = (type, data) => {
    const chunk = Buffer.concat([Buffer.from(type), data])
    const header = Buffer.alloc(4)
    header.writeUInt32BE(data.length)
    const checksum = Buffer.alloc(4)
    checksum.writeUInt32BE(crc32(chunk))
    return Buffer.concat([header, chunk, checksum])
  }
  const imageHeader = Buffer.alloc(13)
  imageHeader.writeUInt32BE(size, 0)
  imageHeader.writeUInt32BE(size, 4)
  imageHeader.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), buildChunk('IHDR', imageHeader), buildChunk('IDAT', deflateSync(filtered)), buildChunk('IEND', Buffer.alloc(0))])
}

/* Pack PNG Images Into One ICO File, Modern Browsers Read PNG Payloads Inside ICO. */
function encodeIco(pngList) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngList.length, 4)
  let dataOffset = 6 + pngList.length * 16
  const entryList = pngList.map(({ size, png }) => {
    const entry = Buffer.alloc(16)
    entry[0] = size
    entry[1] = size
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(png.length, 8)
    entry.writeUInt32LE(dataOffset, 12)
    dataOffset += png.length
    return entry
  })
  return Buffer.concat([header, ...entryList, ...pngList.map(({ png }) => png)])
}

const formatPoint = ([x, y]) => `${(x * 64).toFixed(2)},${(y * 64).toFixed(2)}`
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${ROUNDED_CORNER_RADIUS * 64}" fill="rgb(${BACKGROUND_COLOR})"/><path fill-rule="evenodd" fill="#fff" d="M${starPointList.map(formatPoint).join('L')}Z M${32 + CENTER_DISC_RADIUS * 64},32a${CENTER_DISC_RADIUS * 64},${CENTER_DISC_RADIUS * 64} 0 1 0 ${-CENTER_DISC_RADIUS * 128},0a${CENTER_DISC_RADIUS * 64},${CENTER_DISC_RADIUS * 64} 0 1 0 ${CENTER_DISC_RADIUS * 128},0Z"/></svg>\n`
const iconTargetList = [
  ['public/appletouchicon.png', 180, false],
  ['public/icon192.png', 192, false],
  ['public/icon512.png', 512, false]
]
await writeFile('public/favicon.svg', svg)
for (const [filePath, size, isRounded] of iconTargetList) {
  await writeFile(filePath, encodePng(size, renderIcon(size, isRounded)))
}
await writeFile('public/favicon.ico', encodeIco([16, 32, 48].map((size) => ({ size, png: encodePng(size, renderIcon(size, true)) }))))
console.log('Favicon Set Written To public')
