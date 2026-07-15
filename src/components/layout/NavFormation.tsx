import './NavFormation.css';
import type { DomainKey } from '../../data/domainsData';

interface NavFormationProps {
  activeDomain: DomainKey;
  onSelect: (domain: DomainKey) => void;
}

const DOMAIN_TABS: { key: DomainKey; label: string; icon: React.ReactNode }[] = [
  {
    key: 'batiment',
    label: 'BÂTIMENT',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20V8l8-4 8 4v12" />
        <path d="M4 20h16" />
        <rect x="8" y="10" width="3" height="3" />
        <rect x="13" y="10" width="3" height="3" />
        <rect x="10" y="15" width="4" height="5" />
      </g>
    ),
  },
  {
    key: 'cao',
    label: 'CAO',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" />
        <path d="M3 9h18M3 15h12M15 15v6" />
        <circle cx="18" cy="18" r="1.5" />
      </g>
    ),
  },
  {
    key: 'video',
    label: 'VIDÉO',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="6" width="13" height="12" rx="1" />
        <path d="M16 10l5-3v10l-5-3z" />
      </g>
    ),
  },
  {
    key: 'photo',
    label: 'PHOTO',
    icon: (
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="6" width="18" height="14" rx="1" />
        <path d="M8 6l1.5-2h5L16 6" />
        <circle cx="12" cy="13" r="3.5" />
      </g>
    ),
  },
];

export default function NavFormation({ activeDomain, onSelect }: NavFormationProps) {
  return (
    <nav className="domain-rail" id="domain-rail" aria-label="Domaines de formation">
      {DOMAIN_TABS.map((tab) => (
        <button
          key={tab.key}
          className={`domain-btn${activeDomain === tab.key ? ' is-active' : ''}`}
          data-domain={tab.key}
          type="button"
          aria-pressed={activeDomain === tab.key}
          onClick={() => onSelect(tab.key)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            {tab.icon}
          </svg>
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
