/** The Sebenza CV mark: a gold CV page with a green "approved" tick. Matches the social media profile picture. */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={(size * 670) / 560}
      viewBox="0 0 560 670"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 44 Q0 0 44 0 H300 L430 130 V536 Q430 580 386 580 H44 Q0 580 0 536 Z" fill="#F2B33D" />
      <path d="M300 0 V100 Q300 130 330 130 H430 Z" fill="#F8D27E" />
      <text x="205" y="340" textAnchor="middle" fontFamily="Poppins, sans-serif" fontWeight="800" fontSize="215" fill="#0B3D2E" letterSpacing="-6">
        CV
      </text>
      <rect x="70" y="398" width="270" height="26" rx="13" fill="#0B3D2E" opacity=".85" />
      <rect x="70" y="452" width="190" height="26" rx="13" fill="#0B3D2E" opacity=".5" />
      <circle cx="430" cy="540" r="118" fill="#0B3D2E" />
      <circle cx="430" cy="540" r="96" fill="#2FA37A" />
      <path d="M380 542 L415 577 L483 507" fill="none" stroke="#fff" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default BrandMark;
