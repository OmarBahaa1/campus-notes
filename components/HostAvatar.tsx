export type Mood = "welcome" | "listening" | "concerned" | "shocked" | "happy";

const INK = "#1A1A1A";
const SKIN = "#D6A27C";
const SKIN_DARK = "#B07E5B";
const HOODIE = "#3D5A50";
const HOODIE_DARK = "#2E463E";
const PAPER = "#F9F8F6";

const LABELS: Record<Mood, string> = {
  welcome: "بيرحب بيك وماسك كوباية قهوة",
  listening: "مركز معاك",
  concerned: "قلقان شوية",
  shocked: "مصدوم وماسك راسه",
  happy: "مبسوط ومرتاح",
};

/**
 * A tired-but-friendly student in a hoodie. Flat line-art, 80x80 grid.
 */
export default function HostAvatar({ mood, size = 64 }: { mood: Mood; size?: number }) {
  const tilt = mood === "listening" ? -6 : mood === "concerned" ? 4 : 0;

  return (
    <svg
      viewBox="0 0 80 80"
      width={size}
      height={size}
      role="img"
      aria-label={LABELS[mood]}
      className="shrink-0"
    >
      <defs>
        <clipPath id="avatar-clip">
          <circle cx="40" cy="40" r="39" />
        </clipPath>
      </defs>

      <circle cx="40" cy="40" r="39" fill="#EEF2EF" />
      <circle cx="40" cy="40" r="39" fill="none" stroke="#E5E3DC" />

      <g clipPath="url(#avatar-clip)">
        <g className={`avatar-bob ${mood === "shocked" ? "avatar-shake" : ""}`}>
          {/* Body / hoodie */}
          <path d="M12 82 C12 63 24 55.5 40 55.5 C56 55.5 68 63 68 82 Z" fill={HOODIE} />
          <path d="M32 56.5 C34 61 46 61 48 56.5" fill="none" stroke={HOODIE_DARK} strokeWidth="2" />
          <path d="M37 60 L36.5 67 M43 60 L43.5 67" stroke={PAPER} strokeWidth="1.1" strokeLinecap="round" />
          <rect x="36" y="47" width="8" height="9" rx="3" fill={SKIN_DARK} />

          {/* Head (tilts with mood) */}
          <g
            style={{
              transform: `rotate(${tilt}deg)`,
              transformOrigin: "40px 52px",
              transition: "transform 380ms cubic-bezier(0.34, 1.56, 0.64, 1)",
            }}
          >
            <circle cx="27" cy="37.5" r="2.6" fill={SKIN} />
            <circle cx="53" cy="37.5" r="2.6" fill={SKIN} />
            <ellipse cx="40" cy="36" rx="13" ry="14" fill={SKIN} />
            {/* Hair */}
            <path
              d="M26.8 35 C25.6 23.5 32.6 18.6 41 18.8 C49.4 19 55 24 53.2 35 C51.4 29.2 46.4 26.6 40.2 27 C34.2 27.4 29.6 29.8 26.8 35 Z"
              fill={INK}
            />
            <path d="M37.5 19.5 C39.5 15.8 43.8 15.6 46 17.6" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
            {/* Nose */}
            <path d="M40.2 38.6 L39.3 41.2 L40.7 41.2" fill="none" stroke={SKIN_DARK} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />

            <g key={mood} className="avatar-pop">
              <Face mood={mood} />
            </g>
          </g>

          <Arms mood={mood} />
        </g>
      </g>
    </svg>
  );
}

