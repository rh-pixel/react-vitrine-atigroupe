import './Variables.css';
import './NavFormation.css';
import NavFormation from './NavFormation';

export default function Formations() {
  return (
    
    <section className="formations animate-on-scroll" id="solutions">
      <NavFormation />
      <header className="formations-head">
        
        <div>
          <div className="cube-row">
            <svg
              viewBox="0 0 100 100"
              width="22"
              height="22"
              aria-hidden="true"
            >
              <polygon points="50,5 95,30 50,55 5,30" fill="#bcd0d6" />
              <polygon points="5,30 50,55 50,95 5,70" fill="#7b979f" />
              <polygon points="95,30 50,55 50,95 95,70" fill="#3b5a68" />
            </svg>
            <span className="eyebrow">
              Domaine actif · <span id="domain-label">BÂTIMENT</span>
            </span>
          </div>
          <h2 className="section-title">
            Nos formations <em id="domain-name">bâtiment</em>
          </h2>
        </div>
        <div className="formations-count">
          <span id="programs-count">9</span> programmes disponibles
        </div>
      </header>

      <div className="formations-grid" id="formations-grid"></div>
      
    </section>

    
  );
}