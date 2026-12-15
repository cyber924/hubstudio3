"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
type Ad = { id?: string; metricsConfig?: unknown; headline: string; image: string; link: string; button: string };
export default function MiloAdSlot({ slot, children }: { slot: string; children: ReactNode }) {
  const section = useRef<HTMLElement | null>(null);
  const [ad, setAd] = useState<Ad | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("https://miload-ai.vercel.app/api/ad?slot=" + encodeURIComponent(slot), { signal: controller.signal })
      .then(r => r.ok && r.status !== 204 ? r.json() : null)
      .then(data => { if (!data || typeof data.image !== "string" || !data.image.startsWith("data:image/jpeg;base64,")) return;
        try { const u = new URL(data.link); if (u.protocol !== "https:" && u.protocol !== "http:") return; setAd(data); } catch { /* retain existing ad */ } })
      .catch(() => {});
    return () => controller.abort();
  }, [slot]);
  useEffect(() => {
    if (!ad || !section.current || !ad.metricsConfig) return;
    let alive = true;
    let stop: (() => void) | undefined;
    type Tracker = { attach: (el: HTMLElement, data: Ad) => () => void };
    const w = window as Window & { MiloAdTracking?: Tracker; miloTrackingLoad?: Promise<void> };
    if (!w.MiloAdTracking && !w.miloTrackingLoad) {
      w.miloTrackingLoad = new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://miload-ai.vercel.app/tracking.js";
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => { script.remove(); delete w.miloTrackingLoad; reject(new Error("tracking load failed")); };
        document.head.appendChild(script);
      });
    }
    (w.MiloAdTracking ? Promise.resolve() : w.miloTrackingLoad!).then(() => {
      if (alive && section.current && w.MiloAdTracking) stop = w.MiloAdTracking.attach(section.current, ad);
    }).catch(() => {});
    return () => { alive = false; stop?.(); };
  }, [ad]);
  if (!ad) return <>{children}</>;
  return <section ref={section} aria-label="광고" style={{background:"#fff",border:"1px solid #e5e7eb",borderRadius:16,padding:16}}>
    <span style={{display:"block",color:"#7b817b",fontSize:10,marginBottom:8}}>광고</span>
    <a href={ad.link} target="_blank" rel="sponsored noopener noreferrer" style={{display:"block",color:"inherit",textDecoration:"none"}}>
      <img src={ad.image} alt={ad.headline || "광고 이미지"} style={{width:"100%",height:"auto",borderRadius:10,display:"block"}} />
      {ad.headline && <strong style={{display:"block",marginTop:12,fontSize:14}}>{ad.headline}</strong>}
      <span style={{display:"block",marginTop:10,fontSize:12}}>{ad.button || "자세히 보기"} ↗</span>
    </a>
  </section>;
}
