import type { ReactNode } from "react";
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from "react-native-svg";

import { NAIL_ASPECT_RATIO, nailPath } from "@/components/nail-path";
import { artColors, borderWidth, colors } from "@/theme/tokens";

/* Three designs of the catalog, drawn flat in the style of the logo. */
const WIDTH = 404;
const HEIGHT = 588;
const LILY_PETAL_ANGLES = [0, 60, 120, 180, 240, 300];

const inkLine = {
  stroke: colors.ink,
  strokeWidth: 8,
  strokeLinejoin: "round",
} as const;
const stemLine = {
  fill: "none",
  stroke: colors.ink,
  strokeWidth: 16,
} as const;

function LilyDrawing() {
  return (
    <>
      <Path d="M202 600C190 500 206 440 202 330" {...stemLine} />
      <Path
        d="M200 520C120 520 80 470 70 420C150 420 196 460 200 520Z"
        fill={artColors.leaf}
        {...inkLine}
      />
      <G transform="translate(202 270)">
        {LILY_PETAL_ANGLES.map((angle) => (
          <G key={angle} transform={`rotate(${angle})`}>
            <Path
              d="M0 6C-66-40-62-140 0-182C62-140 66-40 0 6Z"
              fill={colors.white}
              {...inkLine}
            />
            <Path
              d="M0-22C-22-60-18-104 0-128C18-104 22-60 0-22Z"
              fill={artColors.pink}
            />
          </G>
        ))}
        <Circle r={34} fill={artColors.magenta} {...inkLine} />
        <G fill={colors.white}>
          <Circle cx={-10} cy={-8} r={8} />
          <Circle cx={11} cy={-6} r={8} />
          <Circle cy={12} r={8} />
        </G>
      </G>
    </>
  );
}

function ButterflyWing() {
  return (
    <G {...inkLine}>
      <Path
        d="M-4 4C-36-124-176-168-170-52C-166 18-70 30-4 14Z"
        fill={artColors.indigo}
      />
      <Path
        d="M-4 12C-62 20-138 62-112 134C-90 182-20 126-4 44Z"
        fill={artColors.purple}
      />
      <Path
        d="M-34-18C-62-84-138-104-136-50C-134-14-76-2-34-18Z"
        fill={artColors.sky}
        stroke={artColors.gold}
      />
      <Path
        d="M-32 48C-62 56-92 84-80 112C-68 132-38 100-32 48Z"
        fill={artColors.lilac}
        stroke={artColors.gold}
      />
    </G>
  );
}

function ButterflyDrawing() {
  return (
    <G transform="translate(202 260) rotate(10)">
      <ButterflyWing />
      <G transform="scale(-1 1)">
        <ButterflyWing />
      </G>
      <Path
        d="M-8-40C-14-84-40-104-58-108M8-40C14-84 40-104 58-108"
        fill="none"
        stroke={colors.ink}
        strokeWidth={8}
        strokeLinecap="round"
      />
      <Rect x={-13} y={-50} width={26} height={150} rx={13} fill={colors.ink} />
    </G>
  );
}

function TulipDrawing() {
  return (
    <G transform="translate(202 600)">
      <Path d="M0 0C8-120-2-200 0-280" {...stemLine} />
      <G transform="translate(0 -350) scale(1.4)">
        <Path
          d="M-66-52C-84 40-46 84 0 84C46 84 84 40 66-52L32-8L0-78L-32-8Z"
          fill={artColors.yellow}
          {...inkLine}
        />
        <Path
          d="M-32-8C-34 34-18 66 0 84C18 66 34 34 32-8L0-78Z"
          fill={artColors.cream}
          {...inkLine}
        />
      </G>
      <Path
        d="M-2-10C-102-40-122-130-118-200C-52-160-6-100-2-10Z"
        fill={artColors.leaf}
        {...inkLine}
      />
    </G>
  );
}

const DESIGNS = {
  butterfly: { ground: artColors.lilac, drawing: <ButterflyDrawing /> },
  lily: { ground: artColors.lime, drawing: <LilyDrawing /> },
  tulip: { ground: artColors.mint, drawing: <TulipDrawing /> },
} satisfies Record<string, { ground: string; drawing: ReactNode }>;

export type DrawnNailDesign = keyof typeof DESIGNS;

export interface DrawnNailProps {
  design: DrawnNailDesign;
  width: number;
}

/** Decoration, hidden from TalkBack. */
export function DrawnNail({ design, width }: DrawnNailProps) {
  const { ground, drawing } = DESIGNS[design];
  const clipId = `drawn-nail-${design}`;
  const stroke = (borderWidth.nail * WIDTH) / width;
  return (
    <Svg
      width={width}
      height={width / NAIL_ASPECT_RATIO}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <Defs>
        <ClipPath id={clipId}>
          <Path d={nailPath(WIDTH, HEIGHT)} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        <Rect width={WIDTH} height={HEIGHT} fill={ground} />
        {drawing}
      </G>
      <Path
        d={nailPath(WIDTH, HEIGHT, stroke / 2)}
        fill="none"
        stroke={colors.ink}
        strokeWidth={stroke}
      />
    </Svg>
  );
}
