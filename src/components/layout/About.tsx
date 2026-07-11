import './About.css'
export default function About(){

    return (
        <section className="about" id="qui">
            <div className="about-photo">
            <div className="lb-tl" aria-hidden="true"></div>
            <div className="lb-br" aria-hidden="true"></div>
            </div>
            <div className="about-text">
            <div className="eyebrow eyebrow-bottom-mg">Qui sommes-nous</div>
            <h2 className="section-title">Une équipe ancrée<br/>dans le <em>terrain</em>.</h2>
            <blockquote className="about-quote">
                « Nous sommes une équipe de formateurs professionnels,
                spécialisés dans le bâtiment et les bureaux d&apos;études. »
            </blockquote>
            <p>
                Atigroupe met à votre disposition une plateforme de formation
                qui accompagne les organismes dans les différents programmes
                qu&apos;ils proposent à leurs stagiaires.
            </p>
            <p>
                Afin de maintenir une haute qualité de formation, Aticube accorde
                une importance à l&apos;amélioration continue des compétences de
                son équipe, et établit une relation de confiance avec ses partenaires.
            </p>
            <a href="#valeurs" className="pill pill-outline">Notre démarche</a>
            </div>
        </section>
    );
}