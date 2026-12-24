import type { Product } from "@/lib/sample-data";

interface ProductVisualProps {
  visual: Product["visual"];
  accent: string;
  size?: "md" | "sm";
}

export function ProductVisual({
  visual,
  accent,
  size = "md",
}: ProductVisualProps) {
  const iconClass = size === "sm" ? "h-12 w-12" : "h-28 w-28";

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${accent} ${
        size === "sm" ? "h-16 w-16 rounded-xl" : "h-52 w-full rounded-2xl"
      }`}
      aria-hidden="true"
    >
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/50 blur-xl" />
      <div className="absolute -bottom-6 -left-6 h-24 w-24 rounded-full bg-purple-300/30 blur-xl" />

      <div className="relative drop-shadow-[0_12px_18px_rgba(88,28,135,0.22)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
        {visual === "headphones" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <path
              d="M26 64C26 43 41 26 60 26C79 26 94 43 94 64"
              stroke="#5b21b6"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <rect x="18" y="58" width="20" height="36" rx="10" fill="#7c3aed" />
            <rect x="82" y="58" width="20" height="36" rx="10" fill="#7c3aed" />
            <rect x="26" y="64" width="10" height="24" rx="5" fill="#ede9fe" />
            <rect x="84" y="64" width="10" height="24" rx="5" fill="#ede9fe" />
          </svg>
        )}

        {visual === "watch" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <rect x="44" y="14" width="32" height="26" rx="8" fill="#6d28d9" />
            <rect x="44" y="80" width="32" height="26" rx="8" fill="#6d28d9" />
            <rect x="30" y="30" width="60" height="60" rx="18" fill="#4c1d95" />
            <rect x="37" y="37" width="46" height="46" rx="12" fill="#f5f3ff" />
            <circle cx="60" cy="60" r="14" fill="#ddd6fe" />
            <path
              d="M60 51V60L67 64"
              stroke="#6d28d9"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="90" y="49" width="6" height="14" rx="3" fill="#7c3aed" />
          </svg>
        )}

        {visual === "keyboard" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <rect x="10" y="36" width="100" height="48" rx="12" fill="#5b21b6" />
            <rect x="16" y="42" width="88" height="36" rx="8" fill="#ede9fe" />
            {[22, 34, 46, 58, 70, 82, 92].map((x) => (
              <rect
                key={`r1-${x}`}
                x={x}
                y="47"
                width="8"
                height="7"
                rx="2"
                fill="#7c3aed"
              />
            ))}
            {[22, 34, 46, 58, 70, 82].map((x) => (
              <rect
                key={`r2-${x}`}
                x={x}
                y="57"
                width="9"
                height="7"
                rx="2"
                fill="#8b5cf6"
              />
            ))}
            <rect x="22" y="67" width="14" height="6" rx="2" fill="#6d28d9" />
            <rect x="39" y="67" width="42" height="6" rx="2" fill="#6d28d9" />
            <rect x="84" y="67" width="14" height="6" rx="2" fill="#6d28d9" />
          </svg>
        )}

        {visual === "lamp" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <path
              d="M36 96H84"
              stroke="#5b21b6"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M60 94L76 58L46 34"
              stroke="#6d28d9"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M28 44C28 29 44 21 57 30L37 52C31 50 28 47 28 44Z"
              fill="#7c3aed"
            />
            <circle cx="48" cy="49" r="9" fill="#ddd6fe" />
          </svg>
        )}

        {visual === "backpack" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <path
              d="M46 30C46 21 52 16 60 16C68 16 74 21 74 30"
              stroke="#5b21b6"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <rect x="28" y="30" width="64" height="72" rx="22" fill="#6d28d9" />
            <rect x="38" y="60" width="44" height="30" rx="10" fill="#ede9fe" />
            <path
              d="M45 72H75"
              stroke="#7c3aed"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <rect x="42" y="42" width="36" height="8" rx="4" fill="#8b5cf6" />
          </svg>
        )}

        {visual === "stand" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <path
              d="M24 88H96"
              stroke="#5b21b6"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M36 86L60 44L84 86"
              stroke="#7c3aed"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect
              x="22"
              y="34"
              width="76"
              height="10"
              rx="5"
              transform="rotate(-14 22 34)"
              fill="#6d28d9"
            />
          </svg>
        )}

        {visual === "speaker" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <rect x="34" y="18" width="52" height="84" rx="26" fill="#5b21b6" />
            <circle cx="60" cy="46" r="14" fill="#ede9fe" />
            <circle cx="60" cy="46" r="7" fill="#7c3aed" />
            <circle cx="60" cy="78" r="10" fill="#ddd6fe" />
            <circle cx="60" cy="78" r="4" fill="#6d28d9" />
          </svg>
        )}

        {visual === "mug" && (
          <svg viewBox="0 0 120 120" className={iconClass} fill="none">
            <path
              d="M80 48H89C96 48 100 53 100 60C100 67 96 72 89 72H80"
              stroke="#5b21b6"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <rect x="28" y="34" width="54" height="62" rx="14" fill="#6d28d9" />
            <rect x="26" y="28" width="58" height="10" rx="5" fill="#4c1d95" />
            <rect x="36" y="50" width="38" height="12" rx="6" fill="#ede9fe" />
          </svg>
        )}
      </div>
    </div>
  );
}
