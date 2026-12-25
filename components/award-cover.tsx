import "./award-cover.css";

export default function AwardCover({
  place,
  title,
}: {
  place: string;
  title: string;
}) {
  return (
    <span className="award-print" aria-hidden>
      <span className="award-emblem">
        <span className="award-ribbon" />
        <span className="award-coin">
          <span
            style={{
              fontSize:
                place.length > 1 ? 40 / place.length + "cqw" : undefined,
            }}
          >
            {place}
          </span>
        </span>
        <svg viewBox="-120 -120 240 240">
          {[-1, 1].map((direction) => (
            <g key={direction} transform={"scale(" + direction + " 1)"}>
              <path
                d="M-12 96 Q-119 61 -95 -33"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              {Array.from({ length: 10 }, (_, i) => (
                <g
                  key={i}
                  transform={"rotate(" + (23 - 10 * i) + ") translate(-97 0)"}
                >
                  <path
                    d="M0 3 Q-14 -7 -9 -20 Q2 -11 0 3 M1 4 Q1 -10 12 -15 Q11 -3 1 4"
                    fill="currentColor"
                  />
                </g>
              ))}
            </g>
          ))}
          {[-1, 0, 1].map((i) => (
            <path
              key={i}
              transform={
                "translate(" +
                i * 29 +
                " " +
                (-98 + Math.abs(i) * 6) +
                ") scale(" +
                (i ? 0.7 : 1) +
                ")"
              }
              d="M0 -11 L3 -3 11 0 3 3 0 11 -3 3 -11 0 -3 -3Z"
              fill="currentColor"
            />
          ))}
        </svg>
      </span>
      <strong style={{ fontSize: Math.min(8, 115 / title.length) + "cqw" }}>
        {title}
      </strong>
      <span className="award-stripe" />
    </span>
  );
}
