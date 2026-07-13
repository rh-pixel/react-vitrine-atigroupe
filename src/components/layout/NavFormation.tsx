import './NavFormation.css'
export default function NavFormation() {
    return (
        <nav className="domain-rail" id="domain-rail" aria-label="Domaines de formation">
            <button className="domain-btn is-active" data-domain="batiment" type="button">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 20V8l8-4 8 4v12" /><path d="M4 20h16" />
                        <rect x="8" y="10" width="3" height="3" /><rect x="13" y="10" width="3" height="3" />
                        <rect x="10" y="15" width="4" height="5" />
                    </g>
                </svg>
                <span>BÂTIMENT</span>
            </button>
            <button className="domain-btn" data-domain="cao" type="button">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="18" height="18" /><path d="M3 9h18M3 15h12M15 15v6" />
                        <circle cx="18" cy="18" r="1.5" />
                    </g>
                </svg>
                <span>CAO</span>
            </button>
            <button className="domain-btn" data-domain="video" type="button">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="6" width="13" height="12" rx="1" /><path d="M16 10l5-3v10l-5-3z" />
                    </g>
                </svg>
                <span>VIDÉO</span>
            </button>
            <button className="domain-btn" data-domain="photo" type="button">
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="6" width="18" height="14" rx="1" /><path d="M8 6l1.5-2h5L16 6" />
                        <circle cx="12" cy="13" r="3.5" />
                    </g>
                </svg>
                <span>PHOTO</span>
            </button>
        </nav>   
    )
}
