export interface PhotoInfo {
  type: "image/jpeg" | "image/webp";
  width: number;
  height: number;
}

/* Start-of-frame markers. C4, C8 and CC look like them and are something else. */
const NOT_FRAMES = [0xc4, 0xc8, 0xcc];

function jpegInfo(data: Buffer): PhotoInfo | undefined {
  let offset = 2;

  while (offset + 4 <= data.length && data[offset] === 0xff) {
    const marker = data.readUInt8(offset + 1);

    if (marker === 0xff) {
      offset += 1;
      continue;
    }

    const isFrame =
      marker >= 0xc0 && marker <= 0xcf && !NOT_FRAMES.includes(marker);

    if (isFrame) {
      return offset + 9 <= data.length
        ? {
            type: "image/jpeg",
            height: data.readUInt16BE(offset + 5),
            width: data.readUInt16BE(offset + 7),
          }
        : undefined;
    }

    // End of image, or the compressed data: no frame came before it.
    if (marker === 0xd9 || marker === 0xda) {
      return undefined;
    }

    offset += 2 + data.readUInt16BE(offset + 2);
  }

  return undefined;
}

function webpInfo(data: Buffer): PhotoInfo | undefined {
  if (data.length < 30) {
    return undefined;
  }

  const type = "image/webp";

  switch (data.toString("latin1", 12, 16)) {
    case "VP8 ":
      return {
        type,
        width: data.readUInt16LE(26) & 0x3fff,
        height: data.readUInt16LE(28) & 0x3fff,
      };
    case "VP8L": {
      const bits = data.readUInt32LE(21);

      return {
        type,
        width: (bits & 0x3fff) + 1,
        height: ((bits >>> 14) & 0x3fff) + 1,
      };
    }
    case "VP8X":
      return {
        type,
        width: data.readUIntLE(24, 3) + 1,
        height: data.readUIntLE(27, 3) + 1,
      };
    default:
      return undefined;
  }
}

/** Kind and size of a JPEG or WebP, from its bytes. Nothing for other files. */
export function photoInfo(data: Buffer): PhotoInfo | undefined {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return jpegInfo(data);
  }

  if (
    data.toString("latin1", 0, 4) === "RIFF" &&
    data.toString("latin1", 8, 12) === "WEBP"
  ) {
    return webpInfo(data);
  }

  return undefined;
}
