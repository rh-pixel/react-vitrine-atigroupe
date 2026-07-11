
import './App.css'
import About from './components/layout/About'
import Footer from './components/layout/Footer'
import Formations from './components/layout/Formations'
import Header from './components/layout/Header'
import Hero from './components/layout/Hero'
import NavFormation from './components/layout/NavFormation'
import Partners from './components/layout/Partners'
function App() {

  return (
    <div className="app">

      <Header />

      <Hero />

      <NavFormation />

      <Formations />

      <About />

      <Partners />

      <Footer />

    </div>
  )
}

export default App
