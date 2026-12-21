import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadFont, shapeLines, type ShapedLine } from "@/lib/og-text";

export const alt = "Campus Notes — إيه أكتر حاجة مضايقاك في الجامعة؟";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#F9F8F6";
const INK = "#1A1A1A";
const MUTED = "#6B6862";
const LINE = "#E5E3DC";
const ACCENT = "#3D5A50";
const ACCENT_DARK = "#2E463E";
const ACCENT_SOFT = "#EEF2EF";
const SKIN = "#D6A27C";
const SKIN_DARK = "#B07E5B";

const TEXT_WIDTH = 640;

export default async function Image() {
  const dir = join(process.cwd(), "assets/fonts");
  const [semiboldData, regularData] = await Promise.all([
    readFile(join(dir, "IBMPlexSansArabic-SemiBold.ttf")),
    readFile(join(dir, "IBMPlexSansArabic-Regular.ttf")),
  ]);
  const semibold = loadFont(semiboldData);
  const regular = loadFont(regularData);

  const headline = shapeLines(semibold, "إيه أكتر حاجة مضايقاك في الجامعة؟", 68, TEXT_WIDTH, 1.55);
  const subtitle = shapeLines(regular, "دقيقة واحدة · مجهول تماماً · من غير تسجيل", 32, TEXT_WIDTH);
  const cta = shapeLines(semibold, "قول اللي مضايقك", 30, TEXT_WIDTH, 1.4);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: PAPER,
          padding: 44,
        }}
      >
        <DotGrid />
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            position: "relative",
            backgroundColor: "#FFFFFF",
            border: `2px solid ${LINE}`,
            borderRadius: 36,
            boxShadow: `0 6px 0 0 ${LINE}`,
            padding: "0 60px 0 40px",
          }}
        >
          {/* Illustration (left) */}
          <div style={{ display: "flex", width: 330, height: 330, flexShrink: 0 }}>
            <Avatar />
          </div>

          {/* Text (right) */}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", marginBottom: 18 }}>
              <span
                style={{
                  fontFamily: "Plex Arabic",
                  fontSize: 28,
                  fontWeight: 600,
                  color: INK,
                  letterSpacing: 1,
                  marginRight: 12,
                }}
              >
                Campus Notes
              </span>
              <span style={{ width: 14, height: 14, borderRadius: 999, backgroundColor: ACCENT }} />
            </div>

            <Shaped lines={headline} color={INK} />

            <div style={{ display: "flex", marginTop: 10 }}>
              <Shaped lines={subtitle} color={MUTED} />
            </div>

            <div
              style={{
                display: "flex",
                marginTop: 34,
                backgroundColor: ACCENT,
                padding: "10px 38px",
                borderRadius: 999,
                boxShadow: `0 5px 0 0 ${ACCENT_DARK}`,
              }}
            >
              <Shaped lines={cta} color={PAPER} />
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Plex Arabic", data: semiboldData, weight: 600, style: "normal" }],
    },
  );
}

/** Faint dot grid behind the card (Satori doesn't tile CSS radial gradients). */
function DotGrid() {
  const step = 26;
  let d = "";
  for (let y = step / 2; y < size.height; y += step) {
    for (let x = step / 2; x < size.width; x += step) {
      d += `M${x - 1.8} ${y}a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0`;
    }
  }
  return (
    <svg
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${size.width} ${size.height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <path d={d} fill={INK} fillOpacity={0.12} />
    </svg>
  );
}

/** Pre-shaped Arabic lines, right-aligned. */
function Shaped({ lines, color }: { lines: ShapedLine[]; color: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
      {lines.map((l, i) => (
        <svg key={i} width={l.width} height={l.height} viewBox={`0 0 ${l.width} ${l.height}`}>
          <path d={l.d} fill={color} />
        </svg>
      ))}
    </div>
  );
}

/** Simplified HostAvatar ("welcome" mood): student in a green hoodie holding coffee. */
function Avatar() {
  return (
    <svg viewBox="0 0 80 80" width="330" height="330">
      <circle cx="40" cy="40" r="39" fill={ACCENT_SOFT} stroke={LINE} strokeWidth="0.6" />
      {/* Body */}
      <path d="M14 78 C14 63 25 55.5 40 55.5 C55 55.5 66 63 66 78 Q40 82 14 78 Z" fill={ACCENT} />
      <path d="M32 56.5 C34 61 46 61 48 56.5" fill="none" stroke={ACCENT_DARK} strokeWidth="2" />
      <path d="M37 60 L36.5 67 M43 60 L43.5 67" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" />
      <rect x="36" y="47" width="8" height="9" rx="3" fill={SKIN_DARK} />
      {/* Head */}
      <circle cx="27" cy="37.5" r="2.6" fill={SKIN} />
      <circle cx="53" cy="37.5" r="2.6" fill={SKIN} />
      <ellipse cx="40" cy="36" rx="13" ry="14" fill={SKIN} />
      <path
        d="M26.8 35 C25.6 23.5 32.6 18.6 41 18.8 C49.4 19 55 24 53.2 35 C51.4 29.2 46.4 26.6 40.2 27 C34.2 27.4 29.6 29.8 26.8 35 Z"
        fill={INK}
      />
      <path d="M37.5 19.5 C39.5 15.8 43.8 15.6 46 17.6" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M40.2 38.6 L39.3 41.2 L40.7 41.2" fill="none" stroke={SKIN_DARK} strokeWidth="1" strokeLinecap="round" />
      {/* Face */}
      <path d="M32.5 32.4 Q35 31.3 37.5 32.4 M42.5 32.4 Q45 31.3 47.5 32.4" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
      <ellipse cx="35" cy="37" rx="1.5" ry="1.9" fill={INK} />
      <ellipse cx="45" cy="37" rx="1.5" ry="1.9" fill={INK} />
      <path d="M33.4 40 Q35 40.9 36.6 40 M43.4 40 Q45 40.9 46.6 40" fill="none" stroke={INK} strokeWidth="0.9" strokeLinecap="round" opacity="0.22" />
      <path d="M36.3 43.4 Q40 46.6 43.7 43.4" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      {/* Waving arm */}
      <path d="M60 66 Q66.5 55 63.5 45.5" fill="none" stroke={ACCENT} strokeWidth="6.5" strokeLinecap="round" />
      <circle cx="63.4" cy="43.6" r="3.4" fill={SKIN} />
      {/* Coffee */}
      <path d="M20 67 Q23 63 27 64" fill="none" stroke={ACCENT} strokeWidth="6.5" strokeLinecap="round" />
      <path d="M21.2 57 L30.8 57 L29.8 68 L22.2 68 Z" fill={PAPER} stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
      <rect x="21.6" y="60.2" width="8.8" height="3.6" fill={ACCENT_DARK} opacity="0.35" />
      <circle cx="27.6" cy="64.6" r="3" fill={SKIN} />
      <path d="M24.4 54.5 Q23.2 52.6 24.4 50.8 M27.6 54.5 Q26.4 52.4 27.6 50.4" fill="none" stroke={INK} strokeWidth="0.8" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}
