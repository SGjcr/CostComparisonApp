import React, { useState, useRef, useEffect } from 'react';
import { TREATMENT_PARTS } from './constants';
import { TreatmentPart } from './types';
import { MapWithModel } from './components/MapWithModel';
import { StatsPanel } from './components/StatsPanel';

const App: React.FC = () => {
  const [selectedPart, setSelectedPart] = useState<TreatmentPart>(TREATMENT_PARTS[0]);
  const analyticsRef = useRef<HTMLDivElement>(null);

  // #region agent log
  useEffect(() => {
    const el = analyticsRef.current;
    if (!el) return;
    const measure = () => {
      const cs = window.getComputedStyle(el);
      const mainEl = el.parentElement;
      const data = {
        clientHeight: el.clientHeight,
        scrollHeight: el.scrollHeight,
        offsetHeight: el.offsetHeight,
        overflowY: cs.overflowY,
        overflow: cs.overflow,
        pointerEvents: cs.pointerEvents,
        viewportHeight: document.documentElement.clientHeight,
        canScroll: el.scrollHeight > el.clientHeight,
        mainClientHeight: mainEl?.clientHeight ?? null,
        mainScrollHeight: mainEl?.scrollHeight ?? null,
      };
      fetch('http://127.0.0.1:7242/ingest/ad348775-1fa7-452f-a993-b5b8b61805b4',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.tsx:analytics-measure',message:'analytics panel layout',data,timestamp:Date.now(),hypothesisId:'H1'})}).catch(()=>{});
    };
    measure();
    const t = setTimeout(measure, 300);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => { clearTimeout(t); ro.disconnect(); };
  }, [selectedPart]);
  // #endregion

  return (
    <div className="h-screen min-h-0 bg-[#121212] flex flex-col overflow-hidden">
      {/* Header: AquaCore only */}
      <header className="h-16 shrink-0 border-b border-zinc-800 flex items-center px-8 bg-zinc-900/50 backdrop-blur-md z-20">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-juicy-yellow flex items-center justify-center transform rotate-45 accent-glow">
            <i className="fa-solid fa-droplet text-zinc-900 transform -rotate-45"></i>
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tighter uppercase italic">
              Aqua<span className="juicy-yellow">Core</span>
            </h1>
            <p className="text-[8px] tracking-[0.2em] font-bold text-zinc-500 uppercase -mt-1 text-white/40">Model & Stats</p>
          </div>
        </div>
      </header>

      {/* Main: map → menu buttons → analytics */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Map: full width, 300px tall */}
        <div className="w-full h-[300px] shrink-0 relative border-b border-zinc-800 bg-[#141414]">
          <div className="absolute inset-0 hash-texture opacity-[0.03] pointer-events-none z-10" />
          <MapWithModel partId={selectedPart.id} className="w-full h-full min-h-0" />
          <div className="absolute bottom-2 left-2 right-2 z-10 pointer-events-none">
            <span className="text-[9px] font-black bg-zinc-900/90 text-juicy-yellow px-2 py-1 rounded border border-zinc-700 uppercase tracking-widest">
              Job site · {selectedPart.name}
            </span>
          </div>
        </div>

        {/* Menu: part tabs left to right, under the model */}
        <nav className="shrink-0 flex flex-wrap items-center justify-center gap-2 px-6 py-3 border-b border-zinc-800 bg-[#161616]">
          {TREATMENT_PARTS.map((part) => (
            <button
              key={part.id}
              onClick={() => setSelectedPart(part)}
              className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all border-2 rounded ${
                selectedPart.id === part.id
                  ? 'border-juicy-yellow text-juicy-yellow bg-zinc-800/50'
                  : 'border-zinc-700 text-zinc-500 hover:text-white hover:border-zinc-600 hover:bg-zinc-800/30'
              }`}
            >
              {part.name.split(' ')[0]}
            </button>
          ))}
        </nav>

        {/* Analytics: fills remaining height, scrolls inside this panel only */}
        <div ref={analyticsRef} className="details-panel flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-6 lg:p-10 bg-[#161616] relative border-t border-zinc-800">
           <div className="absolute inset-0 hash-texture opacity-[0.03] pointer-events-none z-0" />
           <div className="relative z-10 flex flex-col gap-8 min-w-0">
             {/* Part info */}
             <div className="space-y-4">
               <div className="flex items-center space-x-2 flex-wrap gap-2">
                 <span className="text-[9px] font-black bg-zinc-800 text-juicy-yellow px-2 py-0.5 rounded border border-zinc-700 uppercase tracking-widest">
                   {selectedPart.category}
                 </span>
                 <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Engineering Grade</span>
               </div>
               <h2 className="text-3xl lg:text-4xl font-black uppercase tracking-tighter italic leading-tight">
                 {selectedPart.name}
               </h2>
               <p className="text-zinc-300 text-sm leading-relaxed border-l-2 border-zinc-800 pl-4">
                 {selectedPart.description}
               </p>
               <div className="grid grid-cols-2 gap-3">
                 {selectedPart.detailedSpecs.map((spec, i) => (
                   <div key={i} className="flex items-start space-x-2 p-3 bg-zinc-800/20 border border-zinc-800/50 rounded hover:bg-zinc-800/40 transition-colors min-w-0">
                     <div className="w-1.5 h-1.5 bg-juicy-yellow mt-1 shrink-0 rotate-45" />
                     <span className="text-xs font-bold text-zinc-400 uppercase tracking-tight leading-snug break-words">{spec}</span>
                   </div>
                 ))}
               </div>
             </div>

             <StatsPanel part={selectedPart} />

             {(selectedPart.technicalSummary ?? selectedPart.recommendation) && (
               <div className="p-5 bg-zinc-950/50 border border-zinc-800 rounded-sm space-y-4 min-w-0">
                 <h3 className="text-xs font-black uppercase juicy-yellow flex items-center tracking-widest">
                   <i className="fa-solid fa-microchip mr-2 shrink-0" aria-hidden></i>
                   Technical Summary
                 </h3>
                 {selectedPart.technicalSummary && (
                   <p className="text-sm text-zinc-300 italic leading-relaxed border-l-2 border-juicy-yellow/30 pl-4 break-words">
                     {selectedPart.technicalSummary}
                   </p>
                 )}
                 {selectedPart.recommendation && (
                   <div className="pt-3 border-t border-zinc-800 space-y-2">
                     <p className="text-[10px] font-black uppercase text-zinc-500">Recommendation</p>
                     <p className="text-xs font-bold text-white uppercase tracking-wide bg-zinc-800/50 p-3 rounded break-words">
                       {selectedPart.recommendation}
                     </p>
                   </div>
                 )}
               </div>
             )}

             {/* Decorative Elements */}
             <div className="border-t border-zinc-800 pt-6">
               <div className="grid grid-cols-3 gap-6">
                 <div className="space-y-1 min-w-0">
                   <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Serial Batch</div>
                   <div className="text-xs font-bold text-white uppercase">AQ-2024-X99</div>
                 </div>
                 <div className="space-y-1 min-w-0">
                   <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Build Standard</div>
                   <div className="text-xs font-bold text-white uppercase">ISO 9001:2015</div>
                 </div>
                 <div className="space-y-1 min-w-0">
                   <div className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Operational Status</div>
                   <div className="flex items-center space-x-2">
                     <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)] shrink-0" aria-hidden></div>
                     <div className="text-xs font-bold text-white uppercase">Active</div>
                   </div>
                 </div>
               </div>
             </div>
           </div>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="h-10 border-t border-zinc-800 flex items-center justify-between px-8 bg-black text-[10px] font-black uppercase tracking-tighter text-zinc-500">
        <div className="flex items-center space-x-6">
          <span className="flex items-center"><i className="fa-solid fa-network-wired mr-2 juicy-yellow"></i> Global Network: Connected</span>
          <span className="flex items-center"><i className="fa-solid fa-shield-halved mr-2 juicy-yellow"></i> Security Protocol: AES-256</span>
          <span className="flex items-center"><i className="fa-solid fa-clock mr-2 juicy-yellow"></i> Uptime: 99.99%</span>
        </div>
        <div className="flex items-center space-x-4">
          <span>© 2024 AQUA-CORE SYSTEMS INC.</span>
          <div className="w-3 h-3 bg-juicy-yellow opacity-80 rotate-45"></div>
        </div>
      </footer>
    </div>
  );
};

export default App;
