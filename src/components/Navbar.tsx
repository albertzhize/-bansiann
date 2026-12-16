import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Menu, X } from "lucide-react";
import { FourDotMark, OPTICAL_EASE } from "./MotionPrimitives";

interface NavbarProps {
  activePage: "home" | "credits";
  onNavigateSection: (sectionId: string) => void;
  onOpenCredits: () => void;
  onOpenProfile: () => void;
}

const NAV_LINKS = [
  { id: "translator", label: "双向翻译" },
  { id: "places", label: "台闽地名" },
  { id: "architecture", label: "谱系档案" },
  { id: "phonology", label: "声调发音" },
  { id: "videos", label: "影像典藏" },
  { id: "timeline", label: "千年沿革" },
  { id: "data", label: "数据非遗" },
];

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigateSection,
  onOpenCredits,
  onOpenProfile,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
      if (activePage !== "home") return;

      const offset = window.scrollY + 180;
      let current = "overview";
      for (let i = NAV_LINKS.length - 1; i >= 0; i--) {
        const el = document.getElementById(NAV_LINKS[i].id);
        if (el && el.offsetTop <= offset) {
          current = NAV_LINKS[i].id;
          break;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [activePage]);

  const handleNavClick = (id: string) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  const handleCreditsClick = () => {
    setMobileOpen(false);
    onOpenCredits();
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
        scrolled
          ? "border-b border-[#E8EAED] bg-white/94 backdrop-blur-md"
          : "border-b border-transparent bg-white/84 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick("overview");
          }}
          className="group inline-flex items-center gap-3 focus:outline-none"
        >
          <FourDotMark
            size={6}
            className="transition-transform duration-300 group-hover:scale-105"
          />
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif-editorial text-[17px] font-semibold tracking-tight text-[#202124]">
              闽声
            </span>
            <span className="hidden min-[390px]:inline font-mono-num text-[12.5px] font-medium text-[#C83E2B]">
              Bân-siann
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="主导航">
          {NAV_LINKS.map((link) => {
            const isActive = activePage === "home" && activeId === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`relative rounded-full px-2.5 py-1.5 text-[13px] transition-colors ${
                  isActive
                    ? "font-medium text-[#202124]"
                    : "font-normal text-[#5F6368] hover:bg-[#F1F3F4]/70 hover:text-[#202124]"
                }`}
              >
                {link.label}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute bottom-0 left-2.5 right-2.5 h-[2px] rounded-full bg-[#C83E2B]"
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleCreditsClick}
            className={`relative rounded-full px-2.5 py-1.5 text-[13px] transition-colors ${
              activePage === "credits"
                ? "font-medium text-[#202124]"
                : "font-normal text-[#5F6368] hover:bg-[#F1F3F4]/70 hover:text-[#202124]"
            }`}
          >
            鸣谢授权
            {activePage === "credits" && (
              <motion.span
                layoutId="nav-active-pill"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute bottom-0 left-2.5 right-2.5 h-[2px] rounded-full bg-[#C83E2B]"
              />
            )}
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <a lang="en" className="text-sm font-medium text-[#a83221] hover:underline" href="#en">English</a>
          <button aria-label="速查手册"
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#202124] transition-all hover:border-[#C83E2B]/50 hover:bg-[#FFF9F8] hover:text-[#9A2A1B]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#C83E2B]" />
            <span className="hidden sm:inline">速查手册</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5F6368] transition-colors hover:bg-[#F1F3F4] xl:hidden"
            aria-label={mobileOpen ? "关闭导航菜单" : "打开导航菜单"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: OPTICAL_EASE }}
            className="overflow-hidden border-t border-[#E8EAED] bg-white xl:hidden"
          >
            <div className="grid grid-cols-2 gap-1 px-5 py-3">
              {NAV_LINKS.map((link) => {
                const isActive = activeId === link.id;
                const activeMob = activePage === "home" && isActive;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => handleNavClick(link.id)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                      activeMob
                        ? "bg-[#FCEBE8]/80 font-medium text-[#9A2A1B]"
                        : "text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124]"
                    }`}
                  >
                    <span>{link.label}</span>
                    {activeMob && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C83E2B]" />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleCreditsClick}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                  activePage === "credits"
                    ? "bg-[#FCEBE8]/80 font-medium text-[#9A2A1B]"
                    : "text-[#5F6368] hover:bg-[#F8F9FA] hover:text-[#202124]"
                }`}
              >
                <span>鸣谢与授权</span>
                {activePage === "credits" && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C83E2B]" />
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
