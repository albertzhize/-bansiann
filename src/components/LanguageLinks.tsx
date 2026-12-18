import { changeLanguage, languageURL, useLanguage, type SiteLanguage } from "../siteLanguage";

const labels = { "zh-CN": "简体中文", "zh-TW": "繁體中文", en: "English" };

export function LanguageLinks() {
  const current = useLanguage();
  return (
    <div translate="no" className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-[#a83221] sm:gap-3">
      {(Object.keys(labels) as SiteLanguage[]).filter(lang => lang !== current).map(lang =>
        <a key={lang} className="hover:underline" lang={lang} hrefLang={lang}
          href={lang === "en" ? "#en" : languageURL(lang)}
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            changeLanguage(lang);
          }}>
          {labels[lang]}
        </a>
      )}
    </div>
  );
}
