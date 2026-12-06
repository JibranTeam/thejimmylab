// Where We Work interactive map, ported from the approved concept artifact
// (slug: where-we-work-map-concept). Dark navy map, every highlighted country
// in the site's single orange #ff6b35, no country names on the map. Hover
// shows a small name tooltip; click selects a country (white border) and
// updates the detail card below the map. USA is selected by default.
//
// Interaction is React event delegation on the wrap div: the SVG is injected
// as static markup with dangerouslySetInnerHTML, so the handlers live on the
// real React-rendered container and resolve the zone with
// e.target.closest('.zone'). No native listeners are attached to the injected
// nodes, so re-renders can never detach them.
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { WHERE_WE_WORK_MAP_SVG } from './whereWeWorkMapSvg';

type Country = {
  name: string;
  full: string;
  tag: string;
  quote?: string;
  by?: string;
  hours?: string;
};

// Real Fiverr quotes, word for word. Only the regions below have one; UAE and
// Australia have none in the review set, so no quote is shown for them.
const COUNTRIES: Record<string, Country> = {
  usa: {
    name: 'USA',
    full: 'United States',
    tag: 'Our largest client base. Product, web and SaaS builds for US founders and teams, run end to end by the same senior people.',
    quote:
      'Jimmy was incredible! He is very communicative, alway online to answer any questions. He took the time to make a special guide for me to modify the files on my own. He really went over the top. He is skilled and gets the job done. I could not recommend him more!',
    by: 'anamichele',
    hours: 'Working on US hours',
  },
  canada: {
    name: 'Canada',
    full: 'Canada',
    tag: 'Web builds and automation for Canadian startups and growing businesses, with daily live overlap from kickoff to launch.',
    quote:
      'Jimmy was great to work with. I have him a very complex assignment and he was honest about the time it took to as well as the difficulty of work. Communication was fast and the work was done perfectly.',
    by: 'vincentkwan',
    hours: 'Working on Canadian hours',
  },
  uk: {
    name: 'UK',
    full: 'United Kingdom',
    tag: 'Design-led websites and ongoing tech operations for UK brands and agencies that need a team which simply gets things shipped.',
    quote: 'FANTASTIC communication, super responsive, and great work. Thoroughly recommend. Thanks!!',
    by: 'designlust_co',
    hours: 'Working on UK hours',
  },
  uae: {
    name: 'UAE',
    full: 'United Arab Emirates',
    tag: 'Fast-moving builds for Gulf businesses: e-commerce, operations and web, delivered at the pace the region works at.',
    hours: 'Working on Gulf hours',
  },
  australia: {
    name: 'Australia',
    full: 'Australia',
    tag: 'Project delivery and web support for Australian teams. Async-first working with a live overlap window every single day.',
    hours: 'Handing over work every day',
  },
};

const EUROPE = [
  'norway', 'france', 'germany', 'italy', 'serbia', 'poland', 'greece',
  'spain', 'portugal', 'ireland', 'iceland', 'denmark', 'netherlands', 'belgium', 'luxembourg',
  'switzerland', 'austria', 'sweden', 'finland', 'estonia', 'latvia', 'lithuania', 'belarus',
  'ukraine', 'moldova', 'romania', 'hungary', 'slovakia', 'czechia', 'croatia', 'slovenia',
  'bosnia', 'north-macedonia', 'montenegro', 'kosovo', 'albania', 'bulgaria', 'turkey',
  'cyprus', 'georgia', 'armenia', 'azerbaijan',
];
const ASIA = ['japan', 'china', 'india'];
const NAMES: Record<string, string> = {
  norway: 'Norway', france: 'France', germany: 'Germany', italy: 'Italy', serbia: 'Serbia',
  poland: 'Poland', greece: 'Greece', spain: 'Spain', portugal: 'Portugal', ireland: 'Ireland',
  iceland: 'Iceland', denmark: 'Denmark', netherlands: 'Netherlands', belgium: 'Belgium',
  luxembourg: 'Luxembourg', switzerland: 'Switzerland', austria: 'Austria', sweden: 'Sweden',
  finland: 'Finland', estonia: 'Estonia', latvia: 'Latvia', lithuania: 'Lithuania',
  belarus: 'Belarus', ukraine: 'Ukraine', moldova: 'Moldova', romania: 'Romania',
  hungary: 'Hungary', slovakia: 'Slovakia', czechia: 'Czechia', croatia: 'Croatia',
  slovenia: 'Slovenia', bosnia: 'Bosnia and Herzegovina', 'north-macedonia': 'North Macedonia',
  montenegro: 'Montenegro', kosovo: 'Kosovo', albania: 'Albania', bulgaria: 'Bulgaria',
  turkey: 'Türkiye', cyprus: 'Cyprus', georgia: 'Georgia', armenia: 'Armenia',
  azerbaijan: 'Azerbaijan', japan: 'Japan', china: 'China', india: 'India',
};
EUROPE.forEach((id) => {
  COUNTRIES[id] = {
    name: NAMES[id],
    full: 'Europe',
    tag: `Client work delivered in ${NAMES[id]}, as part of our work across Europe, the same senior team on every project, working in your timezone.`,
  };
});
ASIA.forEach((id) => {
  COUNTRIES[id] = {
    name: NAMES[id],
    full: 'Asia',
    tag: `Client work delivered in ${NAMES[id]}, as part of our work across Asia, the same senior team on every project, working in your timezone.`,
  };
});
// Germany and Italy carry their own real client quotes.
COUNTRIES.germany.quote =
  'I have worked with many on fiverr. But I really liked the way jimmy approaches the tasks and always remains solution-oriented, even with problems. The result was perfect as expected but the way to the result was a lot of fun. I am very much looking forward to working with him again.';
