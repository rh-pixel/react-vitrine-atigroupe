
import './App.css'
import About from './components/layout/About'
import Footer from './components/layout/Footer'
import Formations from './components/layout/Formations'
import Header from './components/layout/Header'
import Hero from './components/layout/Hero'
import Partners from './components/layout/Partners'
import { NavigationProvider } from './hooks/NavigationContext'
function App() {

  return (
    <NavigationProvider>
      <div className="app">

        <Header />

        <Hero />

        <About />

        <Formations />     

        <Partners />

        <Footer />

    </div>
    </NavigationProvider>
  )
}

export default App
