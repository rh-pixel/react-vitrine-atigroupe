import './Variables.css';
import './Header.css';
import { useEffect, useState } from 'react';
import { navLinks } from '../../data/dataPage';
import { useNavigation } from '../../hooks/NavigationContext';

export default function Header() {
  //const [isMenuOpen, setIsMenuOpen] = useState(false);
  

  const [scrolled, setScrolled] = useState(false);
  const { navigateTo } = useNavigation();
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleMenu = () => setMenuOpen(!menuOpen);
  const [active, setActive] = useState('about');


  useEffect(() => {
 const onScroll = () => {
      setScrolled(window.scrollY > 40);
      
      const sections = navLinks.map(l => document.getElementById(l.id));
      const current = sections.find(s => {
        if (!s) return false;
        const rect = s.getBoundingClientRect();
        return rect.top <= 120 && rect.bottom >= 120;
      });
      if (current) setActive(current.id);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };

  const handleNavClick = (id: string): void => {
    navigateTo(id);
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      {/* Logo */}
      <a href="#" className="brand" aria-label="Atigroupe accueil" onClick={(e) => {
        e.preventDefault();
        handleNavClick('hero');
      }}>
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
        className={`site-nav ${menuOpen ? 'active' : ''}`} 
        aria-label="Navigation principale"
      >
        {navLinks.map(item => (             
                <a className={`nav-btn ${active === item.id ? 'active' : ''}`} onClick={(e) => {
                  e.preventDefault();         
                  handleNavClick(item.href.slice(1));
                  scrollTo(item.href.slice(1));
                }}>
               {item.label} 
                </a>          
        ))}
        <button 
          className="pill pill-primary"
          onClick={() => setMenuOpen(false)}
        >
          Espace Hub
        </button>
      </nav>

      {/* Hamburger Button */}
      <button 
        className={`hamburger ${menuOpen ? 'active' : ''}`} 
        onClick={toggleMenu}
        aria-label="Menu"
        aria-expanded={menuOpen}
      >
        <span></span>
        <span></span>
        <span></span>
      </button>
    </header>
  );
}