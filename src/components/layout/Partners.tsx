import './Variables.css';
import './Partners.css';

export default function Partners() {
  const partners = [
    { mono: "GEIQ", name: "GEIQ", sub: "Groupement employeurs" },
    { mono: "FT", name: "France Travail", sub: "Prescripteur" },
    { mono: "C", name: "Constructys", sub: "OPCO BTP" },
    { mono: "OEP", name: "OPCO EP", sub: "OPCO services" },
    { mono: "CNFTP", name: "CNFTP", sub: "Centre national" },
    { mono: "CFAI", name: "CFAI", sub: "Chantier-école" },
  ];

  return (
    <section className="partners animate-on-scroll" id="partners" aria-label="Nos partenaires">
      <header className="partners-head">
        <div className="eyebrow">Ils nous font confiance</div>
        <h2 className="section-title small">
          Nos <em>partenaires</em>
        </h2>
      </header>

      {/* Looping horizontal fluide */}
      <div className="partners-loop">
        <div className="partners-track">
          {[...partners, ...partners].map((partner, index) => (
            <div key={index} className="partner">
              <div className="partner-mono">{partner.mono}</div>
              <div className="partner-name">{partner.name}</div>
              <div className="partner-sub">{partner.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}