import { crc32, deflateSync } from "node:zlib";

export type Rgb = readonly [number, number, number];

function chunk(type: string, data: Buffer): Buffer {
  const content = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const length = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);

  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(content));

  return Buffer.concat([length, content, checksum]);
}

/** A PNG of one colour with a band of another, so photos can be told apart. */
export function testPng(
  width: number,
  height: number,
  color: Rgb,
  band: Rgb,
): Buffer {
  const header = Buffer.alloc(13);

  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2], 8); // 8 bits per channel, RGB.

  const rows: Buffer[] = [];

  for (let y = 0; y < height; y += 1) {
    const rgb = y > height * 0.4 && y < height * 0.6 ? band : color;
    const row = Buffer.alloc(1 + width * 3); // The first byte: no filter.

    row.fill(Buffer.from(rgb), 1);
    rows.push(row);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
