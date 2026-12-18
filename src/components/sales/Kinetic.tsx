"use client";

import { useEffect, type CSSProperties } from "react";
import { asset } from "@/lib/sales/site";
import { pinToViewportBottom } from "@/lib/sales/stickyPin";

/** Kinetic statement: the pill rows slide in once; the section then pins while WhatsApp slides over it. */
export default function Kinetic() {
  useEffect(() => {
    const k = document.getElementById("kin")!;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          k.classList.add("on");
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(k);
    const unpin = pinToViewportBottom(k);
    return () => {
      io.disconnect();
      unpin();
    };
  }, []);

  return (
    <section className="kin" id="kin" aria-label="Every lead, every follow-up, every sale">
      <div className="krows" aria-hidden="true">
        <div className="krow"><span className="kp t g1">Every lead</span><span className="kc ph"><img src={asset("/media/face-1.jpg")} alt="" /></span><span className="kp g2" style={{ width: "340px" }}></span></div>
        <div className="krow"><span className="kp g3" style={{ width: "180px", justifyContent: "center" }}><span className="kchip"><svg viewBox="0 0 24 24" fill="none" stroke="#F75831" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg></span></span><span className="kp t w">every follow-up</span><span className="kc ok"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span></div>
        <div className="krow"><span className="kc ph" style={{ "--ring": "#D6E6FB" } as CSSProperties}><img src={asset("/media/face-2.jpg")} alt="" /></span><span className="kp t plain">every sale.</span><span className="kp g4" style={{ width: "300px" }}><span className="kc ph" style={{ "--ring": "#F6D9CF" } as CSSProperties}><img src={asset("/media/face-arnav.jpg")} alt="" /></span></span></div>
      </div>
      <p style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}>Every lead, every follow-up, every sale.</p>
    </section>
  );
}
