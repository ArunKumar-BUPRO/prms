export function InstitutionalSeal({
  className = "size-10",
  variant = "navy",
}: {
  className?: string;
  variant?: "navy" | "light";
}) {
  const stroke = variant === "navy" ? "#0F172A" : "#FEF3C7";
  const accent = "#B45309";
  const fill = variant === "navy" ? "#FEF3C7" : "rgba(254, 243, 199, 0.12)";

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" fill={fill} stroke={accent} strokeWidth="1.5" />
      <circle cx="24" cy="24" r="17" stroke={stroke} strokeWidth="1" strokeDasharray="2 2" />
      <path
        d="M24 11L33 15V23.5C33 29.2 29.1 34.3 24 36C18.9 34.3 15 29.2 15 23.5V15L24 11Z"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 24.2H28.5M24 19V29.5"
        stroke={accent}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="19" r="1.4" fill={accent} />
    </svg>
  );
}