function Face({ mood }: { mood: Mood }) {
  const line = { fill: "none", stroke: INK, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  // Tired under-eye bags (hidden when happy)
  const bags =
    mood !== "happy" ? (
      <g opacity={mood === "concerned" ? 0.45 : 0.22}>
        <path d="M33.4 40 Q35 40.9 36.6 40" {...line} strokeWidth="0.9" />
        <path d="M43.4 40 Q45 40.9 46.6 40" {...line} strokeWidth="0.9" />
      </g>
    ) : null;

  switch (mood) {
    case "welcome":
      return (
        <>
          <path d="M32.5 32.4 Q35 31.3 37.5 32.4 M42.5 32.4 Q45 31.3 47.5 32.4" {...line} strokeWidth="1.3" />
          <g className="avatar-blink">
            <ellipse cx="35" cy="37" rx="1.5" ry="1.9" fill={INK} />
            <ellipse cx="45" cy="37" rx="1.5" ry="1.9" fill={INK} />
          </g>
          {bags}
          <path d="M36.3 43.4 Q40 46.6 43.7 43.4" {...line} strokeWidth="1.4" />
        </>
      );
    case "listening":
      return (
        <>
          <path d="M32.5 31.2 Q35 29.8 37.5 31.2 M42.5 32.4 Q45 31.5 47.5 32.4" {...line} strokeWidth="1.3" />
          <g className="avatar-blink">
            <ellipse cx="35" cy="36.8" rx="1.8" ry="2.2" fill={INK} />
            <ellipse cx="45" cy="36.8" rx="1.8" ry="2.2" fill={INK} />
            <circle cx="35.6" cy="36.1" r="0.55" fill={PAPER} />
            <circle cx="45.6" cy="36.1" r="0.55" fill={PAPER} />
          </g>
          {bags}
          <path d="M38 44.2 Q40 45.2 42 44.2" {...line} strokeWidth="1.3" />
        </>
      );
    case "concerned":
      return (
        <>
          <path d="M32.5 30.8 Q35 29.4 37.5 31 M42.6 33 L47.4 32" {...line} strokeWidth="1.3" />
          <g className="avatar-blink">
            <ellipse cx="35" cy="37.4" rx="1.6" ry="1.5" fill={INK} />
            <ellipse cx="45" cy="37.4" rx="1.6" ry="1.5" fill={INK} />
          </g>
          {/* Heavy lids */}
          <path d="M32.9 36.3 L37.1 36.5 M42.9 36.5 L47.1 36.3" {...line} strokeWidth="1.1" />
          {bags}
          <path d="M36.4 44.6 Q38.2 43.4 40 44.4 T43.6 44.2" {...line} strokeWidth="1.3" />
        </>
      );
    case "shocked":
      return (
        <>
          <path d="M32.3 29.4 Q35 27.6 37.7 29.4 M42.3 29.4 Q45 27.6 47.7 29.4" {...line} strokeWidth="1.3" />
          <circle cx="35" cy="36.8" r="2.6" fill={PAPER} stroke={INK} strokeWidth="1" />
          <circle cx="45" cy="36.8" r="2.6" fill={PAPER} stroke={INK} strokeWidth="1" />
          <circle cx="35" cy="37" r="1" fill={INK} />
          <circle cx="45" cy="37" r="1" fill={INK} />
          {bags}
          <ellipse cx="40" cy="45" rx="2.1" ry="2.7" fill={INK} />
          {/* Sweat drop */}
          <path d="M55.5 25 Q57.6 28.6 55.5 29.6 Q53.4 28.6 55.5 25 Z" fill="#A9C1CF" />
        </>
      );
    case "happy":
      return (
        <>
          <path d="M32.5 31.8 Q35 30.6 37.5 31.8 M42.5 31.8 Q45 30.6 47.5 31.8" {...line} strokeWidth="1.3" />
          <path d="M33 37.6 Q35 35.4 37 37.6 M43 37.6 Q45 35.4 47 37.6" {...line} strokeWidth="1.5" />
          <circle cx="31.8" cy="41.4" r="2.1" fill="#E3A084" opacity="0.55" />
          <circle cx="48.2" cy="41.4" r="2.1" fill="#E3A084" opacity="0.55" />
          <path d="M35.6 42.6 Q40 48.4 44.4 42.6 Z" fill={INK} />
          <path d="M37.8 45.3 Q40 46.6 42.2 45.3" fill="none" stroke="#C9725E" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
  }
}

function Arms({ mood }: { mood: Mood }) {
  const arm = { fill: "none", stroke: HOODIE, strokeWidth: 6.5, strokeLinecap: "round" as const };

  if (mood === "welcome") {
    return (
      <>
        {/* Waving arm */}
        <g className="avatar-wave">
          <path d="M60 66 Q66.5 55 63.5 45.5" {...arm} />
          <circle cx="63.4" cy="43.6" r="3.4" fill={SKIN} />
        </g>
        {/* Coffee cup */}
        <g>
          <path d="M20 67 Q23 63 27 64" {...arm} />
          <path d="M21.2 57 L30.8 57 L29.8 68 L22.2 68 Z" fill={PAPER} stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
          <rect x="21.6" y="60.2" width="8.8" height="3.6" fill={HOODIE_DARK} opacity="0.35" />
          <circle cx="27.6" cy="64.6" r="3" fill={SKIN} />
          <path className="avatar-steam" d="M24.4 54.5 Q23.2 52.6 24.4 50.8 M27.6 54.5 Q26.4 52.4 27.6 50.4" fill="none" stroke={INK} strokeWidth="0.8" strokeLinecap="round" opacity="0.35" />
        </g>
      </>
    );
  }

  if (mood === "shocked") {
    return (
      <>
        <path d="M18 70 Q15 48 25.5 35" {...arm} />
        <circle cx="26" cy="33.6" r="3.6" fill={SKIN} />
        <path d="M62 70 Q65 48 54.5 35" {...arm} />
        <circle cx="54" cy="33.6" r="3.6" fill={SKIN} />
      </>
    );
  }

  if (mood === "listening") {
    // Hand on chin
    return (
      <>
        <path d="M59 70 Q58.5 57 46.5 51.5" {...arm} />
        <circle cx="44.6" cy="49.8" r="3.3" fill={SKIN} />
      </>
    );
  }

  return null;
}
