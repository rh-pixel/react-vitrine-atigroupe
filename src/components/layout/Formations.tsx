import { useEffect, useRef, useState } from 'react';
import './Variables.css';
import './NavFormation.css';
import NavFormation from './NavFormation';
import FormationIcon from './FormationIcon';
import { DOMAINS, type DomainKey } from '../../data/domainsData';

export default function Formations() {
  const [activeDomain, setActiveDomain] = useState<DomainKey>('batiment');
  const [visible, setVisible] = useState(false);
  const domain = DOMAINS[activeDomain];
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`formations animate-on-scroll${visible ? ' visible' : ''}`}
      id="solutions"
    >
      <NavFormation activeDomain={activeDomain} onSelect={setActiveDomain} />

      <header className="formations-head">
        <div>
          <div className="cube-row">
            <svg viewBox="0 0 100 100" width="22" height="22" aria-hidden="true">
              <polygon points="50,5 95,30 50,55 5,30" fill="#bcd0d6" />
              <polygon points="5,30 50,55 50,95 5,70" fill="#7b979f" />
              <polygon points="95,30 50,55 50,95 95,70" fill="#3b5a68" />
            </svg>
            <span className="eyebrow">
              Domaine actif · <span id="domain-label">{domain.label}</span>
            </span>
          </div>
          <h2 className="section-title">
            Nos formations <em id="domain-name">{domain.name}</em>
          </h2>
        </div>
        <div className="formations-count">
          <span id="programs-count">{domain.tiles.length}</span> programmes disponibles
        </div>
      </header>

      <div className="formations-grid" id="formations-grid">
        {domain.tiles.map((tile, idx) => (
          <article
            className={`tile${visible ? ' visible' : ''}`}
            key={`${activeDomain}-${idx}`}
          >
            <div className="tile-num">{String(idx + 1).padStart(2, '0')}</div>
            <div className="tile-art">
              {tile.img ? (
                <img src={tile.img} alt={tile.lbl} />
              ) : (
                <FormationIcon name={tile.icon ?? 'plan'} />
              )}
            </div>
            <div className="tile-lbl">{tile.lbl}</div>
            <div className="tile-overlay">
              <div className="tile-overlay-title">{tile.lbl}</div>
              {tile.detail && (
                <div className="tile-overlay-detail">{tile.detail}</div>
              )}
              <a className="tile-cta tile-cta-login" href="#hub">
                Espace Hub
              </a>
              <a className="tile-cta tile-cta-info" href="#plaquette">
                Détails
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
