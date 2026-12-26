"use client";
import "./palettes.css";

export const palettes = {
  travertine: {
    name: "Travertine",
    paper: "#f3eee3",
    field: "#194039",
    highlight: "#e1c092",
  },
  oxblood: {
    name: "Oxblood",
    paper: "#f1e7de",
    field: "#551f31",
    highlight: "#efb3a3",
  },
  nacre: {
    name: "Nacre",
    paper: "#edf2f3",
    field: "#193657",
    highlight: "#afdaec",
  },
};
export default function PalettePicker({
  active,
  select,
  admin = false,
}: {
  active: string;
  select: (key: string) => void;
  admin?: boolean;
}) {
  return (
    <div
      className="color-choices"
      data-admin={admin}
      role="group"
      aria-label="Section colors"
    >
      {!admin && (
        <span aria-live="polite">
          {palettes[active as keyof typeof palettes]?.name || "Custom"}
        </span>
      )}
      {Object.entries(palettes).map(([key, p]) => (
        <button
          key={key}
          type="button"
          aria-label={p.name + " palette"}
          aria-pressed={active === key}
          title={p.name}
          onClick={() => select(key)}
        >
          <span
            style={{
              background:
                "linear-gradient(120deg," +
                p.paper +
                " 33%, " +
                p.field +
                " 33% 66%, " +
                p.highlight +
                " 66%)",
            }}
          />
          {admin && p.name}
        </button>
      ))}
      {admin && (
        <button
          type="button"
          aria-pressed={active === "custom"}
          onClick={() => select("custom")}
        >
          Custom
        </button>
      )}
    </div>
  );
}