COUNTRIES.germany.by = 'instagram_max';
COUNTRIES.italy.quote =
  'Jimmy is a guarantee, you can entrust your projects to him and you will have a professional collaborator at your side.';
COUNTRIES.italy.by = 'sergiodellatti';

type Tip = { text: string; x: number; y: number; show: boolean };

export default function WhereWeWorkMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string>('usa');
  const [tip, setTip] = useState<Tip>({ text: '', x: 0, y: 0, show: false });
  const [swapKey, setSwapKey] = useState(0);

  // Resolve the clicked/hovered/focused zone from the event target. The SVG
  // is injected markup, so the target is a path (or the zone group itself);
  // closest('.zone') walks up to the zone. Returns null for clicks on the
  // ocean, the legend, or any non-highlighted area.
  const zoneFromTarget = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return null;
    const z = target.closest('.zone');
    if (!z) return null;
    const id = z.getAttribute('data-id') || '';
    if (!COUNTRIES[id]) return null;
    return { id, el: z as unknown as SVGGElement };
  };

  const tipPos = (clientX: number, clientY: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return { x: 0, y: 0 };
    const rect = wrap.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const zoneCenter = (z: SVGGElement) => {
    const wrap = wrapRef.current;
    if (!wrap) return { x: 0, y: 0 };
    const rect = wrap.getBoundingClientRect();
    const b = z.getBoundingClientRect();
    return { x: b.left - rect.left + b.width / 2, y: b.top - rect.top };
  };

  const showTip = (text: string, x: number, y: number) => {
    const w = wrapRef.current?.clientWidth ?? 0;
    const cx = Math.max(52, Math.min(w - 52, x));
    const cy = Math.max(38, y);
    setTip({ text, x: cx, y: cy, show: true });
  };
  // Returning the same state object when already hidden lets React bail out,
  // so pointer moves over the ocean do not re-render on every pixel.
  const hideTip = () => setTip((t) => (t.show ? { ...t, show: false } : t));

  const selectZone = (id: string) => {
    setSelected(id);
    setSwapKey((k) => k + 1);
  };

  const handleClick = (e: MouseEvent) => {
    const z = zoneFromTarget(e.target);
    if (!z) return;
    selectZone(z.id);
    const p = e.clientX ? tipPos(e.clientX, e.clientY) : zoneCenter(z.el);
    showTip(COUNTRIES[z.id].name, p.x, p.y);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const z = zoneFromTarget(e.target);
    if (!z) return;
    e.preventDefault();
    selectZone(z.id);
    const p = zoneCenter(z.el);
    showTip(COUNTRIES[z.id].name, p.x, p.y);
  };

  const handlePointerMove = (e: PointerEvent) => {
    const z = zoneFromTarget(e.target);
    if (!z) {
      hideTip();
      return;
    }
    const p = tipPos(e.clientX, e.clientY);
    showTip(COUNTRIES[z.id].name, p.x, p.y);
  };

  const handlePointerLeave = () => hideTip();

  // Keep the white selected border on exactly the selected zone.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    wrap.querySelectorAll<SVGGElement>('.zone').forEach((z) => {
      z.classList.toggle('active', z.getAttribute('data-id') === selected);
    });
  }, [selected]);

  const r = COUNTRIES[selected] || COUNTRIES.usa;

  return (
    <section id="locations" className="www-map-section relative py-20 lg:py-24 overflow-hidden">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto">
          <div className="flex items-center justify-center gap-3 mb-4 sm:mb-6"><span className="hidden sm:inline-block h-px w-10 bg-[#ff6b35]" aria-hidden="true" /><div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white tracking-widest uppercase backdrop-blur-sm bg-white/5">Where We Work</div></div>
          <h2 className="font-['Syne'] text-4xl md:text-5xl font-bold leading-[1.05] tracking-tight text-white mb-4">
            Global reach.<br />One team, <span className="gradient-text">five regions.</span>
          </h2>
          <p className="text-[15px] leading-relaxed text-white/60 max-w-[520px] mx-auto">
            THE JIMMY LAB partners with clients across <strong className="text-white font-semibold">the USA and Canada, UK, Europe, Gulf, Australia and more</strong>, the same senior team on every project, working in your timezone.
          </p>
        </div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="www-map-wrap"
          ref={wrapRef}
          style={{ marginTop: 'clamp(24px,3.5vw,38px)' }}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <div dangerouslySetInnerHTML={{ __html: WHERE_WE_WORK_MAP_SVG }} />
          <div className="www-map-legend" aria-hidden="true">
            <span><i className="www-swatch www-swatch-hl" />Where we have worked, click a country</span>
            <span><i className="www-swatch www-swatch-other" />Rest of the world</span>
          </div>
          <div
            className={`www-map-tooltip${tip.show ? ' show' : ''}`}
            role="status"
            aria-hidden="true"
            style={{ left: tip.x, top: tip.y }}
          >
            {tip.text}
          </div>
        </div>

        <div className="www-map-detail" aria-live="polite">
          <div key={swapKey} className="www-swap">
            <span className="www-region-chip" aria-hidden="true" />
            <h3 className="www-region-name font-['Syne']">{r.name}</h3>
            <span className="www-region-full">{r.full}</span>
            <p className="www-region-tag">{r.tag}</p>
            {r.quote ? (
              <blockquote className="www-region-quote">
                <p>{r.quote}</p>
                <cite>{r.by}, Fiverr review</cite>
              </blockquote>
            ) : null}
            {r.hours ? (
              <p className="www-region-hours">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                <span>{r.hours}</span>
              </p>
            ) : null}
            <a className="www-start-btn" href="/#connect">Start a project</a>
          </div>
        </div>
      </div>
    </section>
  );
}
