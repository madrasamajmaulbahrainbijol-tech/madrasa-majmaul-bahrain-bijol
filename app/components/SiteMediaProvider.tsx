"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import {
  applySiteLogoCssVar,
  DEFAULT_RESULTS_HERO_CTA,
  DEFAULT_SITE_MEDIA,
  fetchSiteMediaMap,
  SiteMediaItem,
  SiteMediaSlotKey,
} from "@/lib/site-media";

type SiteMediaContextValue = {
  media: Record<SiteMediaSlotKey, SiteMediaItem>;
  resultsHeroCta: SiteMediaItem;
  loaded: boolean;
  logoUrl: string;
};

const defaultContext: SiteMediaContextValue = {
  media: {
    logo: { ...DEFAULT_SITE_MEDIA.logo },
    hero: { ...DEFAULT_SITE_MEDIA.hero },
    about: { ...DEFAULT_SITE_MEDIA.about },
  },
  resultsHeroCta: { ...DEFAULT_RESULTS_HERO_CTA },
  loaded: false,
  logoUrl: DEFAULT_SITE_MEDIA.logo.image_url || "/mmbb-logo.svg",
};

const SiteMediaContext = createContext<SiteMediaContextValue>(defaultContext);

export function SiteMediaProvider({ children }: { children: ReactNode }) {
  const [media, setMedia] = useState<Record<SiteMediaSlotKey, SiteMediaItem>>(defaultContext.media);
  const [resultsHeroCta, setResultsHeroCta] = useState<SiteMediaItem>(defaultContext.resultsHeroCta);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetchSiteMediaMap().then(({ media: remoteMedia, resultsHeroCta: remoteCta }) => {
      if (!active) return;
      setMedia(remoteMedia);
      setResultsHeroCta(remoteCta);
      setLoaded(true);
      const effectiveLogo =
        remoteMedia.logo.is_visible && remoteMedia.logo.image_url
          ? remoteMedia.logo.image_url
          : "/mmbb-logo.svg";
      applySiteLogoCssVar(effectiveLogo);
    });
    return () => {
      active = false;
    };
  }, []);

  const logoUrl =
    media.logo.is_visible && media.logo.image_url
      ? media.logo.image_url
      : "/mmbb-logo.svg";

  return (
    <SiteMediaContext.Provider value={{ media, resultsHeroCta, loaded, logoUrl }}>
      {children}
    </SiteMediaContext.Provider>
  );
}

export function useSiteMedia() {
  return useContext(SiteMediaContext);
}
