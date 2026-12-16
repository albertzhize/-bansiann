import {EnglishPage} from "./components/EnglishPage";
import {stopAllMinnanSpeech} from "./utils/moeDictService";
import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { SpectrumScrollBar } from "./components/MotionPrimitives";
import { Navbar } from "./components/Navbar";
import { HeroSection } from "./components/HeroSection";
import {
  ExternalTranslatorPrompt,
  TranslatorWorkbenchSection,
} from "./components/TranslatorWorkbenchSection";
import { PlaceNamesAtlasSection } from "./components/PlaceNamesAtlasSection";
import { CorporateArchitectureSection } from "./components/CorporateArchitectureSection";
import { ResearchShowcaseSection } from "./components/ResearchShowcaseSection";
import { VideoArchiveSection } from "./components/VideoArchiveSection";
import { TimelineSection } from "./components/TimelineSection";
import { ImpactAndGovernanceSection } from "./components/ImpactAndGovernanceSection";
import { FaqAndFooterSection } from "./components/FaqAndFooterSection";
import { CreditsPage } from "./components/CreditsPage";
import { QuickProfileModal } from "./components/QuickProfileModal";

type ActivePage = "home" | "credits" | "en";

function readPageFromHash(): ActivePage {
  if (typeof window === "undefined") return "home";
  const h = window.location.hash.toLowerCase();
  if(h==="#en")return "en";
  return h === "#/credits" || h === "#credits" ? "credits" : "home";
}

export function App() {
  const [page, setPage] = useState<ActivePage>(() => readPageFromHash());
  const [profileOpen, setProfileOpen] = useState(false);
  const [translatorPrompt, setTranslatorPrompt] =
    useState<ExternalTranslatorPrompt | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setPage(readPageFromHash());
      setProfileOpen(false);
      window.scrollTo({top:0,behavior:"instant"});
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(()=>{
    const title=document.title;
    document.documentElement.lang=page==="en"?"en":"zh-CN";
    if(page==="en")document.title="Bân-siann | Southern Min sound archive";
    return ()=>{document.title=title;stopAllMinnanSpeech()};
  },[page]);
  if(page==="en")return <EnglishPage/>;
  const navigateToCredits = () => {
    setPage("credits");
    if (window.location.hash !== "#/credits") {
      window.history.pushState(null, "", "#/credits");
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const navigateToHome = (sectionId?: string) => {
    const wasCredits = page === "credits";
    setPage("home");
    if (window.location.hash === "#/credits" || window.location.hash === "#credits") {
      window.history.pushState(
        null,
        "",
        sectionId ? `#${sectionId}` : "#overview"
      );
    }
    if (sectionId) {
      window.setTimeout(
        () => {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        },
        wasCredits ? 60 : 0
      );
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSendPlaceSentence = (sentenceZh: string, autoSpeak: boolean) => {
    setTranslatorPrompt({
      text: sentenceZh,
      autoSpeak,
      nonce: Date.now(),
    });
    navigateToHome("translator");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-[#202124]">
        <SpectrumScrollBar />
        <Navbar
          activePage={page}
          onNavigateSection={(id) => navigateToHome(id)}
          onOpenCredits={navigateToCredits}
          onOpenProfile={() => setProfileOpen(true)}
        />

        {page === "credits" ? (
          <CreditsPage onBackHome={() => navigateToHome()} />
        ) : (
          <main>
            <HeroSection onOpenProfile={() => setProfileOpen(true)} />
            <TranslatorWorkbenchSection externalPrompt={translatorPrompt} />
            <PlaceNamesAtlasSection
              onSendToTranslator={handleSendPlaceSentence}
            />
            <CorporateArchitectureSection />
            <ResearchShowcaseSection />
            <VideoArchiveSection />
            <TimelineSection />
            <ImpactAndGovernanceSection />
            <FaqAndFooterSection
              onOpenProfile={() => setProfileOpen(true)}
              onOpenCredits={navigateToCredits}
            />
          </main>
        )}

        <QuickProfileModal
          open={profileOpen}
          onClose={() => setProfileOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
