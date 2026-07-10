
import './Footer.css';


export default function Footer() {

  return (
<footer className="site-footer">
    <div className="footer-row footer-row-1">
      <div className="footer-brand">
        <a href="#" className="brand" aria-label="Atigroupe accueil">
          <svg className="cube" viewBox="0 0 100 100" width="32" height="32" aria-hidden="true">
            <polygon points="50,5 95,30 50,55 5,30" fill="#e6edef"/>
            <polygon points="5,30 50,55 50,95 5,70" fill="#bcd0d6"/>
            <polygon points="95,30 50,55 50,95 95,70" fill="#7b979f"/>
          </svg>
          <span className="brand-text">
            <span className="brand-name brand-name--light">ATIGROUPE</span>
            <span className="brand-sub brand-sub--light">CENTRE DE FORMATION</span>
          </span>
        </a>
        <p className="footer-blurb">
          Centre de formation aux métiers du bâtiment, Saint-Laurent-du-Maroni,
          Guyane française. Certifié Qualiopi.
        </p>
      </div>

      <div className="footer-col">
        <h4>Contact</h4>
        <a href="mailto:contact@aticube.fr" className="footer-link">contact@aticube.fr</a>
        <a href="tel:+594594270000" className="footer-link">+594 (0)5 94 27 XX XX</a>
        <span className="footer-link">Saint-Laurent-du-Maroni</span>
      </div>

      <div className="footer-col">
        <h4>Formations</h4>
        <a href="#" className="footer-link">Bâtiment</a>
        <a href="#" className="footer-link">Logiciels CAO</a>
        <a href="#" className="footer-link">Vidéo &amp; photo</a>
      </div>

      <div className="footer-col">
        <h4>Espaces</h4>
        <a href="#" className="footer-link">Stagiaires</a>
        <a href="#" className="footer-link">Centres de formation</a>
        <a href="#" className="footer-link">Plaquette PDF</a>
      </div>
    </div>

    <div className="footer-row footer-row-2">
      <span>© 2026 Atigroupe — RNCP 35309 · Qualiopi</span>
      <span>Mentions légales · CGU · RGPD</span>
    </div>
</footer>

 );
}