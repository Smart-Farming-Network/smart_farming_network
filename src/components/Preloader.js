'use client';

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function Preloader({ duration = 3000, fadeDuration = 500 }) {
  const pathname = usePathname();
  return <PagePreloader key={pathname} duration={duration} fadeDuration={fadeDuration} />;
}

function PagePreloader({ duration, fadeDuration }) {
  const [visible, setVisible] = useState(true);
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setFade(true), duration);
    const removeTimer = setTimeout(() => setVisible(false), duration + fadeDuration);

    return () => {
      clearTimeout(timer);
      clearTimeout(removeTimer);
    };
  }, [duration, fadeDuration]);

  if (!visible) return null;

  return (
    <div id="preloader" className={fade ? "fade-out" : ""}>
      <div id="agrica-preloader" className="agrica-preloader">
        <div className="animation-preloader">
          <div className="spinner"></div>
        </div>
        <div className="loader">
          <div className="row">
            <div className="col-3 loader-section section-left"><div className="bg"></div></div>
            <div className="col-3 loader-section section-left"><div className="bg"></div></div>
            <div className="col-3 loader-section section-right"><div className="bg"></div></div>
            <div className="col-3 loader-section section-right"><div className="bg"></div></div>
          </div>
        </div>
      </div>
      <div id="loading"></div>
    </div>
  );
}
