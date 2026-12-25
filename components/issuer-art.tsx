import { issuerNames, type Issuer } from "@/lib/issuer";
import "./issuer.css";

export function IssuerMark({ issuer }: { issuer: Issuer }) {
  return (
    <svg
      className="issuer-mark"
      aria-hidden
      viewBox="-60 -60 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
    >
      {issuer === "claude" ? (
        Array.from({ length: 18 }, (_, i) => (
          <path
            key={i}
            d={"M0 -10 V-" + (49 - ((i * 7) % 12))}
            strokeWidth={i % 3 === 0 ? 8 : 5}
            transform={"rotate(" + i * 20 + ")"}
          />
        ))
      ) : issuer === "google" ? (
        ["#4285f4", "#34a853", "#fbbc04", "#ea4335"].map((color, i) => (
          <g key={color} transform={"rotate(" + i * 90 + ")"} stroke={color}>
            <path
              d="M42 4 A42 42 0 0 1 4 42"
              strokeWidth="12"
              strokeLinecap="butt"
            />
            <circle cx="13" cy="13" r="6" fill={color} stroke="none" />
          </g>
        ))
      ) : issuer === "ibm" ? (
        Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={
              "M-" +
              (44 - Math.abs(3.5 - i) * 3) +
              " " +
              (i * 11 - 38.5) +
              " h" +
              (88 - Math.abs(3.5 - i) * 6)
            }
            strokeLinecap="square"
            strokeDasharray="22 6 24 6 22"
          />
        ))
      ) : issuer === "oracle" ? (
        <>
          <rect
            x="-48"
            y="-28"
            width="96"
            height="56"
            rx="28"
            strokeWidth="11"
          />
          <rect x="-29" y="-9" width="58" height="18" rx="9" strokeWidth="2" />
        </>
      ) : issuer === "aws" ? (
        <>
          <g strokeWidth="3">
            {[-1, 1, 0].map((i) => (
              <path
                key={i}
                transform={"translate(" + i * 21 + " " + (i ? 2 : -33) + ")"}
                d="M0 -17 17 -8 17 10 0 19 -17 10 -17 -8Z M-17 -8 0 1 17 -8 M0 1V19"
              />
            ))}
          </g>
          <path d="M-46 27 Q0 59 45 26 M34 23 48 23 46 37" strokeWidth="5" />
        </>
      ) : issuer === "sap" ? (
        <g strokeWidth="2" fill="currentColor">
          {[-1, 0, 1].map((i) => (
            <path
              key={i}
              opacity={1 - (i + 1) * 0.24}
              transform={"translate(0 " + i * 26 + ")"}
              d="M-46 0 18 -16 46 -4 -18 12Z"
            />
          ))}
        </g>
      ) : (
        <>
          <circle r="39" strokeDasharray="2 10" />
          <path d="M-18 0 -5 14 20 -14" />
        </>
      )}
    </svg>
  );
}

export function IssuerCover({ issuer }: { issuer: Issuer }) {
  return (
    <span data-issuer={issuer} className="issuer-cover" aria-hidden>
      <IssuerMark issuer={issuer} />
      <strong>{issuerNames[issuer]}</strong>
    </span>
  );
}
