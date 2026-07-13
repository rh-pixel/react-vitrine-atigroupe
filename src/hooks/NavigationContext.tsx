import {
  createContext,
  use,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";

type SectionId = string;

interface NavigationContextType {
  /** Scrolle vers la section ET incrémente sa clé pour rejouer ses animations */
  navigateTo: (id: SectionId) => void;
  /**
   * Retourne la clé courante d'une section.
   * À utiliser comme `key` prop sur les AnimatedContent pour forcer leur remount.
   */
  getSectionKey: (id: SectionId) => number;
  /** Section couramment activée */
  activeSection: SectionId;
}

const NavigationContext = createContext<NavigationContextType | null>(null);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [sectionKeys, setSectionKeys] = useState<Record<string, number>>({});
  const [activeSection, setActiveSection] = useState<SectionId>("");

  const navigateTo = useCallback((id: SectionId) => {
    setActiveSection(id);

    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    setTimeout(() => {
      setSectionKeys((prev) => ({
        ...prev,
        [id]: (prev[id] ?? 0) + 1,
      }));
    }, 300);
  }, []);

  const getSectionKey = useCallback(
    (id: SectionId) => sectionKeys[id] ?? 0,
    [sectionKeys]
  );

  // FIX #2 — jsx-no-constructed-context-values
  // AVANT : value={{ navigateTo, getSectionKey, activeSection }}
  //   → objet littéral construit à chaque render → nouvelle identité référentielle
  //   → TOUS les consommateurs du contexte (chaque composant qui appelle useNavigation)
  //     se re-rendent à chaque render du NavigationProvider, même si rien n'a changé.
  //   Impact réel : une navigation ou un scroll déclenchait des re-renders en cascade
  //   sur toute l'arborescence qui consomme ce contexte.
  //
  // APRÈS : useMemo sur l'objet, dépendances = les 3 valeurs réelles.
  //   L'objet garde la même identité tant que navigateTo, getSectionKey et
  //   activeSection ne changent pas. navigateTo et getSectionKey sont déjà des
  //   useCallback stables → seul activeSection déclenche de vrais re-renders.
  const contextValue = useMemo(
    () => ({ navigateTo, getSectionKey, activeSection }),
    [navigateTo, getSectionKey, activeSection]
  );

  return (
    <NavigationContext.Provider value={contextValue}>
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation(): NavigationContextType {
  // FIX #1 — no-react19-deprecated-apis
  // AVANT : useContext(NavigationContext)
  //   useContext est déprécié en React 19 — il reste fonctionnel mais ne peut être
  //   appelé qu'au niveau racine d'un composant (pas dans un if, loop, ou after await).
  //
  // APRÈS : use(NavigationContext)
  //   use() est le successeur React 19 : même comportement + peut être appelé dans
  //   des conditions et des boucles. Migration purement mécanique, aucun risque.
  //   Impact réel : aucun pour les utilisateurs aujourd'hui, mais prépare le code
  //   à des patterns comme `if (condition) { const ctx = use(Context) }`.
  const ctx = use(NavigationContext);
  if (!ctx) {
    throw new Error("useNavigation doit être utilisé dans un <NavigationProvider>");
  }
  return ctx;
}