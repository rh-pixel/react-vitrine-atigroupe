import CountUp from "../utils/CountUp";
import "./Hero.css";

function Hero() {
  return (
    <section className="splash" id="splash">
      <div className="splash-bg" aria-hidden="true"></div>
      <div className="lbracket lbracket-tl" aria-hidden="true"></div>

      <div className="splash-content">
        <div className="splash-headline">
          <div className="eyebrow-row">
            <span className="hairline"></span>
            <span className="eyebrow">
              RNCP 35309 · Saint-Laurent-du-Maroni
            </span>
          </div>
          <h1 className="hero-title">
            Le <em>chantier</em>,<br />
            c&apos;est nous.
          </h1>
          <div className="rotator" id="rotator" aria-live="polite">
            MAÇONNERIE.
          </div>
          <p className="lede">
            Centre de formation aux métiers du bâtiment en Guyane française,
            ancré dans les chantiers réels du fleuve Maroni.
          </p>
          <div className="cta-row">
            <a href="#plaquette" className="pill pill-primary">
              Voir la plaquette
            </a>
            <a href="#hub" className="pill pill-ghost">
              Espace stagiaire
            </a>
          </div>
        </div>

        <aside className="session-card" aria-label="Session en cours">
          <div className="session-cube" aria-hidden="true">
            <svg viewBox="0 0 100 100" width="28" height="28">
              <polygon points="50,5 95,30 50,55 5,30" fill="#bcd0d6" />
              <polygon points="5,30 50,55 50,95 5,70" fill="#7b979f" />
              <polygon points="95,30 50,55 50,95 95,70" fill="#3b5a68" />
            </svg>
          </div>
          <div className="session-meta">Session en cours</div>
          <h3 className="session-title">TP Maçon</h3>
          <div className="session-sub">Promotion 2026 · Guyane française</div>
          <div className="session-stats">
            <div className="stat">
              <div className="stat-n">
                <CountUp
                  from={0}
                  to={12}
                  separator=","
                  direction="up"
                  duration={1}
                  className="count-up-text"
                  delay={0}
                />
              </div>
              <div className="stat-l">Stagiaires</div>
            </div>
            <div className="stat">
              <div className="stat-n">
                <CountUp
                  from={0}
                  to={5}
                  separator=","
                  direction="up"
                  duration={1}
                  className="count-up-text"
                  delay={0}
                /></div>
              <div className="stat-l">Entreprises</div>
            </div>
            <div className="stat">
              <div className="stat-n"><CountUp
                  from={0}
                  to={4}
                  separator=","
                  direction="up"
                  duration={1}
                  className="count-up-text"
                  delay={0}
                /></div>
              <div className="stat-l">Formations</div>
            </div>
            <div className="stat">
              <div className="stat-n"><CountUp
                  from={0}
                  to={4}
                  separator=","
                  direction="up"
                  duration={1}
                  className="count-up-text"
                  delay={0}
                /></div>
              <div className="stat-l">Prescripteurs</div>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default Hero;
