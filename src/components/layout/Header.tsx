import './Variables.css';
import './Header.css';
import { useState } from 'react';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  return (
    <header className="site-header">
      {/* Logo */}
      <a href="#" className="brand" aria-label="Atigroupe accueil">
        <svg className="cube" viewBox="0 0 100 100" width="36" height="36" aria-hidden="true">
          <polygon points="50,5 95,30 50,55 5,30" fill="#bcd0d6"/>
          <polygon points="5,30 50,55 50,95 5,70" fill="#7b979f"/>
          <polygon points="95,30 50,55 50,95 95,70" fill="#3b5a68"/>
        </svg>
        <span className="brand-text">
          <span className="brand-name">ATIGROUPE</span>
          <span className="brand-sub">CENTRE DE FORMATION</span>
        </span>
      </a>

      {/* Navigation */}
      <nav 
        className={`site-nav ${isMenuOpen ? 'active' : ''}`} 
        aria-label="Navigation principale"
      >
        <a href="#qui" onClick={() => setIsMenuOpen(false)}>Qui sommes-nous</a>
        <a href="#solutions" onClick={() => setIsMenuOpen(false)}>Nos solutions</a>
        <a href="#valeurs" onClick={() => setIsMenuOpen(false)}>Nos valeurs</a>
        <a href="#plaquette" onClick={() => setIsMenuOpen(false)}>Plaquette</a>
        <a 
          href="#hub" 
          className="pill pill-primary"
          onClick={() => setIsMenuOpen(false)}
        >
          Espace Hub
        </a>
      </nav>

      {/* Hamburger Button */}
      <button 
        className={`hamburger ${isMenuOpen ? 'active' : ''}`} 
        onClick={toggleMenu}
        aria-label="Menu"
        aria-expanded={isMenuOpen}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>
    </header>
  );
}