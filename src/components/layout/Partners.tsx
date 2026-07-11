import './Partners.css'

export default function Partners() {
  return (
    <section className="partners">
      <header className="partners-head">
        <div className="eyebrow">Ils nous font confiance</div>
        <h2 className="section-title small">
          Nos <em>partenaires</em>
        </h2>
      </header>
      <div className="partners-strip">
        <div className="partner">
          <div className="partner-mono">GEIQ</div>
          <div className="partner-name">GEIQ</div>
          <div className="partner-sub">Groupement employeurs</div>
        </div>
        <div className="partner">
          <div className="partner-mono">FT</div>
          <div className="partner-name">France Travail</div>
          <div className="partner-sub">Prescripteur</div>
        </div>
        <div className="partner">
          <div className="partner-mono">C</div>
          <div className="partner-name">Constructys</div>
          <div className="partner-sub">OPCO BTP</div>
        </div>
        <div className="partner">
          <div className="partner-mono">OEP</div>
          <div className="partner-name">OPCO EP</div>
          <div className="partner-sub">OPCO services</div>
        </div>
        <div className="partner">
          <div className="partner-mono">CNFTP</div>
          <div className="partner-name">CNFTP</div>
          <div className="partner-sub">Centre national</div>
        </div>
        <div className="partner">
          <div className="partner-mono">CFAI</div>
          <div className="partner-name">CFAI</div>
          <div className="partner-sub">Chantier-école</div>
        </div>
      </div>
    </section>
  );
}
