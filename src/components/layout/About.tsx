import './Variables.css';
import './About.css';
import AnimatedContent from '../utils/AnimatedContent';
import { useNavigation } from '../../hooks/NavigationContext';
import SplitText from '../utils/SplitText';

export default function About(){
    const { getSectionKey } = useNavigation();
    const animKey = getSectionKey("about");
  return (
    <section className="about animate-on-scroll" id="about">
    
      <AnimatedContent
            key={`exp-about-1-${animKey}`}
            distance={100}
            direction="horizontal"
            reverse={true}
            duration={1.5}
            ease="power3.in"
            initialOpacity={0.1}
            animateOpacity
            scale={2}
            threshold={0.5}
            delay={0.5}
      >
        <div className="about-photo">
          <div className="lb-tl" aria-hidden="true"></div>
          <div className="lb-br" aria-hidden="true"></div>
        </div>
      </AnimatedContent>
          
      <AnimatedContent
            key={`exp-about-2-${animKey}`}
            distance={100}
            direction="horizontal"
            reverse={false}
            duration={1.5}
            ease="power3.out"
            initialOpacity={0}
            animateOpacity
            scale={1}
            threshold={0.5}
            delay={0.4}
      >
      <div className="about-text">
        <div className="eyebrow eyebrow-bottom-mg">Qui sommes-nous</div>
        <h2 className="section-title">Une équipe ancrée<br/>dans le <em>terrain</em>.</h2>
    
        <blockquote className="about-quote">
         
          <SplitText
            key={`exp-contact-text-${animKey}`}
            text="« Nous sommes une équipe de formateurs professionnels,
            spécialisés dans le bâtiment et les bureaux d’études. » "
            className="about-text"
            delay={80}
            duration={0.25}
            ease="power3.out"
            splitType="chars"
            from={{ opacity: 0, y: 40 }}
            to={{ opacity: 1, y: 0 }}
            threshold={0.1}
            rootMargin="-100px"
            textAlign="left"
            //onLetterAnimationComplete={handleAnimationComplete}
            //showCallback
          />
        </blockquote>

        <p>
          Atigroupe met à votre disposition une plateforme de formation
          qui accompagne les organismes dans les différents programmes
          qu’ils proposent à leurs stagiaires.
        </p>
        <p>
          Afin de maintenir une haute qualité de formation, Aticube accorde
          une importance à l’amélioration continue des compétences de
          son équipe, et établit une relation de confiance avec ses partenaires.
        </p>
        <a href="#valeurs" className="pill pill-outline">Notre démarche</a>
      </div>
      </AnimatedContent>
    </section>
  );
}