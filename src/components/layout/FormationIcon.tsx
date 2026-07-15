import type { IconKey } from '../../data/domainsData';

const stroke = 'var(--ati-petrol-700)';
const commonG = {
  fill: 'none' as const,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  strokeWidth: 2.4,
};

const ICONS: Record<IconKey, React.ReactNode> = {
  maconnerie: (
    <g {...commonG}>
      <rect x="10" y="14" width="20" height="10" />
      <rect x="34" y="14" width="20" height="10" />
      <rect x="22" y="28" width="20" height="10" />
      <rect x="46" y="28" width="14" height="10" />
      <rect x="4" y="28" width="14" height="10" />
      <rect x="10" y="42" width="20" height="10" />
      <rect x="34" y="42" width="20" height="10" />
    </g>
  ),
  bois: (
    <g {...commonG}>
      <ellipse cx="32" cy="14" rx="22" ry="6" />
      <path d="M10 14v36c0 3.3 9.85 6 22 6s22-2.7 22-6V14" />
      <path d="M16 22c4 2 12 4 16 4s12-2 16-4M16 34c4 2 12 4 16 4s12-2 16-4" />
    </g>
  ),
  grosoeuvre: (
    <g {...commonG}>
      <path d="M8 56V20l24-12 24 12v36" />
      <rect x="20" y="30" width="10" height="10" />
      <rect x="34" y="30" width="10" height="10" />
      <rect x="27" y="44" width="10" height="12" />
    </g>
  ),
  plan: (
    <g {...commonG}>
      <rect x="8" y="10" width="48" height="44" />
      <path d="M8 22h48M8 34h28M36 22v32" />
      <circle cx="46" cy="44" r="4" />
    </g>
  ),
  beton: (
    <g {...commonG}>
      <circle cx="22" cy="34" r="14" />
      <circle cx="22" cy="34" r="5" />
      <path d="M36 34h18M40 22l14 8M40 46l14-8" />
    </g>
  ),
  enduits: (
    <g {...commonG}>
      <rect x="6" y="22" width="40" height="14" />
      <path d="M46 26h6v6h-6M52 29v22" />
      <circle cx="52" cy="55" r="3" />
    </g>
  ),
  securite: (
    <g {...commonG}>
      <path d="M10 44c0-13 9.85-22 22-22s22 9 22 22" />
      <path d="M6 44h52v6H6zM32 22V14M22 18h20" />
    </g>
  ),
  charpente: (
    <g {...commonG}>
      <path d="M6 50L32 14l26 36" />
      <path d="M14 50L32 24l18 26M32 24v26M22 38h20" />
    </g>
  ),
  carrelage: (
    <g {...commonG}>
      <rect x="8" y="8" width="20" height="20" />
      <rect x="36" y="8" width="20" height="20" />
      <rect x="8" y="36" width="20" height="20" />
      <rect x="36" y="36" width="20" height="20" />
    </g>
  ),
};

export default function FormationIcon({ name }: { name: IconKey }) {
  return (
    <svg
      viewBox="0 0 64 64"
      stroke={stroke}
      width="100%"
      height="100%"
      aria-hidden="true"
    >
      {ICONS[name] ?? ICONS.plan}
    </svg>
  );
}
