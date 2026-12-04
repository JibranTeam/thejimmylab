import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, X, Code2, Rocket, Zap, Users, ArrowRight, ArrowUpRight, Check, Star,
  Shield, ChevronDown, ChevronLeft, ChevronRight, Quote, Copy, Palette, Bot, Sparkles, ShoppingBag,
  Mail, User, Layers, DollarSign, MessageSquare, Send, Lock, Globe, BarChart3, Building, Calendar
} from 'lucide-react';
import { cn } from './utils/cn';
import { unsplashSrcSet } from './utils/images';
import { goToConnect } from './utils/goToConnect';
import { Analytics } from '@vercel/analytics/react';
import { getSavedScrollPosition, getLastHomeSection, navigateTo, navigateHomeToSection, normalizePath, scrollToInstant, sectionAtScrollY, centerYForSection, scrollToSectionCentered, centerYForSectionRect, scrollSectionToCenterNative, sectionContentTargetY, scrollSectionContentToCenter, sectionContentVisualOffset, sectionOfElement } from './utils/navigation';
// A chunk import can fail once on a fresh deploy (cold edge, transient
// network blip) and React would keep the failed lazy page black. Retry once
// before giving up.
function lazyRetry<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      return await factory();
    } catch {
      await new Promise((r) => window.setTimeout(r, 600));
      return factory();
    }
  });
}
const ServicePage = lazyRetry(() => import('./pages/ServicePage'));
const JournalPostPage = lazyRetry(() => import('./pages/JournalPostPage'));
import ComingSoonToast from './components/ComingSoonToast';
import { JOURNAL_POSTS, getJournalPostById } from './data/journal';
const TeamPage = lazyRetry(() => import('./pages/TeamPage'));
const ComingSoonPage = lazyRetry(() => import('./pages/ComingSoonPage'));
const TopicPage = lazyRetry(() => import('./pages/TopicPage'));
const PrivacyPage = lazyRetry(() => import('./pages/PrivacyPage'));
const TermsPage = lazyRetry(() => import('./pages/TermsPage'));
const IntegrationsPage = lazyRetry(() => import('./pages/IntegrationsPage'));
const PricingPage = lazyRetry(() => import('./pages/PricingPage'));
import { PageTransition } from './components/PageTransition';
import { CornerTicks } from './components/CornerTicks';
import { services as serviceData, getServiceBySlug } from './data/services';
import { locations, getLocationBySlug } from './data/locations';
import { industries, getIndustryBySlug } from './data/industries';
import { team } from './data/team';

gsap.registerPlugin(ScrollTrigger);

// Entrance animations (hero + section reveals + word headings + hero stats)
// play once per browser session. The home page unmounts when a
// service/journal page opens and remounts on return; the entrance tweens
// are created on mount, so without this every return replays them from
// opacity 0 while the scroll is landing - the flick. HomePage sets the flag
// after its first mount (parent effects run after children), so the first
// visit still plays everything. A full reload resets it, so a fresh visit
// gets the intro again.
let homeEntrancesPlayed = false;


/* ================= Navigation ================= */
const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 100);
      // A mega menu must not stay open over the page while scrolling.
      setOpenMenu(null);
    };
    const handleResize = () => setOpenMenu(null);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Mega menu data (WebFX-style hover dropdowns, in the site's dark theme).
  // Prices come from the services data, so a price can never differ from
  // the service page it links to.
  type MegaLink = { label: string; href: string; sub?: string; price?: string };
  type MegaGroup = { heading: string; links: MegaLink[] };
  type MegaFeatured = { eyebrow: string; title: string; text: string; cta: string; href: string; connect?: boolean };
  type MegaMenuDef = { columns: MegaGroup[][]; featured: MegaFeatured };

  const svcTitle = (slug: string) => getServiceBySlug(slug)?.title || slug;
  const svcBase = (slug: string) => getServiceBySlug(slug)?.tiers?.[0]?.price || '';
  const svcLink = (slug: string): MegaLink => ({ label: svcTitle(slug), href: '/services/' + slug });
  const svcPrice = (slug: string): MegaLink => ({ label: svcTitle(slug), href: '/services/' + slug, price: 'from ' + svcBase(slug) });

  const latestPosts = [...JOURNAL_POSTS].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3);
  const latestIds = new Set(latestPosts.map((p) => p.id));
  const featuredPosts = JOURNAL_POSTS.filter((p) => p.featured && !latestIds.has(p.id));
  const locationLabel: Record<string, string> = { usa: 'USA', uk: 'UK', uae: 'UAE', australia: 'Australia', canada: 'Canada' };
  const industryLabel: Record<string, string> = { saas: 'SaaS', 'ecommerce-fashion': 'Fashion e-commerce', restaurants: 'Restaurants' };

  const megaMenus: Record<string, MegaMenuDef> = {
    services: {
      columns: [
        [
          { heading: 'Development', links: ['web-development', 'nextjs-development', 'react-website-redesign', 'mobile-development', 'threejs-3d-websites'].map(svcLink) },
          { heading: 'Design', links: ['ui-ux-design', 'logo-design-branding', 'graphic-design-2d-3d'].map(svcLink) },
        ],
        [
          { heading: 'AI and Automation', links: ['ai-solutions', 'ai-chatbot-integration', 'integration-automation'].map(svcLink) },
          { heading: 'Growth and Support', links: ['seo-website-optimization', 'maintenance-support', 'consultation-training', 'website-redesign-migration', 'code-review-technical-audit'].map(svcLink) },
        ],
        [
          { heading: 'Web Animation', links: ['GSAP Animation', 'Lottie Animation', 'Micro-Interactions', 'Framer Motion & Page Transitions', 'SVG Animation'].map((label) => ({ label, href: '/services/web-animation' })) },
          { heading: 'E-Commerce', links: ['Shopify Development', 'Headless Commerce', 'Payments & Subscriptions', 'Conversion Optimization'].map((label) => ({ label, href: '/services/e-commerce' })) },
        ],
      ],
      featured: { eyebrow: 'Not sure where to start?', title: 'Tell us about your project', text: 'We will point you to the right service and quote it plainly before any work starts.', cta: 'Start a Project', href: '#connect', connect: true },
    },
    pricing: {
      columns: [
        [
          { heading: 'Development', links: ['web-development', 'nextjs-development', 'react-website-redesign', 'mobile-development', 'threejs-3d-websites'].map(svcPrice) },
        ],
        [
          { heading: 'Design', links: ['ui-ux-design', 'logo-design-branding', 'graphic-design-2d-3d'].map(svcPrice) },
          { heading: 'AI and Automation', links: ['ai-solutions', 'ai-chatbot-integration', 'integration-automation'].map(svcPrice) },
        ],
        [
          { heading: 'Growth and Support', links: ['seo-website-optimization', 'maintenance-support', 'consultation-training', 'website-redesign-migration', 'code-review-technical-audit'].map(svcPrice) },
          { heading: 'Web Animation', links: [svcPrice('web-animation')] },
          { heading: 'E-Commerce', links: [svcPrice('e-commerce')] },
        ],
      ],
      featured: { eyebrow: 'Website packages', title: 'Simple pricing, no surprises.', text: 'Basic from $1,500, Standard from $3,500, Premium from $8,000. Larger work quoted individually.', cta: 'See all pricing', href: '/pricing' },
    },
    about: {
      columns: [
        [
          { heading: 'Studio', links: [
            { label: 'Meet the team', href: '/team' },
            { label: 'Our process', href: '#process' },
            { label: 'Integrations', href: '/integrations' },
          ] },
        ],
        [
          { heading: 'Where we work', links: locations.map((l) => ({ label: locationLabel[l.slug] || l.slug, href: '/locations/' + l.slug })) },
        ],
        [
          { heading: 'Industries', links: industries.map((t) => ({ label: industryLabel[t.slug] || t.slug, href: '/industries/' + t.slug })) },
        ],
      ],
      featured: { eyebrow: 'One team, end to end', title: 'In-house, from first sketch to shipped product.', text: 'The same people carry your project all the way, no hand-offs, no outsourcing.', cta: 'Meet the team', href: '/team' },
    },
    work: {
      columns: [
        [
          { heading: 'Selected work', links: [
            { label: 'E-Commerce Platform', href: '/coming-soon', sub: 'Web Development' },
            { label: 'SaaS Dashboard', href: '/coming-soon', sub: 'UI/UX Design' },
            { label: 'Mobile Banking App', href: '/coming-soon', sub: 'Mobile Development' },
            { label: 'Restaurant Website', href: '/coming-soon', sub: 'Web Design' },
          ] },
        ],
        [
          { heading: 'Integrations', links: [
            { label: 'CRM and sales', href: '/integrations' },
            { label: 'Payments', href: '/integrations' },
            { label: 'Marketing', href: '/integrations' },
            { label: 'Communication', href: '/integrations' },
            { label: 'E-commerce', href: '/integrations' },
            { label: 'Productivity', href: '/integrations' },
            { label: 'AI', href: '/integrations' },
          ] },
        ],
      ],
      featured: { eyebrow: 'Have a project in mind?', title: 'See what we can build for you.', text: 'Tell us the idea, the scope and the deadline, and we will quote it plainly.', cta: 'Start a Project', href: '#connect', connect: true },
    },
    journal: {
      columns: [
        [
          { heading: 'Latest', links: latestPosts.map((p) => ({ label: p.title, href: '/journal/' + p.id, sub: p.date + ' · ' + p.read })) },
        ],
        [
          { heading: 'Featured', links: featuredPosts.map((p) => ({ label: p.title, href: '/journal/' + p.id, sub: p.date + ' · ' + p.read })) },
        ],
        [
          { heading: 'Topics', links: ['Motion', 'Engineering', 'AI', 'Performance', 'Interactive', 'Guides'].map((c) => ({ label: c, href: '#journal' })) },
        ],
      ],
      featured: { eyebrow: 'From the journal', title: 'Practical notes on design, engineering, AI and performance.', text: 'Short, honest writing from the work we do every day.', cta: 'Read the journal', href: '#journal' },
    },
    modes: {
      columns: [
        [
          { heading: 'Design & Build', links: [
            { label: 'DESIGN', href: '/services/ui-ux-design', sub: 'Interface & Brand Systems' },
            { label: 'BUILD', href: '/services/web-development', sub: 'Engineering & Development' },
          ] },
        ],
        [
          { heading: 'Learn & Advise', links: [
            { label: '1 ON 1', href: '/services/consultation-training', sub: 'Technology & Project Consultancy' },
            { label: 'LEARN', href: '/services/consultation-training', sub: 'Web Development & Tech Training' },
          ] },
        ],
      ],
      featured: { eyebrow: 'Four ways to work with us', title: 'From a full build to a single hour of guidance.', text: 'Pick the mode that fits your project, your team and your timeline.', cta: 'See modes', href: '#modes' },
    },
  };

  const navItems: { name: string; href: string; menu?: string }[] = [
    { name: 'Home', href: '#home' },
    { name: 'Modes', href: '#modes', menu: 'modes' },
    { name: 'About', href: '#about', menu: 'about' },
    { name: 'Services', href: '#services', menu: 'services' },
    { name: 'Pricing', href: '/pricing', menu: 'pricing' },
    { name: 'Work', href: '#portfolio', menu: 'work' },
    { name: 'Process', href: '#process' },
    { name: 'Journal', href: '#journal', menu: 'journal' },
  ];
  const activeMenu = openMenu ? megaMenus[openMenu] : null;
  return (
    <nav className={cn('fixed top-0 left-0 right-0 z-50 transition-all duration-500', scrolled ? 'bg-[#3A373E]/40 backdrop-blur-xl py-3 shadow-lg' : 'bg-transparent py-6')} onMouseLeave={() => setOpenMenu(null)}>
      <div className="max-w-[1500px] mx-auto px-6 sm:px-10 lg:px-14 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-3 group shrink-0">
          <svg viewBox="0 0 40 36" className="w-8 h-8 shrink-0" fill="none" aria-hidden="true">
            <path d="M20 3 L37 33 H3 Z" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M20 12 L29 28 H11 Z" stroke="#ffffff" strokeWidth="1.3" strokeLinejoin="round" opacity="0.65" />
          </svg>
          <span className="text-[14px] font-medium tracking-[0.22em] text-white whitespace-nowrap">THE&nbsp;JIMMY&nbsp;LAB</span>
        </a>
        <div className="hidden md:flex items-center gap-6 2xl:gap-9">
          {navItems.map((item) => {
            const isOpenMenu = openMenu === item.menu;
            return (
              <a
                key={item.name}
                href={item.href}
                onMouseEnter={() => setOpenMenu(item.menu || null)}
                onClick={() => setOpenMenu(null)}
                aria-haspopup={item.menu ? 'true' : undefined}
                aria-expanded={item.menu ? isOpenMenu : undefined}
                className={cn('text-[15px] transition-colors', isOpenMenu ? 'text-white' : 'text-white/75 hover:text-white')}
              >
                {item.name}
              </a>
            );
          })}
          <a href="#connect" onMouseEnter={() => setOpenMenu(null)} onClick={(e) => { e.preventDefault(); setOpenMenu(null); goToConnect(); }} className="btn-primary whitespace-nowrap shrink-0">Start Project <ArrowUpRight className="w-3.5 h-3.5" /></a>
          <a href="https://www.fiverr.com/jimmy3105" target="_blank" rel="noreferrer" onMouseEnter={() => setOpenMenu(null)} className="btn-fiverr justify-center whitespace-nowrap shrink-0 px-[1.6rem] py-[0.85rem] text-[0.78rem] tracking-[0.06em]"><span>Hire on Fiverr</span> <ArrowUpRight className="w-3.5 h-3.5" /></a>
        </div>
        <button className="md:hidden text-white p-2" onClick={() => setIsOpen(!isOpen)} aria-label={isOpen ? 'Close menu' : 'Open menu'} aria-expanded={isOpen}>{isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}</button>
      </div>
      {/* Mega menu panel (desktop, hover) */}
      <AnimatePresence>
        {activeMenu && (
          <motion.div
            key="mega-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute top-full left-0 right-0 hidden md:block"
          >
            <div className="bg-[#0d0d12]/95 backdrop-blur-xl border-t border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.55)]">
              <div className="max-w-[1500px] mx-auto px-6 sm:px-10 lg:px-14 py-8 grid gap-5" style={{ gridTemplateColumns: `repeat(${activeMenu.columns.length + 1}, minmax(0, 1fr))` }}>
                {activeMenu.columns.map((col, ci) => (
                  <div key={ci} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
                    {col.map((group) => (
                      <div key={group.heading} className="mb-5 last:mb-0">
                        <div className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-white/45 mb-2.5">{group.heading}</div>
                        <div className="space-y-0.5">
                          {group.links.map((link) => (
                            <a key={link.label} href={link.href} onClick={() => setOpenMenu(null)} className="group flex items-baseline gap-2 py-1.5 text-[14px] leading-snug text-white/75 hover:text-[#ff6b35] transition-colors">
                              <span className="flex-1">
                                {link.label}
                                {link.sub && <span className="block text-[12px] text-white/40 group-hover:text-white/55 transition-colors">{link.sub}</span>}
                              </span>
                              {link.price && <span className="text-[12px] text-white/45 whitespace-nowrap">{link.price}</span>}
                              <span aria-hidden="true" className="text-[#ff6b35] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all">→</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
                <div className="rounded-2xl border border-[#ff6b35]/30 bg-[#ff6b35]/[0.08] p-6 flex flex-col">
                  <div className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#ff6b35] mb-3">{activeMenu.featured.eyebrow}</div>
                  <div className="font-['Syne'] text-[20px] leading-snug font-bold text-white mb-2">{activeMenu.featured.title}</div>
                  <p className="text-[13px] leading-relaxed text-white/60 mb-5">{activeMenu.featured.text}</p>
                  {activeMenu.featured.connect ? (
                    <a href="#connect" onClick={(e) => { e.preventDefault(); setOpenMenu(null); goToConnect(); }} className="btn-primary mt-auto self-start">{activeMenu.featured.cta} <ArrowUpRight className="w-3.5 h-3.5" /></a>
                  ) : (
                    <a href={activeMenu.featured.href} onClick={() => setOpenMenu(null)} className="btn-primary mt-auto self-start">{activeMenu.featured.cta} <ArrowUpRight className="w-3.5 h-3.5" /></a>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="md:hidden bg-[#3A373E] border-t border-white/10">
            <div className="px-6 py-4 space-y-4">
              {navItems.map((item) => (
                <a key={item.name} href={item.href} className="block text-white/80 hover:text-[#ff6b35] transition-colors py-2" onClick={() => setIsOpen(false)}>{item.name}</a>
              ))}
              <a href="https://www.fiverr.com/jimmy3105" target="_blank" rel="noreferrer" className="block font-semibold text-[#1dbf73] hover:text-white transition-colors py-2" onClick={() => setIsOpen(false)}>Hire on Fiverr</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

/* ================= Hero brief prompt ================= */
const BRIEF_KEY = 'thejimmylab:brief';
const PROMPTS = [
  'every new tool turns into a headache',
  'our site looks dated and loads slowly',
  'we need a brand that actually stands out',
  'checkout drops off and we cannot see why',
  'we want motion without wrecking performance',
];

const HeroPrompt = () => {
  const [value, setValue] = useState('');
  const [sent, setSent] = useState(false);
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState('');

  const idle = !value && !focused;

  /* typewriter loop: type → hold → delete → next phrase */
  useEffect(() => {
    if (!idle) return;
    let slot = 0;
    let char = 0;
    let deleting = false;
    let timer = 0;

    const tick = () => {
      const phrase = PROMPTS[slot];
      char += deleting ? -1 : 1;
      setTyped(phrase.slice(0, char));

      let delay = deleting ? 26 : 58;
      if (!deleting && char === phrase.length) {
        deleting = true;
        delay = 2200;              // hold the finished line
      } else if (deleting && char === 0) {
        deleting = false;
        slot = (slot + 1) % PROMPTS.length;
        delay = 420;               // beat before the next line
      }
      timer = window.setTimeout(tick, delay);
    };

    timer = window.setTimeout(tick, 500);
    return () => window.clearTimeout(timer);
  }, [idle]);

  const ready = value.trim().length > 2;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    try { window.sessionStorage.setItem(BRIEF_KEY, value.trim()); } catch { /* storage may be blocked */ }
    window.dispatchEvent(new CustomEvent('brief', { detail: value.trim() }));
    setSent(true);
    window.setTimeout(() => {
      goToConnect();
      setSent(false);
      setValue('');
    }, 550);
  };

  return (
    <div className="w-full max-w-[560px]">
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/35 mb-3">
        Or tell us what's broken
      </p>
      <form
        onSubmit={submit}
        data-cursor="snap"
        className="btn-field group"
      >
        <span className="relative flex-1 min-w-0">
          {/* animated ghost line - sits under the real input */}
          {idle && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center font-mono text-[11.5px] uppercase tracking-[0.1em] text-white/60 truncate"
            >
              {typed}
              <span className="caret-blink ml-px inline-block w-[6px] translate-y-[1px] border-b border-white/60" />
            </span>
          )}
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={idle ? '' : 'describe it in a line…'}
            spellCheck={false}
            autoComplete="off"
            aria-label="Describe your own business pain"
            className="relative w-full bg-transparent font-mono text-[11.5px] uppercase tracking-[0.1em] text-white placeholder:text-white/40 outline-none disabled:opacity-60"
          />
        </span>
        <button
          type="submit"
          disabled={!ready}
          aria-label="Submit"
          data-cursor-hover="true"
          className={cn(
            'flex shrink-0 items-center justify-center transition-[color,transform,opacity] duration-200 ease-out',
            ready || sent
              ? 'text-white cursor-pointer hover:-translate-y-0.5 hover:translate-x-0.5'
              : 'text-white/35 cursor-default'
          )}
        >
          {sent ? <Check className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
        </button>
      </form>
    </div>
  );
};

/* ================= Hero ================= */
const HeroSection = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const layer1Ref = useRef<HTMLDivElement>(null);
  const layer2Ref = useRef<HTMLDivElement>(null);
  const layer3Ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(layer1Ref.current, { yPercent: -20, ease: 'none', scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: 1 } });
      gsap.to(layer2Ref.current, { yPercent: -40, ease: 'none', scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: 1 } });
      gsap.to(layer3Ref.current, { yPercent: -60, ease: 'none', scrollTrigger: { trigger: sectionRef.current, start: 'top top', end: 'bottom top', scrub: 1 } });
      if (!homeEntrancesPlayed) {
        gsap.from('.hero-title', { y: 100, opacity: 0, duration: 0.6, ease: 'power3.out', delay: 0.1 });
        gsap.from('.hero-subtitle', { y: 50, opacity: 0, duration: 0.6, ease: 'power3.out', delay: 0.2 });
        gsap.from('.hero-cta', { y: 30, opacity: 0, duration: 0.5, ease: 'power3.out', delay: 0.3 });
      }
    }, sectionRef);
    return () => ctx.revert();
  }, []);
  return (
    <section id="home" ref={sectionRef} className="relative min-h-screen flex items-center overflow-hidden perspective-container">
      <div ref={layer1Ref} className="absolute inset-0 pointer-events-none parallax-layer" />
      <div ref={layer2Ref} className="absolute inset-0 pointer-events-none parallax-layer" />
      <div ref={layer3Ref} className="absolute inset-0 pointer-events-none parallax-layer" />

      <div className="relative z-10 w-full max-w-[1500px] mx-auto px-6 sm:px-10 lg:px-14 pt-32 pb-20">
        <p className="eyebrow normal-case mb-7 flex items-center gap-3 text-white/55">
          <span className="hidden sm:inline-block h-px w-10 bg-white/25" aria-hidden="true" />
          <span>( Digital Experience Studio - Est. 2013 )</span>
        </p>
        <h1 className="hero-title text-white mb-9">
          <span className="display-thin block text-[clamp(2.6rem,9.2vw,8.4rem)]">We Architect</span>
          <span className="display-heavy block text-[clamp(2.9rem,10.4vw,9.6rem)]">Experiences.</span>
        </h1>
        <p className="hero-subtitle font-mono text-[12px] sm:text-[13.5px] leading-[1.85] tracking-[0.11em] uppercase text-white/55 max-w-[46ch] mb-12">
          Web development &amp; design agency. We design, build and optimize the
          <br className="hidden sm:block" /> interfaces and systems that move brands forward.
        </p>
        <div className="hero-cta flex flex-col lg:flex-row lg:items-end gap-8 lg:gap-10">
          <div className="flex flex-col gap-3 shrink-0">
            <a href="#services" className="btn-ghost min-w-[230px] shrink-0">
              <span>Explore the core</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
          <div className="flex-1 max-w-[640px]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
              <div className="min-w-0 flex-1">
                <HeroPrompt />
              </div>
              <a
                href="https://cal.com/thejimmylab/15min"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-white/70 transition-colors hover:text-white sm:mb-[18px]"
              >
                Book a Call
                <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
        <div className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-px bg-white/[0.07] border border-white/[0.07]">
          {[
            { value: '150+', label: 'Projects Delivered' },
            { value: '150+', label: 'Happy Clients' },
            { value: '2013', label: 'Founded' },
            { value: '5.0', label: 'Top Rated' },
          ].map((stat, i) => (
            <motion.div key={i} initial={homeEntrancesPlayed ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 + i * 0.08 }} className="bg-[#05070a]/70 px-5 py-7">
              <div className="text-3xl md:text-[2.6rem] font-extralight tracking-[-0.02em] text-white leading-none">{stat.value}</div>
              <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/60 mt-3">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ================= Word reveal ================= */
const Words = ({
  text,
  aria,
  className,
  baseDelay = 0,
  outlineLast = false,
  as: Tag = 'p',
}: {
  text: string;
  aria: string;
  className?: string;
  baseDelay?: number;
  outlineLast?: boolean;
  as?: 'p' | 'h2';
}) => {
  const words = text.split(' ');
  return (
    <Tag className={className}>
      <span className="sr-only">{aria}</span>
      {words.map((w, i) => {
        const last = i === words.length - 1;
        return (
          <span key={i} aria-hidden="true" className="inline-block whitespace-pre">
            <motion.span
              initial={homeEntrancesPlayed ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: '-12% 0px' }}
              transition={{ delay: baseDelay + i * 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className={cn('inline-block [will-change:transform,opacity]', outlineLast && last && 'gradient-text')}
            >
              {w}
            </motion.span>
            {i < words.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </Tag>
  );
};

/* ================= MODES arts ================= */
const HoneycombPattern = ({ id, color }: { id: string; color: string }) => (
  <svg width="100%" height="100%"><defs><pattern id={id} x="0" y="0" width="28" height="49" patternUnits="userSpaceOnUse"><g stroke={color} strokeWidth="2" fill="none"><path d="M13.99 9.25l13 7.5v15l-13 7.5L1 31.75v-15l12.99-7.5zM-0.01 58.25l13 7.5v15l-13 7.5L-13 80.75v-15l12.99-7.5zM27.99 58.25l13 7.5v15l-13 7.5L15 80.75v-15l12.99-7.5zM-0.01-15.25l13 7.5v15l-13 7.5L-13-17.75v-15l12.99-7.5zM27.99-15.25l13 7.5v15l-13 7.5L15-17.75v-15l12.99-7.5zM13.99 33.75l13 7.5v15l-13 7.5L1 56.25v-15l12.99-7.5zM-0.01 9.25l13 7.5v15l-13 7.5L-13 31.75v-15l12.99-7.5zM27.99 9.25l13 7.5v15l-13 7.5L15 31.75v-15l12.99-7.5z" /></g></pattern></defs><rect x="0" y="0" width="100%" height="100%" fill={'url(#' + id + ')'} /></svg>
);
const DesignArt = ({ active: _a = false, color = '#ff6b35' }: { active?: boolean; color?: string }) => (
  <svg viewBox="0 0 200 160" width="130" height="115" fill="none">
    <ellipse cx="100" cy="140" rx="55" ry="9" fill={color} opacity="0.14" />
    <rect x="34" y="24" width="132" height="92" rx="10" fill="#101c2e" stroke={color} strokeWidth="2.5" />
    <rect x="34" y="24" width="132" height="20" rx="10" fill={color} opacity="0.18" />
    <circle cx="48" cy="34" r="3.2" fill={color} /><circle cx="59" cy="34" r="3.2" fill={color} opacity="0.8" /><circle cx="70" cy="34" r="3.2" fill={color} opacity="0.8" />
    <rect x="46" y="56" width="42" height="46" rx="6" fill={color} opacity="0.25" />
    <rect x="96" y="56" width="58" height="8" rx="4" fill="#ffffff" opacity="0.35" />
    <rect x="96" y="70" width="44" height="8" rx="4" fill="#ffffff" opacity="0.2" />
    <rect x="96" y="84" width="52" height="8" rx="4" fill="#ffffff" opacity="0.2" />
    <rect x="96" y="98" width="30" height="8" rx="4" fill={color} opacity="0.6" />
    <circle cx="163" cy="112" r="15" fill={color} /><path d="M157 112l4 4 8-8" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);
const BuildArt = ({ active: _b = false, color = '#ff6b35' }: { active?: boolean; color?: string }) => (
  <svg viewBox="0 0 200 160" width="130" height="115" fill="none">
    <ellipse cx="100" cy="140" rx="55" ry="9" fill={color} opacity="0.14" />
    <rect x="26" y="30" width="148" height="84" rx="10" fill="#0d1a2b" stroke={color} strokeWidth="2.5" />
    <path d="M62 58l-16 14 16 14" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M138 58l16 14-16 14" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M110 52l-20 40" stroke={color} strokeWidth="4" strokeLinecap="round" />
    <rect x="26" y="30" width="148" height="16" rx="8" fill={color} opacity="0.15" />
    <circle cx="40" cy="38" r="2.6" fill={color} /><circle cx="50" cy="38" r="2.6" fill={color} opacity="0.5" />
  </svg>
);
const ConsultArt = ({ active = false, color = '#ff6b35' }: { active?: boolean; color?: string }) => (
  <svg viewBox="0 0 200 170" width="130" height="118" fill="none">
    <ellipse cx="100" cy="152" rx="46" ry="8" fill={color} opacity="0.14" />
    <g stroke={color} strokeWidth="2.5" strokeLinecap="round" fill="none">
      <path d="M90 24a14 14 0 0 1 20 0">
        <animate attributeName="opacity" values={active ? '0;0.9;0' : '0;0.45;0'} keyTimes="0;0.3;1" calcMode="spline" keySplines="0.3 0 0.4 1;0.4 0 0.7 1" dur="1.8s" repeatCount="indefinite" begin="0s" />
      </path>
      <path d="M82 16a26 26 0 0 1 36 0">
        <animate attributeName="opacity" values={active ? '0;0.6;0' : '0;0.28;0'} keyTimes="0;0.3;1" calcMode="spline" keySplines="0.3 0 0.4 1;0.4 0 0.7 1" dur="1.8s" repeatCount="indefinite" begin="0.35s" />
      </path>
      <path d="M76 10a34 34 0 0 1 48 0">
        <animate attributeName="opacity" values={active ? '0;0.35;0' : '0;0.18;0'} keyTimes="0;0.3;1" calcMode="spline" keySplines="0.3 0 0.4 1;0.4 0 0.7 1" dur="1.8s" repeatCount="indefinite" begin="0.6s" />
      </path>
    </g>
    <line x1="100" y1="40" x2="100" y2="62" stroke={color} strokeWidth="7" strokeLinecap="round" />
    <circle cx="100" cy="36" r="11" fill={color}>
      <animate attributeName="r" values="11;12.5;11" dur="1.8s" repeatCount="indefinite" />
    </circle>
    <circle cx="42" cy="108" r="12" fill={color} />
    <circle cx="158" cy="108" r="12" fill={color} />
    <rect x="50" y="66" width="100" height="78" rx="22" fill="#0f1a29" stroke={color} strokeWidth="7" />
    <circle cx="82" cy="106" r="10" fill={color} />
    <circle cx="118" cy="106" r="10" fill={color} />
  </svg>
);
const LearnArt = ({ active: _a = false, color = '#ff6b35' }: { active?: boolean; color?: string }) => (
  <svg viewBox="0 0 200 212" width="132" height="140" fill="none">
    <ellipse cx="100" cy="202" rx="62" ry="7" fill={color} opacity="0.1" />
    <g stroke={color} strokeWidth="5" strokeLinecap="round" opacity="0.9">
      <line x1="100" y1="6" x2="100" y2="22" />
      <line x1="66" y1="18" x2="76" y2="29" />
      <line x1="134" y1="18" x2="124" y2="29" />
      <line x1="52" y1="48" x2="68" y2="48" />
      <line x1="148" y1="48" x2="132" y2="48" />
    </g>
    <path d="M100 30c-17 0-28 13-28 28 0 10 5 17 12 22v8h32v-8c7-5 12-12 12-22 0-15-11-28-28-28z" fill="#0f1a29" stroke={color} strokeWidth="5" strokeLinejoin="round" />
    <path d="M100 82V68m0 0l-8-12m8 12l8-12" stroke={color} strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.85" />
    <rect x="86" y="88" width="28" height="12" rx="4" fill={color} />
    <rect x="86" y="88" width="28" height="4" rx="2" fill={color} opacity="0.55" />
    <circle cx="50" cy="140" r="15" fill="#0f1a29" stroke={color} strokeWidth="4" />
    <path d="M22 188c0-17 12-28 28-28s28 11 28 28" fill="#0f1a29" stroke={color} strokeWidth="4" strokeLinecap="round" />
    <circle cx="150" cy="140" r="15" fill="#0f1a29" stroke={color} strokeWidth="4" />
    <path d="M122 188c0-17 12-28 28-28s28 11 28 28" fill="#0f1a29" stroke={color} strokeWidth="4" strokeLinecap="round" />
    <circle cx="100" cy="150" r="16.5" fill="#0f1a29" stroke={color} strokeWidth="4.5" />
    <path d="M70 198c0-18 13-30 30-30s30 12 30 30" fill="#0f1a29" stroke={color} strokeWidth="4.5" strokeLinecap="round" />
  </svg>
);

/* ================= MODES ================= */
const ModesSection = () => {
  const modes = [
    { n: '01', title: 'DESIGN', subtitle: 'Interface & Brand Systems', desc: 'Wireframes, design systems and pixel-perfect interfaces crafted around real user behaviour.', color: '#ff6b35', rgb: '255,107,53', Art: DesignArt, link: '/services/ui-ux-design', cta: 'Explore Design' },
    { n: '02', title: 'BUILD', subtitle: 'Engineering & Development', desc: 'Production-grade React, Next.js and TypeScript builds engineered to scale from day one.', color: '#38bdf8', rgb: '56,184,248', Art: BuildArt, link: '/services/web-development', cta: 'Explore Build' },
    { n: '03', title: '1 ON 1', subtitle: 'Technology & Project Consultancy', desc: 'Get focused 1-on-1 guidance to solve technical challenges, evaluate ideas, plan projects, or make smarter technology decisions.', color: '#06d6a0', rgb: '6,214,160', Art: ConsultArt, link: '/services/consultation-training', cta: 'Explore Consultancy' },
    { n: '04', title: 'LEARN', subtitle: 'Web Development & Tech Training', desc: 'Learn modern web development through practical projects, expert guidance and real-world workflows.', color: '#ffd166', rgb: '255,209,102', Art: LearnArt, link: '/services/consultation-training', cta: 'Explore Training' },
  ];
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const dragX = useRef<number | null>(null);
  const total = modes.length;
  const go = (dir: number) => setActive((prev) => (prev + dir + total) % total);
  const offsetOf = (i: number) => { let o = i - active; if (o > total / 2) o -= total; if (o < -total / 2) o += total; return o; };
  const onDown = (x: number) => { dragX.current = x; };
  const onUp = (x: number) => { if (dragX.current === null) return; const d = x - dragX.current; if (Math.abs(d) > 45) go(d < 0 ? 1 : -1); dragX.current = null; };
  return (
    <section id="modes" className="relative w-full overflow-hidden bg-[#070f1a] py-20 lg:py-24 px-5">
      
      <div className="relative z-[2] mx-auto w-full max-w-4xl px-4 text-center mb-8 md:mb-10">
        <Words
          as="h2"
          aria="Design. Build. Consult. Learn."
          text="Design. Build. Consult. Learn."
          outlineLast
          className="text-white [font-size:clamp(2.4rem,7vw,5.6rem)] leading-[0.98] tracking-[-0.02em] font-extrabold uppercase"
        />
        <Words
          aria="Four ways we work, one partner across the whole journey, from first sketch to shipped product, and hands-on guidance after launch."
          text="Four ways we work, one partner across the whole journey, from first sketch to shipped product, and hands-on guidance after launch."
          baseDelay={0.35}
          className="mx-auto mt-7 max-w-[58ch] font-mono text-[12px] sm:text-[13px] font-light leading-[1.9] tracking-[0.08em] uppercase text-white/50"
        />
      </div>
      <div className="modes-layout-container">
        <div className="modes-col-left"><h2 className="modes-vertical-heading">MODES</h2></div>
        <div className="modes-col-right">
          <div tabIndex={0} role="group" aria-label="Modes carousel" onMouseDown={(e) => onDown(e.clientX)} onMouseUp={(e) => onUp(e.clientX)} onTouchStart={(e) => onDown(e.touches[0].clientX)} onTouchEnd={(e) => onUp(e.changedTouches[0].clientX)} onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }} className="w-full h-[680px] flex items-center justify-center relative z-10 cursor-grab active:cursor-grabbing select-none outline-none" style={{ perspective: '1250px', transformStyle: 'preserve-3d', touchAction: 'pan-y' }}>
            {modes.map((m, i) => {
              const o = offsetOf(i); const isActive = o === 0; const abs = Math.abs(o); const isHovered = hovered === i;
              return (
                <article key={m.n} onClick={() => !isActive && setActive(i)} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} className="modes-card group absolute flex flex-col overflow-hidden rounded-3xl p-8" style={{
                  width: 340, maxWidth: '90vw', height: 520,
                  background: isHovered ? 'linear-gradient(180deg, rgba(' + m.rgb + ',0.12) 0%, rgba(7,11,14,0.95) 55%, #070f1a 100%)' : 'linear-gradient(180deg, rgba(7,11,14,0.95) 0%, #070f1a 100%)',
                  border: '1.5px solid ' + (isHovered ? m.color + 'a8' : 'rgba(255,255,255,0.35)'),
                  boxShadow: isHovered ? '0 18px 40px -20px rgba(' + m.rgb + ',0.55), 0 28px 56px -16px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.14)' : '0 16px 32px -12px rgba(0,0,0,0.7)',
                  cursor: isActive ? 'default' : 'pointer', opacity: abs > 1 ? 0 : isActive ? 1 : 0.85,
                  filter: isActive ? 'blur(0px)' : 'blur(0.8px) brightness(0.9)',
                  transform: isActive ? (isHovered ? 'translateZ(220px) scale(1.04)' : 'translateZ(200px) scale(1.02)') : 'translateX(' + o * 360 + 'px) translateZ(' + (isHovered ? -80 : -100) + 'px) scale(' + (isHovered ? 0.85 : 0.82) + ') rotateY(' + o * -24 + 'deg)',
                  zIndex: isActive ? 20 : 10 - abs, pointerEvents: abs > 1 ? 'none' : 'auto', transformStyle: 'preserve-3d',
                }}>
                  <div className="flex flex-col items-center text-center">
                    <h3 className="font-['Syne'] text-[34px] font-extrabold leading-none tracking-tight transition-all duration-500" style={isHovered ? { color: 'transparent', WebkitTextStroke: '1.8px ' + m.color, textShadow: '0 0 24px rgba(' + m.rgb + ',0.25)' } : { color: '#ffffff' }}>{m.title}</h3>
                    <span className="mt-4 text-[11px] font-semibold tracking-[0.06em] rounded-full px-4 py-1.5" style={isHovered ? { color: m.color, background: 'rgba(' + m.rgb + ',0.12)', border: '1px solid rgba(' + m.rgb + ',0.4)' } : { color: 'rgba(255,255,255,0.70)', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)' }}>{m.subtitle}</span>
                  </div>
                  <div className="relative flex-1 flex items-center justify-center my-4">
                    <div className="absolute w-[180px] h-[180px] rounded-full pointer-events-none" style={{ background: isHovered ? 'radial-gradient(circle, rgba(' + m.rgb + ',0.16) 0%, transparent 68%)' : 'radial-gradient(circle, rgba(255,255,255,0.04) 0%, transparent 68%)' }} />
                    <div className="relative transition-transform duration-500" style={{ transform: isHovered ? 'scale(1.28)' : isActive ? 'scale(1.18)' : 'scale(1)' }}>
                      <m.Art active={isActive} color={isHovered ? m.color : "#e8e8e8"} />
                    </div>
                  </div>
                  <div className="flex flex-col items-center text-center">
                    <p className="text-[15px] leading-[1.75] text-white/80 max-w-[280px]">{m.desc}</p>
                    <a href={m.link} className="mt-5 inline-flex items-center gap-2 text-[14px] font-semibold hover:text-white transition-colors" style={{ color: isHovered ? m.color : "rgba(255,255,255,0.70)" }}>{m.cta} <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span></a>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="flex items-center gap-2 mt-4 z-20">
            {modes.map((m, i) => (
              <button key={'dot-' + m.n} onClick={() => setActive(i)} aria-label={'Go to ' + m.title} className="flex h-6 items-center justify-center cursor-pointer" style={{ width: i === active ? 30 : 18 }}><span className="block h-[3px] w-full transition-all duration-300" style={{ background: i === active ? m.color : 'rgba(255,255,255,0.18)' }} /></button>
            ))}
          </div>
          <div className="flex gap-6 mt-6 z-20 justify-center items-center">
            <button title="Previous Mode" aria-label="Previous mode" className="modes-nav-btn" onClick={() => go(-1)}>←</button>
            <button title="Next Mode" aria-label="Next mode" className="modes-nav-btn" onClick={() => go(1)}>→</button>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ================= Partners ================= */
const PartnersSection = () => {
  const partners = [
    { name: 'Microsoft Partner', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/5b1bbe70-c019-48c5-8cdf-3816142efd50.png' },
    { name: 'Crowdstrike', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/23178347-be2b-4253-85cf-2df15aeb4018.png' },
    { name: 'AWS Partner Network', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/75a43c98-b13f-4ef3-9d59-d7af57cdf862.png' },
    { name: 'Klever Compliance', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/3ed41909-e982-4938-afa4-a544a8f35c63.png' },
    { name: 'Google Cloud Partner', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/ac8ed2de-8833-4fd4-b622-e210f2ec0cad.png' },
    { name: 'Apollo', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/f00497e3-3051-4946-bf27-f7aac6bd2d4a.png' },
    { name: 'Kaseya', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/0cd737ff-5444-4427-a0a3-a34897787e5c.png' },
    { name: 'YouAttest', src: 'https://vibe.filesafe.space/1782833602434895260/attachments/f00ffc54-2da2-4aea-bef1-0d27ee5c4455.png' },
    { name: 'Primary Logo', src: 'https://cdn.prod.website-files.com/6856e1e5780dec13ef3b7493/68f08e79927c526114395142_Primary%20Logo%20-%20Horizontal%20white_00.webp', srcSet: 'https://cdn.prod.website-files.com/6856e1e5780dec13ef3b7493/68f08e79927c526114395142_Primary%20Logo%20-%20Horizontal%20white_00-p-500.png 500w, https://cdn.prod.website-files.com/6856e1e5780dec13ef3b7493/68f08e79927c526114395142_Primary%20Logo%20-%20Horizontal%20white_00.webp 1318w', sizes: '140px', isWhite: true },
    { name: 'MyPlateMaterials', src: 'https://www.myplatematerials.com/cdn/shop/files/happetite-main-logo.png?v=1779783876', srcSet: 'https://www.myplatematerials.com/cdn/shop/files/happetite-main-logo_small.png?v=1779783876 1x, https://www.myplatematerials.com/cdn/shop/files/happetite-main-logo.png?v=1779783876 2x' },
    { name: 'LED ITALY', src: 'https://leditaly.com/wp-content/uploads/2022/03/LedItaly_restyling_DEF-6-1.png.webp', srcSet: 'https://leditaly.com/wp-content/uploads/yootheme/cache/67/LedItaly_restyling_DEF-6-1-67b2cf1c.webp 200w', sizes: '(min-width: 200px) 200px', isWhite: true },
    { name: 'The Elephant and The Rider', text: 'The Elephant and The Rider' },
  ];
  const LogoItem = () => (
    <>
      {partners.map((p, i) => {
        const text = (p as any).text as string | undefined;
        return (
          <div key={p.name + '-' + i} className="shrink-0 w-32 sm:w-56 h-16 sm:h-24 flex items-center justify-center transition-all duration-500 group-hover/marquee:grayscale group-hover/marquee:opacity-30 hover:grayscale-0! hover:opacity-100! hover:scale-105">
            {text ? <span className="text-center text-white font-['Syne'] font-semibold leading-tight text-[15px] sm:text-[20px] tracking-tight px-1">{text}</span> : (
              <img src={(p as any).src} srcSet={(p as any).srcSet} sizes={(p as any).sizes} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} className="w-full h-full object-contain opacity-100 transition-transform duration-300" loading="lazy" />
            )}
          </div>
        );
      })}
    </>
  );
  return (
    <section className="py-16 relative overflow-hidden bg-transparent border-y border-white/5">
      <div className="absolute inset-0 pointer-events-none z-0" style={{ background: 'linear-gradient(transparent, rgba(7,15,26,0.85))' }} />
      <div className="container mx-auto px-3 sm:px-4 relative z-10 mb-8 sm:mb-12">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">Key Clients</div>
          <h2 className="font-['Syne'] text-2xl sm:text-3xl md:text-5xl font-bold text-white mb-4 sm:mb-6 tracking-tight leading-[1.05]">Trusted by industry leaders<br className="hidden md:block" /><span className="text-white/60"> to deliver excellence.</span></h2>
        </div>
      </div>
      <div className="relative flex overflow-hidden group/marquee py-4 sm:py-8">
        <div className="flex w-max animate-marquee-slow space-x-8 sm:space-x-16 px-4 sm:px-8 items-center shrink-0 group-hover/marquee:[animation-play-state:paused]"><LogoItem /><LogoItem /><LogoItem /></div>
        <div className="flex w-max animate-marquee-slow space-x-8 sm:space-x-16 px-4 sm:px-8 items-center shrink-0 group-hover/marquee:[animation-play-state:paused]" aria-hidden="true"><LogoItem /><LogoItem /><LogoItem /></div>
        <div className="absolute inset-y-0 left-0 w-16 sm:w-40 pointer-events-none z-10" style={{ backgroundImage: 'linear-gradient(to right, #070f1a, transparent)' }} />
        <div className="absolute inset-y-0 right-0 w-16 sm:w-40 pointer-events-none z-10" style={{ backgroundImage: 'linear-gradient(to left, #070f1a, transparent)' }} />
      </div>
    </section>
  );
};

/* ================= About ================= */
const AboutSection = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  // No scroll-reveal: a GSAP ScrollTrigger fade left the section blank after Back from a detail page (revert left opacity 0 and the once-per-visit guard never re-ran it). Sections render visible.
  const values = [
    { icon: Rocket, title: 'Innovation', desc: 'Pushing boundaries with cutting-edge technologies' },
    { icon: Users, title: 'Collaboration', desc: 'Working closely with clients at every step' },
    { icon: Shield, title: 'Quality', desc: 'Delivering excellence in every pixel' },
    { icon: Zap, title: 'Speed', desc: 'Fast turnaround without compromising quality' },
  ];
  return (
    <section id="about" ref={sectionRef} className="relative py-20 lg:py-24 bg-[#3A373E] overflow-hidden min-h-screen flex flex-col justify-center">
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#ff6b35]/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#00d4aa]/5 rounded-full blur-3xl" />
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="about-content">
            <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">About Us</div>
            <h2 className="font-['Syne'] text-4xl md:text-5xl font-bold tracking-tight leading-[1.05] text-white mb-6">We're a Team of <span className="gradient-text">Digital Craftsmen</span></h2>
            <p className="text-white/70 text-base leading-relaxed mb-4">Founded in 2013, THE JIMMY LAB is a digital agency specializing in web development, web design, interactive experiences, animation, and custom digital solutions.</p>
            <p className="text-white/70 text-base leading-relaxed mb-4">One team, end to end, in-house. From first sketch to shipped product, the same people carry your project all the way.</p>
            <p className="text-white/70 text-base leading-relaxed mb-4">Our in-house AI team builds chatbots, agents and automations that work inside your product, not bolted on after it.</p>
            <p className="text-white/70 text-base leading-relaxed mb-4">We help businesses, startups, entrepreneurs, and brands in the USA, UK, Europe and the Gulf turn ideas into modern digital experiences that combine creative design, advanced technology, performance, and usability.</p>
            <p className="text-white/70 text-base leading-relaxed mb-4">Our expertise spans custom website development, full-stack web applications, interactive websites, 2D and 3D animation, product configurators, SaaS platforms, and AI-powered web solutions. Every project is designed around the client's goals, audience, and business requirements.</p>
            <p className="text-white/70 text-base leading-relaxed mb-8">With a focus on creative innovation and technical excellence, we create digital products that look exceptional, work seamlessly, and provide a strong foundation for business growth.</p>
            <a href="/team" className="group flex items-center gap-4 self-start -ml-3 pl-3 pr-5 py-3 rounded-2xl border border-transparent transition-all duration-300 hover:border-[#ff6b35]/40 hover:bg-[#ff6b35]/[0.06]">
              <div className="flex -space-x-3">{[1, 2, 3, 4].map((i) => (<div key={i} className="w-12 h-12 rounded-full bg-gradient-to-br from-[#d4a574] to-[#b88a5e] border-2 border-[#3A373E] flex items-center justify-center text-[#3A373E] font-bold text-sm">{String.fromCharCode(64 + i)}</div>))}</div>
              <div>
                <div className="text-white font-semibold flex items-center gap-2 group-hover:text-[#ff6b35] transition-colors">Meet our team <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" /></div>
                <div className="text-white/60 text-sm">creative professionals, view the operators page</div>
              </div>
            </a>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {values.map((value, i) => (
              <div key={i} className="about-card bg-gradient-to-br from-[#d4a574] to-[#b88a5e] cardboard-cutout shadow-layer-2 rounded-2xl p-6 hover-lift cursor-pointer">
                <div className="w-12 h-12 bg-[#3A373E]/10 rounded-xl flex items-center justify-center mb-4"><value.icon className="w-6 h-6 text-[#3A373E]" /></div>
                <h3 className="font-['Syne'] text-xl font-bold text-[#3A373E] mb-2">{value.title}</h3>
                <p className="text-[#3A373E]/70 text-sm">{value.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ================= Tech Stack Bands ================= */
const CollaborationBandsSection = () => {
  const stacks = [
    { name: 'React', type: 'Frontend' }, { name: 'Next.js', type: 'Framework' }, { name: 'TypeScript', type: 'Language' },
    { name: 'Tailwind CSS', type: 'Styling' }, { name: 'Framer Motion', type: 'Animation' }, { name: 'GSAP', type: 'Animation' },
    { name: 'Node.js', type: 'Backend' }, { name: 'Express', type: 'Backend' }, { name: 'Python', type: 'Language' },
    { name: 'PostgreSQL', type: 'Database' }, { name: 'MongoDB', type: 'Database' }, { name: 'Supabase', type: 'BaaS' },
    { name: 'Firebase', type: 'BaaS' }, { name: 'GraphQL', type: 'API' }, { name: 'REST API', type: 'Architecture' },
    { name: 'WordPress', type: 'CMS' }, { name: 'Shopify', type: 'E-Commerce' }, { name: 'Sanity', type: 'CMS' },
    { name: 'Figma', type: 'Design' }, { name: 'Docker', type: 'DevOps' }, { name: 'AWS', type: 'Cloud' }, { name: 'Vercel', type: 'Deployment' },
    { name: 'Azure', type: 'Cloud' }, { name: 'ASP.NET', type: 'Backend' }, { name: '.NET MVC', type: 'Backend' }, { name: '.NET Core', type: 'Backend' },
    { name: 'Three.js', type: '3D Web' }, { name: 'WebGL', type: '3D Web' }, { name: 'Blender', type: '3D / Motion' },
    { name: 'After Effects', type: 'Motion' }, { name: 'Unity', type: '3D / Games' }, { name: 'MERN Stack', type: 'Full-Stack' },
    { name: 'Webflow', type: 'No-Code' }, { name: 'n8n', type: 'AI Automation' }, { name: 'Zapier', type: 'AI Automation' },
    { name: 'OpenAI', type: 'AI' }, { name: 'ChatGPT', type: 'AI' }, { name: 'LangChain', type: 'AI' }, { name: 'Hugging Face', type: 'AI' },
    { name: 'TensorFlow', type: 'AI' }, { name: 'PyTorch', type: 'AI' },
  ];
  const CollaborationTrack = ({ hidden = false }: { hidden?: boolean }) => (
    <div className="animate-collab-marquee flex shrink-0 items-center justify-around gap-10 min-w-full group-hover/collab:[animation-play-state:paused]" aria-hidden={hidden}>
      {[...stacks, ...stacks].map((stack, index) => (
        <div key={stack.name + '-' + index} className="flex items-center gap-10">
          <div className="flex items-center gap-3 group/client cursor-pointer">
            <span className="font-['Syne'] font-bold text-xl md:text-[26px] text-white/50 group-hover/client:text-white transition-all duration-500 transform group-hover/client:scale-[1.05] whitespace-nowrap tracking-tight">{stack.name}</span>
            <span className="text-[10px] font-mono text-white/60 uppercase tracking-[0.18em] hidden sm:inline group-hover/client:text-[#ff6b35]/80 transition-colors duration-500 px-2.5 py-1 rounded-full border border-white/10 group-hover/client:border-[#ff6b35]/30 bg-white/5 group-hover/client:bg-[#ff6b35]/10">{stack.type}</span>
          </div>
          <span className="text-[#ff6b35]/40 font-mono text-[10px] scale-90" aria-hidden="true">✦</span>
        </div>
      ))}
    </div>
  );
  const bandText = 'THE JIMMY LAB • PUSHING THE LIMITS OF INTERACTION • DIRECT 1-ON-1 COLLABORATION • ';
  return (
    <>
      <section className="bg-[#070f1a] border-y border-white/[0.04] py-12 overflow-hidden relative z-10 select-none">
        <div className="max-w-7xl mx-auto px-4 mb-8" aria-hidden="true">
          <p className="text-xs sm:text-sm font-mono uppercase tracking-[0.24em] text-white/60 text-center font-semibold">Our Tech Stack • Technologies We Master</p>
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/60 text-center mt-2 hidden sm:block">Trusted by modern frameworks & cloud platforms</p>
        </div>
        <div className="w-full flex gap-12 overflow-hidden relative group/collab">
          <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#070f1a] to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#070f1a] to-transparent z-10 pointer-events-none" />
          <div className="flex gap-12 group-hover/collab:[animation-play-state:paused]"><CollaborationTrack /><CollaborationTrack hidden /></div>
        </div>
      </section>
      <section className="py-8 sm:py-10 md:py-16 overflow-hidden relative z-10 bg-[#070f1a] select-none cursor-pointer border-y border-white/[0.04] isolate contain-paint">
        <div className="w-full overflow-hidden md:rotate-[-1.5deg] md:scale-[1.02] md:origin-center">
          <div className="flex w-full overflow-hidden relative max-h-[4.5rem] sm:max-h-none group/band">
            <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#070f1a] to-transparent z-10 pointer-events-none" />
            <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#070f1a] to-transparent z-10 pointer-events-none" />
            <div className="animate-band-marquee flex shrink-0 items-center justify-around gap-8 min-w-full font-['Syne'] font-extrabold uppercase text-[clamp(1.5rem,5vw,5.5rem)] tracking-tighter leading-none py-2 text-white/85 group-hover/band:[animation-play-state:paused]"><span>{bandText}</span></div>
            <div className="animate-band-marquee flex shrink-0 items-center justify-around gap-8 min-w-full font-['Syne'] font-extrabold uppercase text-[clamp(1.5rem,5vw,5.5rem)] tracking-tighter leading-none py-2 text-white/85 group-hover/band:[animation-play-state:paused]" aria-hidden="true"><span>{bandText}</span></div>
          </div>
        </div>
      </section>
    </>
  );
};

/* ================= Services ================= */
const ServicesSection = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [hoveredGroup, setHoveredGroup] = useState<number | null>(null);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);
  const [groupPage, setGroupPage] = useState(0);
  // No scroll-reveal: a GSAP ScrollTrigger fade left the section blank after Back from a detail page (revert left opacity 0 and the once-per-visit guard never re-ran it). Sections render visible.
  const services = serviceData.map((s) => ({ icon: s.icon, title: s.title, desc: s.desc, color: s.color, link: '/services/' + s.slug }));
  const serviceBySlug = (slug: string) => services.find((x) => x.link === '/services/' + slug)!;
  const serviceGroups = [
    { name: 'Development', icon: Code2, color: '#ff6b35', desc: 'Fast, secure websites, web apps and interactive experiences, built to scale from day one.', items: [
      { slug: 'web-development' },
      { slug: 'nextjs-development' },
      { slug: 'react-website-redesign' },
      { slug: 'mobile-development' },
      { slug: 'threejs-3d-websites' },
    ] },
    { name: 'Design', icon: Palette, color: '#00d4aa', desc: 'Interfaces and brands that make products feel premium.', items: [{ slug: 'ui-ux-design' }, { slug: 'logo-design-branding' }, { slug: 'graphic-design-2d-3d' }] },
    { name: 'AI and Automation', icon: Bot, color: '#3b82f6', desc: 'Chatbots, agents and workflows that run your operations.', items: [{ slug: 'ai-solutions' }, { slug: 'ai-chatbot-integration' }, { slug: 'integration-automation' }] },
    { name: 'Growth and Support', icon: Rocket, color: '#ffd700', desc: 'SEO, performance, maintenance and training that keep you growing.', items: [{ slug: 'seo-website-optimization' }, { slug: 'maintenance-support' }, { slug: 'consultation-training' }, { slug: 'website-redesign-migration' }, { slug: 'code-review-technical-audit' }] },
    { name: 'Web Animation', icon: Sparkles, color: '#a855f7', desc: 'Motion that guides, delights and sets your brand apart.', items: [
      { label: 'GSAP Animation', link: '/services/web-animation' },
      { label: 'Lottie Animation', link: '/services/web-animation' },
      { label: 'Micro-Interactions', link: '/services/web-animation' },
      { label: 'Framer Motion & Page Transitions', link: '/services/web-animation' },
      { label: 'SVG Animation', link: '/services/web-animation' },
    ] },
    { name: 'E-Commerce', icon: ShoppingBag, color: '#22c55e', desc: 'Storefronts built to convert, fast, flexible and beautiful at every step.', items: [
      { label: 'Shopify Development', link: '/services/e-commerce' },
      { label: 'Headless Commerce', link: '/services/e-commerce' },
      { label: 'Payments & Subscriptions', link: '/services/e-commerce' },
      { label: 'Conversion Optimization', link: '/services/e-commerce' },
    ] },
  ];
  const GROUPS_PER_PAGE = 6;
  const totalGroupPages = Math.ceil(serviceGroups.length / GROUPS_PER_PAGE);
  const groupPages = Array.from({ length: totalGroupPages }, (_, pg) => serviceGroups.slice(pg * GROUPS_PER_PAGE, pg * GROUPS_PER_PAGE + GROUPS_PER_PAGE));
  const goToGroupPage = (page: number) => { if (page < 0 || page >= totalGroupPages || page === groupPage) return; setHoveredGroup(null); setGroupPage(page); };
  return (
    <section id="services" ref={sectionRef} className="relative py-20 lg:py-24 bg-[#070f1a] overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-[#d4a574]/5 cardboard-cutout rounded-full rotate-12" />
        <div className="absolute bottom-20 right-10 w-48 h-48 bg-[#ff6b35]/5 cardboard-cutout rounded-full -rotate-6" />
      </div>
      <div className="max-w-7xl mx-auto px-6">
        <div className="service-title text-center mb-8">
          <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">Our Services</div>
          <h2 className="font-['Syne'] text-4xl md:text-5xl font-bold tracking-tight leading-[1.05] text-white mb-4">Solutions for Every <span className="gradient-text">Digital Need</span></h2>
          <p className="text-white/60 text-lg max-w-2xl mx-auto">From concept to launch, we provide web development, design, mobile app, e-commerce and SEO services for businesses in the USA, UK, Europe, the Gulf, Australia and Canada that drive results.</p>
        </div>
        <div className="flex items-center justify-end gap-3 mb-6">
          <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-white/50">Page {groupPage + 1} of {totalGroupPages}</span>
          <div className="flex items-center gap-2">
            {Array.from({ length: totalGroupPages }).map((_, d) => (
              <button key={d} type="button" onClick={() => goToGroupPage(d)} aria-label={'Go to group cards page ' + (d + 1)} className="flex h-6 items-center justify-center cursor-pointer" style={{ width: d === groupPage ? 30 : 18 }}><span className="block h-[3px] w-full transition-all duration-300" style={{ background: d === groupPage ? '#ff6b35' : 'rgba(255,255,255,0.25)' }} /></button>
            ))}
          </div>
          <button type="button" onClick={() => goToGroupPage(groupPage - 1)} disabled={groupPage === 0} aria-label="Previous group cards page" className="grid h-11 w-11 place-items-center rounded-[6px] border border-white/20 text-white transition-all hover:border-white hover:bg-white hover:text-[#05070a] disabled:opacity-40 disabled:hover:border-white/20 disabled:hover:bg-transparent disabled:hover:text-white disabled:cursor-not-allowed"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={() => goToGroupPage(groupPage + 1)} disabled={groupPage === totalGroupPages - 1} aria-label="Next group cards page" className="grid h-11 w-11 place-items-center rounded-[6px] border border-white/20 text-white transition-all hover:border-white hover:bg-white hover:text-[#05070a] disabled:opacity-40 disabled:hover:border-white/20 disabled:hover:bg-transparent disabled:hover:text-white disabled:cursor-not-allowed"><ChevronRight className="h-5 w-5" /></button>
        </div>
        <div className="overflow-hidden">
        <div className="flex will-change-transform" style={{ transform: 'translateX(-' + groupPage * 100 + '%)', transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}>
          {groupPages.map((pageGroups, pg) => (
          <div key={pg} className="w-full shrink-0">
        <div className="services-grid grid sm:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6 pt-4">
          {pageGroups.map((group, i) => {
            const globalIndex = pg * GROUPS_PER_PAGE + i;
            const hot = hoveredGroup === globalIndex;
            const firstItem = group.items[0];
            const firstSvc = firstItem.slug ? serviceBySlug(firstItem.slug) : null;
            const firstLink = firstItem.link || firstSvc!.link;
            return (
            <div key={group.name} className="service-group-card relative group block" onMouseEnter={() => setHoveredGroup(globalIndex)} onMouseLeave={() => setHoveredGroup(null)}>
              <div
                className={cn(
                  'relative flex h-full flex-col overflow-hidden rounded-[6px] px-5 py-6 transition-all duration-500 sm:px-6 sm:py-7',
                  hot ? '-translate-y-1' : 'translate-y-0'
                )}
                style={{
                  background: hot ? group.color + '0d' : 'rgba(7, 11, 14, 0.72)',
                  border: '1px solid ' + (hot ? group.color + '66' : 'rgba(255,255,255,0.09)'),
                  boxShadow: hot ? '0 18px 40px -20px ' + group.color + '55' : 'none',
                }}
              >
                <CornerTicks color={hot ? group.color : 'rgba(255,255,255,0.28)'} />
                <div className="flex items-center gap-3.5 mb-4">
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-all duration-500"
                    style={{ border: '1px solid ' + (hot ? group.color + 'aa' : 'rgba(255,255,255,0.16)'), background: hot ? group.color + '14' : 'transparent' }}
                  >
                    <group.icon className="h-5 w-5 transition-transform duration-500 group-hover:scale-110" style={{ color: hot ? group.color : 'rgba(255,255,255,0.92)' }} />
                  </span>
                  <h3 className="text-[20px] font-semibold tracking-[-0.01em] text-white leading-snug">{group.name}</h3>
                </div>
                <p className="text-[13.5px] leading-[1.6] text-white/50 mb-5">{group.desc}</p>
                <ul className="space-y-2.5">
                  {group.items.map((item) => {
                    const svc = item.slug ? serviceBySlug(item.slug) : null;
                    const label = item.label || svc!.title;
                    const link = item.link || svc!.link;
                    return (
                      <li key={label}>
                        <a
                          href={link}
                          onClick={(e) => { e.preventDefault(); navigateTo(link, 'services'); }}
                          onMouseEnter={() => setHoveredLink(group.name + ':' + label)}
                          onMouseLeave={() => setHoveredLink(null)}
                          className="inline-flex items-center gap-2 text-[14px] text-white/80 hover:text-white transition-colors group/link"
                        >
                          <ArrowRight className="w-3.5 h-3.5 transition-colors" style={{ color: hoveredLink === group.name + ':' + label ? group.color : 'rgba(255,255,255,0.4)' }} />
                          {label}
                        </a>
                        {item.children && (
                          <ul className="mt-2.5 ml-[7px] space-y-2.5 border-l border-white/10 pl-4">
                            {item.children.map((child) => {
                              const childSvc = child.slug ? serviceBySlug(child.slug) : null;
                              const label = child.label || childSvc!.title;
                              const link = child.link || childSvc!.link;
                              return (
                                <li key={label}>
                                  <a
                                    href={link}
                                    onClick={(e) => { e.preventDefault(); navigateTo(link, 'services'); }}
                                    onMouseEnter={() => setHoveredLink(group.name + ':' + label)}
                                    onMouseLeave={() => setHoveredLink(null)}
                                    className="inline-flex items-center gap-2 text-[13px] text-white/60 hover:text-white transition-colors group/link"
                                  >
                                    <ArrowRight className="w-3 h-3 transition-colors" style={{ color: hoveredLink === group.name + ':' + label ? group.color : 'rgba(255,255,255,0.3)' }} />
                                    {label}
                                  </a>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <a
                  href={firstLink}
                  onClick={(e) => { e.preventDefault(); navigateTo(firstLink, 'services'); }}
                  className="mt-auto pt-5 inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.2em] transition-colors duration-300"
                  style={{ color: hot ? group.color : 'rgba(255,255,255,0.75)' }}
                >
                  Learn more
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </a>
              </div>
            </div>
            );
          })}
        </div>
          </div>
          ))}
        </div>
        </div>
      </div>
    </section>
  );
};

/* ================= Portfolio ================= */
const PortfolioSection = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  // No scroll-reveal: a GSAP ScrollTrigger fade left the section blank after Back from a detail page (revert left opacity 0 and the once-per-visit guard never re-ran it). Sections render visible.
  return (
    <section id="portfolio" ref={sectionRef} className="relative py-20 lg:py-24 bg-[#3A373E] overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">Our Work</div>
          <h2 className="font-['Syne'] text-4xl md:text-5xl font-bold tracking-tight leading-[1.05] text-white mb-4">Featured <span className="gradient-text">Projects</span></h2>
          <p className="text-white/60 text-lg max-w-2xl mx-auto">Explore our latest work and see how we bring ideas to life.</p>
        </div>
        <div className="portfolio-grid grid md:grid-cols-2 gap-8">
          {[
            { title: 'E-Commerce Platform', cat: 'Web Development', color: '#ff6b35', img: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=500&fit=crop&q=80' },
            { title: 'SaaS Dashboard', cat: 'UI/UX Design', color: '#00d4aa', img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=500&fit=crop&q=80' },
            { title: 'Mobile Banking App', cat: 'Mobile Development', color: '#3b82f6', img: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&h=500&fit=crop&q=80' },
            { title: 'Restaurant Website', cat: 'Web Design', color: '#ffd700', img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&h=500&fit=crop&q=80' },
          ].map((p) => (
            <div key={p.title} onClick={() => navigateTo('/coming-soon', 'portfolio')} className="portfolio-card group relative bg-[#0f1c2e] rounded-2xl overflow-hidden cursor-pointer shadow-[0_12px_40px_rgba(0,0,0,0.45)] border border-white/5 flex flex-col">
              <div className="relative h-[260px] overflow-hidden shrink-0">
                <img alt={p.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" src={p.img} srcSet={unsplashSrcSet(p.img)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" loading="lazy" decoding="async" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0f1c2e] via-[#0f1c2e]/10 to-transparent"></div>
              </div>
              <div className="p-6 flex flex-col flex-1 bg-[#0f1c2e]">
                <div className="inline-flex self-start px-3 py-1 rounded-full text-[11px] font-bold tracking-wide mb-3 border" style={{ backgroundColor: p.color + '15', color: p.color, borderColor: p.color + '20' }}>{p.cat}</div>
                <h3 className="font-['Syne'] text-[22px] font-bold text-white leading-tight">{p.title}</h3>
                <div className="flex items-center gap-1.5 text-white/50 text-[13px] mt-3 group-hover:text-white/80 transition-colors"><span>View Project</span><ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" /></div>
              </div>
              <div className="h-[2px] w-full" style={{ backgroundColor: p.color, opacity: 0.6 }}></div>
            </div>
          ))}
        </div>
        <div className="w-full clear-both text-center mt-12 relative z-20">
          <button type="button" onClick={() => navigateTo('/coming-soon')} className="btn-primary inline-block px-10 py-4 text-sm font-bold tracking-wider cursor-pointer">VIEW ALL PROJECTS</button>
        </div>
      </div>
    </section>
  );
};

/* ================= Our Process ================= */
const OurProcessSection = () => {
  const [active, setActive] = useState(0);
  const phases = [
    { num: '01', label: 'PHASE ONE', name: 'Architect', title: 'Architect.', desc: 'Every project begins with our architecture phase. We take time to understand your current system, challenges, goals, and requirements, then create a detailed blueprint that defines the scope, timeline, priorities, and path forward.' },
    { num: '02', label: 'PHASE TWO', name: 'Build', title: 'Build.', desc: 'We bring the blueprint to life, writing clean, scalable code, crafting refined interfaces, and integrating every system. Weekly demos, staging links, and transparent sprints mean zero surprises, just steady progress.' },
    { num: '03', label: 'PHASE THREE', name: 'Accelerate', title: 'Accelerate.', desc: 'Launch is day one. We stress-test, harden security, optimize Core Web Vitals to 95+, and ship growth loops so your product accelerates from the first click and scales without friction.' },
  ];
  const current = phases[active];
  return (
    <section id="process" className="relative py-20 lg:py-24 bg-[#070f1a] overflow-hidden min-h-screen flex flex-col justify-center" aria-labelledby="approach-heading">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px] opacity-40 pointer-events-none" />
      <div className="absolute top-0 right-1/4 w-[600px] h-[400px] bg-[#ff6b35]/5 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[700px] h-[400px] bg-[#00d4aa]/5 blur-[100px] rounded-full pointer-events-none" />
      <div className="relative z-10">
        <div className="mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-14 mb-10 lg:mb-14">
          <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">Our Process</div>
          <h2 id="approach-heading" className="font-['Syne'] text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.05]">Architect<span className="text-white/60">.</span> Build<span className="text-white/60">.</span> <span className="gradient-text">Accelerate.</span></h2>
          <p className="mt-5 font-['Syne'] text-xl sm:text-2xl font-bold tracking-tight text-white">Plan<span className="text-[#ff6b35]">.</span> Develop<span className="text-[#ff6b35]">.</span> Launch<span className="text-[#ff6b35]">.</span> Maintain<span className="text-[#ff6b35]">.</span></p>
          <p className="mt-4 max-w-2xl text-white/55 text-lg leading-relaxed">A proven three-phase system that takes you from idea to launch, without chaos, delays, or guesswork.</p>
        </div>
        <div className="mx-auto max-w-[1280px] px-6 sm:px-10 lg:px-14 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-8 xl:gap-10">
          <div className="flex flex-col gap-3" role="tablist" aria-label="Approach phases">
            {phases.map((phase, idx) => {
              const isActive = active === idx;
              return (
                <motion.button key={phase.num} type="button" role="tab" layout id={'approach-tab-' + phase.num} aria-selected={isActive} aria-controls={'approach-panel-' + phase.num} tabIndex={isActive ? 0 : -1} onClick={() => setActive(idx)} whileHover={{ scale: isActive ? 1 : 1.015 }} whileTap={{ scale: 0.98 }} transition={{ layout: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } }} className={cn('flex w-full cursor-pointer items-center gap-4 rounded-2xl border px-5 py-5 text-left sm:px-6 sm:py-6 will-change-transform', isActive ? 'bg-white/[0.06] border-[#ff6b35]/30 shadow-[0_8px_32px_rgba(0,0,0,0.3)]' : 'glass hover:bg-white/[0.05] hover:border-white/10')}>
                  <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold transition-colors', 'bg-white/10 text-white border border-white/10')} aria-hidden="true">{phase.num}</span>
                  <span className="min-w-0">
                    <span className={cn('block text-[10px] font-bold uppercase tracking-[0.16em]', isActive ? 'text-white/60' : 'text-white/60')}>{phase.label}</span>
                    <span className={cn('mt-0.5 block text-xl font-extrabold tracking-[-0.02em] sm:text-[1.35rem]', 'text-white')}>{phase.name}</span>
                  </span>
                </motion.button>
              );
            })}
          </div>
          <div className="relative flex min-h-[320px] flex-col overflow-hidden rounded-3xl glass shadow-[0_8px_32px_rgba(0,0,0,0.3)] px-6 py-8 sm:min-h-[360px] sm:px-8 sm:py-10 lg:min-h-[400px] lg:px-10 lg:py-11">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={active} role="tabpanel" id={'approach-panel-' + current.num} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="flex flex-1 flex-col will-change-transform">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/50">{current.label} · {current.num}</p>
                <h3 className="font-['Syne'] mt-3 font-extrabold leading-[1.05] tracking-[-0.03em] text-white [font-size:clamp(2.5rem,6vw,4rem)]">{current.title}</h3>
                <p className="mt-5 max-w-[52ch] text-[17px] leading-[1.65] text-white/70">{current.desc}</p>
                <div className="mt-auto border-t border-white/10 pt-6 sm:pt-8">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="m-0 text-sm text-white/60">{active + 1} of {phases.length} · {current.name}</p>
                    <button type="button" onClick={() => setActive((active + 1) % phases.length)} className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm cursor-pointer" aria-label="Next phase">Next phase <ArrowRight className="w-4 h-4" /></button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ================= Testimonials ================= */
const TestimonialsSection = () => {
  const [active, setActive] = useState(0);
  const testimonials = [
    { name: 'anamichele', role: 'United States - Lottie & Web Animation', initials: 'AN', gradient: 'from-blue-500 to-indigo-500', quote: 'Jimmy was incredible! He is very communicative, alway online to answer any questions. He took the time to make a special guide for me to modify the files on my own. He really went over the top. He is skilled and gets the job done. I could not recommend him more!' },
    { name: 'lazerlogistics', role: 'United States - Full Stack Web Applications', initials: 'LL', gradient: 'from-amber-500 to-red-500', quote: 'Jimmy did an exceptional job on the project, demonstrating professionalism, attention to detail, and exceeding all expectations. His language fluency and proactive communication made working with him a seamless experience. Highly recommended for any software development needs!' },
    { name: 'sergiodellatti', role: 'Italy - Full Stack Web Applications', initials: 'SE', gradient: 'from-emerald-500 to-teal-500', quote: 'Jimmy is a guarantee, you can entrust your projects to him and you will have a professional collaborator at your side.' },
    { name: 'designlust_co', role: 'United Kingdom - Lottie & Web Animation', initials: 'DL', gradient: 'from-rose-500 to-pink-500', quote: 'FANTASTIC communication, super responsive, and great work. Thoroughly recommend. Thanks!!' },
    { name: 'samuel5140', role: 'United States - Full Stack Web Applications', initials: 'SA', gradient: 'from-orange-500 to-amber-500', quote: 'Jimmy was absolutely amazing to work with. Very responsive to my requests and very professional and polite. He did a great job. 10/10 seller.' },
    { name: 'instagram_max', role: 'Germany - Lottie & Web Animation', initials: 'IM', gradient: 'from-violet-500 to-purple-500', quote: 'I have worked with many on fiverr. But I really liked the way jimmy approaches the tasks and always remains solution-oriented, even with problems. The result was perfect as expected but the way to the result was a lot of fun. I am very much looking forward to working with him again.' },
    { name: 'vincentkwan', role: 'Canada - Vector Tracing', initials: 'VK', gradient: 'from-cyan-500 to-blue-500', quote: 'Jimmy was great to work with. I have him a very complex assignment and he was honest about the time it took to as well as the difficulty of work. Communication was fast and the work was done perfectly.' },
    { name: 'lightpress', role: 'United States - Lottie & Web Animation', initials: 'LI', gradient: 'from-teal-500 to-cyan-500', quote: 'Jimmy accomplished something I was not able to figure out on my own, and helped solve a major issue for one of my most important clients. Fast, professional, and easy to work with!' },
  ];
  const next = () => setActive((p) => (p + 1) % testimonials.length);
  const prev = () => setActive((p) => (p - 1 + testimonials.length) % testimonials.length);
  return (
    <section id="testimonials" className="relative py-20 lg:py-24 bg-[#070f1a] overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-[0.35] pointer-events-none" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[600px] bg-[#ff6b35]/[0.04] blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[700px] h-[500px] bg-[#00d4aa]/[0.03] blur-[100px] rounded-full pointer-events-none" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 lg:mb-20">
          <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">Testimonials</div>
          <h2 className="font-['Syne'] text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.05] text-white mb-5">Good Work <span className="gradient-text">Speaks for Itself.</span></h2>
          <p className="max-w-2xl mx-auto text-lg text-white/60 leading-relaxed">Real words from real Fiverr buyers, quoted exactly as written, unedited.</p>
        </div>
        <div className="max-w-4xl mx-auto mb-16">
          <div className="relative p-8 sm:p-12 rounded-3xl glass overflow-hidden">
            <Quote className="w-10 h-10 text-white/10 absolute top-6 left-8 pointer-events-none" />
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.35, ease: 'easeOut' }} className="text-center flex flex-col justify-center min-h-[420px] sm:min-h-[360px] lg:min-h-[320px]">
                <div className="flex justify-center mb-5">{[...Array(5)].map((_, i) => (<Star key={i} className="w-5 h-5 text-amber-400 fill-amber-400" />))}</div>
                <p className="text-lg sm:text-xl text-white leading-relaxed mb-8 max-w-3xl mx-auto">"{testimonials[active].quote}"</p>
                <div className="flex items-center justify-center gap-4">
                  <div className={cn('w-12 h-12 rounded-full bg-gradient-to-br flex items-center justify-center text-white font-bold text-sm shadow-lg', testimonials[active].gradient)}>{testimonials[active].initials}</div>
                  <div className="text-left"><div className="font-semibold text-white">{testimonials[active].name}</div><div className="text-sm text-white/60">{testimonials[active].role}</div></div>
                </div>
              </motion.div>
            </AnimatePresence>
            <div className="flex items-center justify-center gap-3 mt-8">
              <button onClick={prev} className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white transition-all cursor-pointer" aria-label="Previous testimonial"><ChevronLeft className="w-5 h-5" /></button>
              <div className="flex gap-2 items-center">{testimonials.map((_, i) => (<button key={i} onClick={() => setActive(i)} className="flex h-6 w-6 items-center justify-center cursor-pointer" aria-label={'Go to testimonial ' + (i + 1)}><span className={cn('block h-1.5 rounded-full transition-all duration-300', i === active ? 'w-8 bg-[#ff6b35]' : 'w-1.5 bg-white/20')} /></button>))}</div>
              <button onClick={next} className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white transition-all cursor-pointer" aria-label="Next testimonial"><ChevronRight className="w-5 h-5" /></button>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.slice(0, 3).map((t, idx) => (
            <button key={t.name} onClick={() => setActive(idx)} className={cn('testimonial-card text-left p-6 rounded-2xl border transition-all duration-300 cursor-pointer group', active === idx ? 'bg-white/[0.06] border-[#ff6b35]/30 shadow-[0_8px_32px_rgba(0,0,0,0.3)]' : 'glass hover:bg-white/[0.05] hover:border-white/10')}>
              <div className="flex items-center gap-3 mb-4"><div className={cn('w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-white font-bold text-xs shrink-0', t.gradient)}>{t.initials}</div><div className="min-w-0"><div className="text-sm font-semibold text-white truncate">{t.name}</div><div className="text-xs text-white/50 truncate">{t.role}</div></div></div>
              <p className="text-sm text-white/60 leading-relaxed line-clamp-4 group-hover:text-white/80 transition-colors">"{t.quote}"</p>
              <div className="flex gap-0.5 mt-3">{[...Array(5)].map((_, i) => (<Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />))}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ================= FAQ ================= */
const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const faqs = [
    { question: 'What technologies do you use?', answer: 'We specialize in modern web technologies including React, Next.js, TypeScript, Tailwind CSS, Node.js, and various CMS platforms. Our stack is always evolving to incorporate the best tools for each project.' },
    { question: 'How long does a typical project take?', answer: 'Project timelines vary based on complexity. A simple website typically takes 2-4 weeks, while complex web applications can take 2-6 months. We provide detailed timelines during our initial consultation.' },
    { question: 'Do you offer ongoing maintenance?', answer: 'Yes! We offer various maintenance packages including security updates, content updates, performance monitoring, and technical support. We believe in building long-term relationships with our clients.' },
    { question: 'What is your pricing structure?', answer: 'Our website packages start at $1,500 for Basic, $3,500 for Standard, our most popular package, and $8,000 for Premium. Every service also has its own starting price, for example logo design from $150 and AI chatbot integration from $1,200. Larger or custom work is quoted individually after a short consultation, with no hidden fees. See full pricing on our pricing page.' },
    { question: 'Why hire an agency instead of a freelancer?', answer: 'A freelancer gives you one skill. With us you get an in-house team, designers and engineers working side by side, so design, development, SEO and support are covered in one place and your project does not stop if one person is unavailable. You also get a documented handover and ongoing maintenance options after launch.' },
    { question: 'Can you help with existing websites?', answer: 'Absolutely! We offer website redesigns, performance optimization, feature additions, and migration services for existing websites. We can work with most modern web technologies.' },
    { question: 'How do you work with clients in the USA, UK and other countries?', answer: 'We work remotely with businesses in the USA, UK, Europe and the Gulf. Every project gets a staging link from day one, weekly demos, and daily overlap with your working hours, with a one-hour average response time during the project. Calls, reviews and handover all happen online.' },
  ];
  return (
    <section id="faq" className="relative py-20 lg:py-24 bg-[#070f1a] overflow-hidden min-h-screen flex flex-col justify-center">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">FAQ</div>
          <h2 className="font-['Syne'] text-4xl md:text-5xl font-bold tracking-tight leading-[1.05] text-white mb-4">Frequently Asked <span className="gradient-text">Questions</span></h2>
        </div>
        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={i} className="rounded-xl border border-white/10 bg-[#3A373E]/40 backdrop-blur-xl shadow-[8px_8px_0_rgba(0,0,0,0.25)] overflow-hidden">
              <button type="button" onClick={() => setOpenIndex(openIndex === i ? null : i)} className="w-full flex items-center justify-between gap-4 p-6 text-left transition-colors hover:bg-white/[0.02]">
                <span className="font-['Syne'] text-lg font-semibold text-white pr-4">{faq.question}</span>
                <ChevronDown className={cn('w-6 h-6 text-[#ff6b35] transition-transform duration-300 shrink-0', openIndex === i && 'rotate-180')} />
              </button>
              <div className={cn('grid transition-[grid-template-rows,opacity] duration-300 ease-in-out', openIndex === i ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                <div className="overflow-hidden"><p className="px-6 pb-6 text-white/75 leading-relaxed border-t border-white/5 pt-4">{faq.answer}</p></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ================= Journal ================= */
const JournalSection = () => {
  // Newest first: the data file lists posts in the order they were added.
  const articles = [...JOURNAL_POSTS].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const ARTICLES_PER_PAGE = 3;
  const [journalPage, setJournalPage] = useState(0);
  const totalJournalPages = Math.ceil(articles.length / ARTICLES_PER_PAGE);
  const journalPages = Array.from({ length: totalJournalPages }, (_, pg) => articles.slice(pg * ARTICLES_PER_PAGE, pg * ARTICLES_PER_PAGE + ARTICLES_PER_PAGE));
  const goToJournalPage = (page: number) => { if (page < 0 || page >= totalJournalPages || page === journalPage) return; setJournalPage(page); };
  return (
    <section id="journal" className="relative py-20 lg:py-24 bg-[#3A373E] overflow-hidden border-t border-white/5">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-[8%] w-64 h-64 bg-[#d4a574]/5 cardboard-cutout rounded-full rotate-12" />
        <div className="absolute bottom-20 right-[10%] w-48 h-48 bg-[#ff6b35]/5 cardboard-cutout rounded-full -rotate-6" />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8 mb-16">
          <div className="flex flex-col max-w-xl">
            <div className="inline-block px-4 sm:px-6 py-1.5 rounded-full border border-white/30 text-xs sm:text-sm font-semibold text-white mb-4 sm:mb-6 tracking-widest uppercase backdrop-blur-sm bg-white/5">Journal</div>
            <h2 className="font-['Syne'] text-3xl md:text-4xl lg:text-[42px] font-bold leading-[1.05] tracking-tight text-white mb-4">Perspectives on design &amp; <span className="gradient-text">engineering.</span></h2>
            <p className="text-[15px] leading-relaxed text-white/60 max-w-[520px]">Stay updated with our research, notes, and technical findings on frontend performance and interactive motion.</p>
          </div>
          <a href="#journal" onClick={(e) => { e.preventDefault(); goToJournalPage(0); scrollToSectionCentered('journal', 'smooth'); }} className="inline-flex items-center gap-2 text-sm font-semibold tracking-wide text-white/70 hover:text-[#ff6b35] transition-colors duration-300 shrink-0 group">Read All Articles<ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" /></a>
        </div>
        <div className="flex items-center justify-end gap-3 mb-6">
          <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-white/50">Page {journalPage + 1} of {totalJournalPages}</span>
          <div className="flex items-center gap-2">
            {Array.from({ length: totalJournalPages }).map((_, d) => (
              <button key={d} type="button" onClick={() => goToJournalPage(d)} aria-label={'Go to journal page ' + (d + 1)} className="flex h-6 items-center justify-center cursor-pointer" style={{ width: d === journalPage ? 30 : 18 }}><span className="block h-[3px] w-full transition-all duration-300" style={{ background: d === journalPage ? '#ff6b35' : 'rgba(255,255,255,0.25)' }} /></button>
            ))}
          </div>
          <button type="button" onClick={() => goToJournalPage(journalPage - 1)} disabled={journalPage === 0} aria-label="Previous journal page" className="grid h-11 w-11 place-items-center rounded-[6px] border border-white/20 text-white transition-all hover:border-white hover:bg-white hover:text-[#05070a] disabled:opacity-40 disabled:hover:border-white/20 disabled:hover:bg-transparent disabled:hover:text-white disabled:cursor-not-allowed"><ChevronLeft className="h-5 w-5" /></button>
          <button type="button" onClick={() => goToJournalPage(journalPage + 1)} disabled={journalPage === totalJournalPages - 1} aria-label="Next journal page" className="grid h-11 w-11 place-items-center rounded-[6px] border border-white/20 text-white transition-all hover:border-white hover:bg-white hover:text-[#05070a] disabled:opacity-40 disabled:hover:border-white/20 disabled:hover:bg-transparent disabled:hover:text-white disabled:cursor-not-allowed"><ChevronRight className="h-5 w-5" /></button>
        </div>
        <div className="overflow-hidden">
          <div className="flex will-change-transform" style={{ transform: 'translateX(-' + journalPage * 100 + '%)', transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}>
            {journalPages.map((pagePosts, pg) => (
              <div key={pg} className="w-full shrink-0">
                <div className="md:hidden flex flex-col gap-4">
                  {pagePosts.map((post) => (
              <article key={'m-' + post.id} className="group flex flex-col justify-between bg-[#070f1a] cardboard-cutout shadow-layer-2 rounded-2xl p-5 border border-white/10">
                <div>
                  <div className="relative overflow-hidden rounded-xl aspect-[16/10] mb-5 bg-[#3A373E] border border-white/[0.06]">{post.featured && (<span className="absolute top-3 left-3 z-10 text-[9px] font-bold tracking-[0.18em] uppercase bg-[#ff6b35] text-white px-2.5 py-1 rounded-full shadow-md border border-white/10">Featured</span>)}<img src={post.image} srcSet={unsplashSrcSet(post.image)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" alt={post.title} className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105" loading="lazy" decoding="async" /></div>
                  <div className="flex items-center gap-2 mb-4 text-[11px] font-mono"><span className="text-[9px] uppercase tracking-wider text-[#ff6b35] border border-[#ff6b35]/30 bg-[#ff6b35]/10 px-2 py-0.5 rounded-md">{post.category}</span><span className="text-white/20">•</span><span className="text-white/60">{post.date}</span><span className="text-white/20">•</span><span className="text-white/60">{post.read}</span></div>
                  <h3 className="font-['Syne'] text-[18px] font-bold mb-3 leading-snug text-white group-hover:text-[#ff6b35] transition-colors"><a href={'/journal/' + post.id}>{post.title}</a></h3>
                  <p className="text-[13px] text-white/60 leading-relaxed mb-6">{post.excerpt}</p>
                </div>
                <div className="pt-4 border-t border-white/[0.06]"><a href={'/journal/' + post.id} className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff6b35]">Read Post <span aria-hidden="true">→</span></a></div>
              </article>
                  ))}
                </div>
                <div className="hidden md:grid grid-cols-3 gap-6 lg:gap-8">
                  {pagePosts.map((post) => (
            <article key={post.id} className="group flex flex-col justify-between bg-[#070f1a] cardboard-cutout shadow-layer-2 hover:shadow-[12px_12px_0_rgba(0,0,0,0.35),24px_24px_0_rgba(0,0,0,0.22),30px_30px_35px_rgba(0,0,0,0.4)] hover:-translate-y-1.5 rounded-2xl p-5 border border-white/10 hover:border-[#ff6b35]/30 transition-all duration-500">
              <div>
                <div className="relative overflow-hidden rounded-xl aspect-[16/10] mb-5 bg-[#3A373E] border border-white/[0.06]"><div className="absolute inset-0 bg-gradient-to-tr from-[#ff6b35]/15 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 z-10 pointer-events-none" />{post.featured && (<span className="absolute top-3 left-3 z-20 text-[9px] font-bold tracking-[0.18em] uppercase bg-[#ff6b35] text-white px-2.5 py-1 rounded-full shadow-lg border border-white/10">Featured</span>)}<img src={post.image} srcSet={unsplashSrcSet(post.image)} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" alt={post.title} className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105" loading="lazy" decoding="async" /></div>
                <div className="flex items-center gap-2.5 mb-4 text-[11px] font-mono"><span className="text-[9px] uppercase tracking-wider text-[#ff6b35] border border-[#ff6b35]/25 bg-[#ff6b35]/10 px-2 py-0.5 rounded-md group-hover:bg-[#ff6b35] group-hover:text-white transition-colors duration-300">{post.category}</span><span className="text-white/20">•</span><span className="text-white/60">{post.date}</span><span className="text-white/20">•</span><span className="text-white/60">{post.read}</span></div>
                <h3 className="font-['Syne'] text-[20px] font-bold mb-3 leading-snug text-white group-hover:text-[#ff6b35] transition-colors duration-300"><a href={'/journal/' + post.id} className="focus-visible:outline-none">{post.title}</a></h3>
                <p className="text-[13px] text-white/60 leading-relaxed mb-6">{post.excerpt}</p>
              </div>
              <div className="pt-4 border-t border-white/[0.06]"><a href={'/journal/' + post.id} className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ff6b35] group-hover:gap-3 transition-all">Read Post <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span></a></div>
            </article>
          ))}
        </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ================= Connect ================= */
const AvailabilityClock = () => {
  const formatPkt = () => new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date()) + ' PKT';
  const [time, setTime] = useState(formatPkt);
  useEffect(() => {
    const id = window.setInterval(() => setTime(formatPkt()), 30000);
    return () => window.clearInterval(id);
  }, []);
  return <span>{time}</span>;
};

const ConnectSection = () => {
  const [copied, setCopied] = useState(false);
  const [brief, setBrief] = useState('');
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [company, setCompany] = useState('');
  const [projectType, setProjectType] = useState('');
  const [budget, setBudget] = useState('');
  const [timeline, setTimeline] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [inquiryCopied, setInquiryCopied] = useState(false);
  const briefRef = useRef<HTMLTextAreaElement>(null);
  const email = 'thejimmylab@gmail.com';
  // Shown on the site; the mailto link still points at the original Gmail
  // inbox until a real hello@thejimmylab.com mailbox exists.
  const displayEmail = 'hello@thejimmylab.com';
  // Direct-send backend: Formspree form for thejimmylab@gmail.com.
  const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xdeekyqk';
  const copyEmail = () => { navigator.clipboard?.writeText(email); setCopied(true); window.setTimeout(() => setCopied(false), 2000); };

  // Suggestion chips above the "Tell us about the project" box: clicking one
  // drops its starter text into the box (appended on a new line if the box
  // already has text), so the visitor just finishes the sentence.
  const projectSuggestions = [
    '💡 Hey Jimmy, can you help me with...',
    '🕐 Can you provide your hourly rates for...',
  ];
  const insertSuggestion = (suggestion: string) => {
    setBrief((prev) => (prev.trim() ? prev.trimEnd() + '\n' + suggestion : suggestion));
    window.setTimeout(() => {
      briefRef.current?.focus();
      const len = briefRef.current?.value.length ?? 0;
      briefRef.current?.setSelectionRange(len, len);
    }, 50);
  };

  // Emoji picker + attachments, both inside the brief box. Emoji inserts at
  // the cursor; attachments are sent with the form (FormData) when present.
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachError, setAttachError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiList = ['😊', '👍', '👋', '🙏', '🚀', '💡', '🎉', '✅', '🔥', '💼', '📈', '🎨', '💻', '📱', '🌟', '❤️', '👏', '🤝', '💬', '📅', '⏱', '💰', '✨', '👀'];
  const insertEmoji = (emoji: string) => {
    const el = briefRef.current;
    const start = el?.selectionStart ?? brief.length;
    const end = el?.selectionEnd ?? brief.length;
    const next = (brief.slice(0, start) + emoji + brief.slice(end)).slice(0, 2500);
    setBrief(next);
    setShowEmojiPicker(false);
    window.setTimeout(() => {
      el?.focus();
      const pos = Math.min(start + emoji.length, 2500);
      el?.setSelectionRange(pos, pos);
    }, 0);
  };
  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const next = [...attachments];
    let error = '';
    for (const file of Array.from(files)) {
      if (next.length >= 5) { error = 'Maximum 5 files.'; break; }
      if (file.size > 10 * 1024 * 1024) { error = file.name + ' is over 10 MB and was skipped.'; continue; }
      next.push(file);
    }
    setAttachments(next);
    setAttachError(error);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Build the inquiry text once, so submit + copy-to-clipboard stay identical.
  const inquiryText = [
    'Name: ' + name.trim(),
    'Email: ' + senderEmail.trim(),
    'Company / Brand: ' + (company.trim() || 'Not specified'),
    'Project type: ' + (projectType || 'Not specified'),
    'Estimated budget: ' + (budget || 'Not specified'),
    'Timeline: ' + (timeline || 'Not specified'),
    '',
    brief.trim(),
  ].join('\n');

  const submitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError('');
    setSending(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('email', senderEmail.trim());
      formData.append('company', company.trim() || 'Not specified');
      formData.append('_replyto', senderEmail.trim());
      formData.append('_subject', 'Project inquiry' + (projectType ? ': ' + projectType : '') + ' - ' + name.trim());
      formData.append('projectType', projectType || 'Not specified');
      formData.append('budget', budget || 'Not specified');
      formData.append('timeline', timeline || 'Not specified');
      const messageText = attachments.length
        ? inquiryText + '\n\nAttached files: ' + attachments.map((file) => file.name).join(', ')
        : inquiryText;
      formData.append('message', messageText);
      attachments.forEach((file) => formData.append('attachment', file));
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        body: formData,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('Form service rejected the submission');
      setSent(true);
    } catch {
      setSendError('Could not send right now. Please try again, or copy the inquiry below and email it to ' + email + '.');
    } finally {
      setSending(false);
    }
  };

  const copyInquiry = async () => {
    try { await navigator.clipboard?.writeText(inquiryText); } catch { /* clipboard may be blocked */ }
    setInquiryCopied(true);
    window.setTimeout(() => setInquiryCopied(false), 2000);
  };

  // pick up whatever was typed in the hero prompt
  useEffect(() => {
    const apply = (text: string) => {
      if (!text) return;
      setBrief(text);
      window.setTimeout(() => {
        briefRef.current?.focus({ preventScroll: true });
        briefRef.current?.setSelectionRange(text.length, text.length);
      }, 700);
    };
    try {
      const stored = window.sessionStorage.getItem(BRIEF_KEY);
      if (stored) { apply(stored); window.sessionStorage.removeItem(BRIEF_KEY); }
    } catch { /* storage may be blocked */ }
    const onBrief = (e: Event) => apply((e as CustomEvent<string>).detail);
    window.addEventListener('brief', onBrief);
    return () => window.removeEventListener('brief', onBrief);
  }, []);
  return (
    <section id="connect" className="cv-auto relative bg-[#0a0a0a] pt-20 pb-32 lg:pt-24 lg:pb-40 overflow-hidden min-h-screen flex flex-col justify-center">
      <div className="max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-16">
        <div className="inline-flex max-w-full flex-wrap items-center gap-x-7 gap-y-2 rounded-2xl border border-white/20 bg-[#3A373E]/40 backdrop-blur-xl px-5 py-3 mb-10">
            <p className="font-['Syne'] font-bold text-white text-[20px] leading-tight">THE JIMMY LAB</p>
            <p className="font-mono text-[12px] text-white/60 whitespace-nowrap"><span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.7)]" /><span className="text-[#22c55e] font-semibold">Online</span></span><span className="text-white/30 mx-2">|</span><AvailabilityClock /></p>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#3A373E] px-4 py-2 font-mono text-[12px] text-white whitespace-nowrap"><BarChart3 className="w-3.5 h-3.5 text-white/70" /> Average response time: 1 hour</span>
        </div>
        <div className="grid lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] gap-16 lg:gap-20 items-start">
          <div className="flex flex-col">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.28em] text-white mb-5">Contact<span className="block w-10 h-[2px] mt-2" style={{ backgroundColor: '#ff6b35' }} /></p>
            <h2 className="font-['Syne'] font-bold text-white leading-[0.98] tracking-tight text-[clamp(3rem,5.5vw,4.75rem)] uppercase">Let's start<br />something<br /><span className="block whitespace-nowrap" style={{ WebkitTextStroke: '1.5px rgba(255,255,255,0.85)', color: 'transparent' }}>remarkable.<span className="inline-block w-[0.14em] h-[0.14em] rounded-full bg-[#22c55e] ml-[0.08em]" /></span></h2>
            <p className="text-white/60 text-[15px] leading-[1.7] mt-7 max-w-[400px]">Have an idea or a project? Send us an email, hire us on Fiverr, or use the form. One team, end to end. From first sketch to shipped product, the same people carry your project all the way.</p>
            <div className="mt-7 self-start inline-flex items-center gap-2.5 rounded-full border border-[#ff6b35]/30 bg-[#ff6b35]/[0.07] px-4 py-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff6b35] animate-pulse shrink-0" />
              <span className="font-mono text-[12px] text-[#ff6b35] tracking-tight whitespace-nowrap">Accepting projects</span>
            </div>
            <div className="mt-10">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.24em] text-white/60 mb-3.5">Send an email</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <a href={'mailto:' + email} className="btn-ghost" style={{ textTransform: 'none', letterSpacing: '0.05em' }}><Mail className="w-4 h-4" /><span>{displayEmail}</span><ArrowUpRight className="w-4 h-4" /></a>
                <button onClick={copyEmail} className="inline-flex items-center gap-2 rounded-md border border-white/[0.12] bg-white/[0.06] px-3 py-1.5 font-mono text-[11px] text-white/70 hover:text-white hover:border-white/25 hover:bg-white/[0.1] transition-all shrink-0"><Copy className="w-3.5 h-3.5" />{copied ? 'Copied!' : 'Copy Email'}</button>
              </div>
              <div className="mt-3"><a href="https://www.fiverr.com/jimmy3105" target="_blank" rel="noreferrer" className="btn-fiverr"><span>Hire on Fiverr</span><ArrowUpRight className="w-4 h-4" /></a></div>
            </div>
            <div className="w-full mt-12 p-6 rounded-2xl bg-white/5 border border-white/15 relative overflow-hidden group select-none">
              <div className="absolute inset-0 opacity-[0.07] pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
              <div className="absolute right-6 top-6 flex items-center justify-center"><span className="absolute w-6 h-6 rounded-full bg-[#ff6b35]/20 animate-ping"></span><span className="relative w-2.5 h-2.5 rounded-full bg-[#ff6b35] shadow-[0_0_10px_rgba(255,107,53,0.6)]"></span></div>
              <h3 className="relative text-lg font-['Syne'] font-bold text-white mb-2 flex items-center gap-2.5"><Globe className="w-5 h-5 text-[#ff6b35]" /> Working Globally</h3>
              <p className="relative text-xs text-white/70 leading-relaxed font-light">Includes USA, UK, Europe, the Gulf, Australia, Canada, Russia, China and Japan, and more.</p>
            </div>
          </div>
          <div className="connect-card rounded-2xl bg-[#3A373E]/40 backdrop-blur-xl border border-white/[0.08] p-8 sm:p-10">
            <div className="flex items-stretch gap-3 mb-8">
              <span className="w-1 rounded-full shrink-0" style={{ backgroundColor: '#ff6b35' }} />
              <div>
                <h3 className="font-['Syne'] text-[26px] font-bold text-white leading-tight">Send a Project Inquiry</h3>
                <p className="text-white/60 text-[14px] leading-relaxed mt-1.5">Tell us about your project and we'll get back to you shortly.</p>
              </div>
            </div>
            <form className="space-y-6" onSubmit={submitInquiry}>
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-6">
                <div className="flex flex-col"><label className="text-[13.5px] font-semibold text-white mb-2.5">Your Name <span className="text-[#ff5a4e]">*</span></label><div className="relative"><User className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-white/40" /><input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" className="w-full h-[48px] rounded-md bg-[#1a1a1a] border border-white/[0.08] pl-11 pr-4 text-[14px] text-white placeholder-white/25 focus:border-[#ff6b35]/60 focus:outline-none transition-colors" /></div></div>
                <div className="flex flex-col"><label className="text-[13.5px] font-semibold text-white mb-2.5">Your Email <span className="text-[#ff5a4e]">*</span></label><div className="relative"><Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-white/40" /><input type="email" required value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} placeholder="john@example.com" className="w-full h-[48px] rounded-md bg-[#1a1a1a] border border-white/[0.08] pl-11 pr-4 text-[14px] text-white placeholder-white/25 focus:border-[#ff6b35]/60 focus:outline-none transition-colors" /></div></div>
              </div>
              <div className="flex flex-col"><label className="text-[13.5px] font-semibold text-white mb-2.5">Company / Brand</label><div className="relative"><Building className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-white/40" /><input type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Your company or brand name" className="w-full h-[48px] rounded-md bg-[#1a1a1a] border border-white/[0.08] pl-11 pr-4 text-[14px] text-white placeholder-white/25 focus:border-[#ff6b35]/60 focus:outline-none transition-colors" /></div></div>
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-6">
                <div className="flex flex-col"><label className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-white/70 mb-2.5">Project Type</label><div className="relative"><Layers className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-white/40" /><select value={projectType} onChange={(e) => setProjectType(e.target.value)} aria-label="Project Type" style={{ colorScheme: 'dark' }} className="w-full h-[48px] rounded-md bg-[#1a1a1a] border border-white/25 pl-11 pr-10 text-[14px] text-white focus:border-[#ff6b35] focus:outline-none transition-colors appearance-none cursor-pointer"><option value="" disabled>Select a project type</option><option>Animation & Creative Development</option><option>Web Design & UI/UX</option><option>Website Redesign</option><option>Graphic Design</option><option>Logo Design</option><option>Branding & Visual Identity</option><option>Frontend Development</option><option>Backend Development</option><option>Full-Stack Development</option><option>Web Application / SaaS Development</option><option>E-Commerce Development</option><option>3D & Interactive Experiences</option><option>Product Configurators</option><option>Mobile App Development</option><option>Integration & Automation</option><option>SEO & Website Optimization</option><option>Website / Application Upgrade</option><option>Legacy Technology / Stack Migration</option><option>Maintenance & Technical Support</option><option>Code Review & Technical Audit</option><option>1:1 Consultation / Strategy</option><option>1:1 Learning / Training</option><option>Not Sure - Help Me Choose</option><option>Other</option></select><ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-white" /></div></div>
                <div className="flex flex-col"><label className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-white/70 mb-2.5">Estimated Budget</label><div className="relative"><DollarSign className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-white/40" /><select value={budget} onChange={(e) => setBudget(e.target.value)} aria-label="Estimated Budget" style={{ colorScheme: 'dark' }} className="w-full h-[48px] rounded-md bg-[#1a1a1a] border border-white/25 pl-11 pr-10 text-[14px] text-white focus:border-[#ff6b35] focus:outline-none transition-colors appearance-none cursor-pointer"><option value="" disabled>Select a budget range</option><option>Under $1,000</option><option>$1,000–$3,000</option><option>$3,000–$5,000</option><option>$5,000–$10,000</option><option>$10,000–$25,000</option><option>$25,000+</option></select><ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-white" /></div></div>
              </div>
              <div className="flex flex-col"><label className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-white/70 mb-2.5">When do you want to start?</label><div className="relative"><Calendar className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-white/40" /><select value={timeline} onChange={(e) => setTimeline(e.target.value)} aria-label="When do you want to start?" style={{ colorScheme: 'dark' }} className="w-full h-[48px] rounded-md bg-[#1a1a1a] border border-white/25 pl-11 pr-10 text-[14px] text-white focus:border-[#ff6b35] focus:outline-none transition-colors appearance-none cursor-pointer"><option value="" disabled>Select a timeline</option><option>As soon as possible</option><option>Within 1 month</option><option>1–3 months</option><option>3+ months</option><option>Just exploring</option></select><ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-white" /></div></div>
              <div className="flex flex-col"><label className="text-[13.5px] font-semibold text-white mb-2.5">Tell us about the project <span className="text-[#ff5a4e]">*</span></label><div className="relative rounded-md border border-white/[0.08] bg-[#1a1a1a] px-4 py-3.5 focus-within:border-[#ff6b35]/60 transition-colors"><MessageSquare className="pointer-events-none absolute left-4 top-4 w-[18px] h-[18px] text-white/40" /><textarea ref={briefRef} value={brief} onChange={(e) => setBrief(e.target.value)} rows={5} required maxLength={2500} placeholder="Project overview, goals, timelines, etc..." className="w-full bg-transparent border-0 pl-8 pr-0 py-0 text-[14px] text-white placeholder-white/25 focus:outline-none resize-y min-h-[140px] leading-relaxed" /><div className="mt-1.5 text-right font-mono text-[11px] text-white/60">{brief.length} / 2500</div><div className="relative mt-2 pt-2.5 border-t border-white/[0.06] flex items-center gap-2"><button type="button" onClick={() => setShowEmojiPicker((v) => !v)} aria-label="Add emoji" className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[16px] text-white/60 hover:text-white hover:bg-white/10 transition-all">😊</button><button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Attach a file" className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[16px] text-white/60 hover:text-white hover:bg-white/10 transition-all">📎</button><input ref={fileInputRef} type="file" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />{showEmojiPicker && (<div className="absolute bottom-full left-0 mb-2 z-20 grid grid-cols-8 gap-1 rounded-lg border border-white/15 bg-[#3A373E] p-2 shadow-xl">{emojiList.map((emoji) => (<button key={emoji} type="button" onClick={() => insertEmoji(emoji)} className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[18px] hover:bg-white/10 transition-all">{emoji}</button>))}</div>)}</div>{attachments.length > 0 && (<div className="mt-2.5 flex flex-wrap gap-2">{attachments.map((file, i) => (<span key={file.name + i} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[12px] text-white/70">{file.name} ({(file.size / 1024).toFixed(0)} KB)<button type="button" onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))} aria-label={'Remove ' + file.name} className="text-white/50 hover:text-white">×</button></span>))}</div>)}{attachError && (<p className="mt-2 text-[12px] text-[#ff5a4e]">{attachError}</p>)}</div></div>
              <div className="flex flex-wrap gap-2">{projectSuggestions.map((suggestion) => (<button key={suggestion} type="button" onClick={() => insertSuggestion(suggestion)} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[12px] text-white/70 hover:text-white hover:border-[#ff6b35]/60 hover:bg-[#ff6b35]/10 transition-all">{suggestion}</button>))}</div>
              <button type="submit" disabled={sending} className="w-full h-[52px] mt-2 rounded-md bg-white text-[15px] font-semibold text-[#0a0a0a] hover:bg-white/90 transition-all shadow-[0_0_28px_rgba(255,255,255,0.12)] disabled:opacity-60 inline-flex items-center justify-center gap-2"><Send className="w-4 h-4" />{sending ? 'Sending…' : 'Send an Inquiry →'}</button>
              <p className="text-white/60 text-[13px] leading-relaxed flex items-center justify-center gap-2"><Lock className="w-3.5 h-3.5 text-white/50" /> Your information is secure and will never be shared.</p>
              {sent && (
                <div className="rounded-md border border-white/10 bg-white/5 p-4">
                  <p className="text-white text-[14px] font-semibold">Inquiry sent successfully.</p>
                  <p className="text-white/60 text-[13px] leading-relaxed mt-1">Thank you. We will get back within one business day.</p>
                </div>
              )}
              {sendError && (
                <div className="rounded-md border border-white/10 bg-white/5 p-4">
                  <p className="text-white text-[14px] font-semibold">{sendError}</p>
                  <button type="button" onClick={copyInquiry} className="mt-3 inline-flex items-center gap-2 rounded-md border border-white/[0.12] bg-white/[0.06] px-3 py-1.5 font-mono text-[11px] text-white/70 hover:text-white hover:border-white/25 hover:bg-white/[0.1] transition-all"><Copy className="w-3.5 h-3.5" />{inquiryCopied ? 'Copied!' : 'Copy Inquiry'}</button>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

/* ================= Footer ================= */
const Footer = () => (
  <footer className="relative bg-[#070f1a] border-t border-white/10 pt-20 pb-10">
    <div className="max-w-7xl mx-auto px-6">
      <div className="grid md:grid-cols-4 gap-12 mb-16">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-[#ff6b35] rounded-lg shadow-layer-3 flex items-center justify-center"><Code2 className="w-7 h-7 text-white" /></div>
            <span className="font-['Syne'] font-black text-xl tracking-[-0.05em] text-white">THE JIMMY LAB<span className="text-[#ff3c2f]">.</span></span>
          </div>
          <p className="text-[#ff6b35] font-mono text-[11px] font-bold uppercase tracking-[0.22em] mb-5">Digital Experiences. Built Better.</p>
          <p className="text-white/60 leading-relaxed max-w-md mb-6">We design, build, and optimize digital experiences that help businesses, brands, and ideas move forward. Whether you need a new website, a custom web application, an immersive interactive experience, help improving an existing project, technical consulting, or training, we work closely with you to understand your goals and build a solution that fits your needs.</p>
        </div>
        <div>
          <h4 className="font-['Syne'] font-bold text-white mb-6">Quick Links</h4>
          <ul className="space-y-3">
            {[
              { name: 'Home', href: '#home' },
              { name: 'About', href: '#about' },
              { name: 'Services', href: '#services' },
              { name: 'Pricing', href: '/pricing' },
              { name: 'Integrations', href: '/integrations' },
              { name: 'Work', href: '#portfolio' },
              { name: 'Process', href: '#process' },
              { name: 'Reviews', href: '#testimonials' },
              { name: 'FAQ', href: '#faq' },
              { name: 'Team', href: '/team' },
              { name: 'Journal', href: '#journal' },
              { name: 'Contact', href: '#connect' },
            ].map((link) => (
              <li key={link.name}>
                <a href={link.href} className="text-white/60 hover:text-[#ff6b35] transition-colors">{link.name}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="font-['Syne'] font-bold text-white mb-6">Services</h4>
          <ul className="space-y-3">
            {[
              { name: 'Web Design & UI/UX', href: '/services/ui-ux-design' },
              { name: 'Full-Stack Development', href: '/services/web-development' },
              { name: 'Animation & Creative', href: '/services/web-animation' },
              { name: 'E-Commerce', href: '/services/e-commerce' },
              { name: 'Mobile Apps', href: '/services/mobile-development' },
              { name: 'AI Solutions', href: '/services/ai-solutions' },
              { name: 'SEO & Optimization', href: '/services/seo-website-optimization' },
              { name: 'Maintenance & Support', href: '/services/maintenance-support' },
            ].map((service) => (
              <li key={service.name}>
                <a href={service.href} className="text-white/60 hover:text-[#ff6b35] transition-colors">{service.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div id="locations" className="pt-8 border-t border-white/10 mb-8">
        <p className="text-white/60 text-sm leading-relaxed">
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-white/50 mr-3">Where we work</span>
          Serving clients worldwide,{' '}
          {locations.map((l, i) => (
            <span key={l.slug}>
              {i > 0 && <span className="text-white/30"> · </span>}
              <a href={'/locations/' + l.slug} className="text-white/60 hover:text-[#ff6b35] transition-colors">{({ usa: 'USA', uk: 'UK', uae: 'UAE', australia: 'Australia', canada: 'Canada' } as Record<string, string>)[l.slug] || l.slug}</a>
            </span>
          ))}
        </p>
        <p className="text-white/60 text-sm leading-relaxed mt-3">
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-white/50 mr-3">Industries</span>
          {industries.map((t, i) => (
            <span key={t.slug}>
              {i > 0 && <span className="text-white/30"> · </span>}
              <a href={'/industries/' + t.slug} className="text-white/60 hover:text-[#ff6b35] transition-colors">{({ saas: 'SaaS', 'ecommerce-fashion': 'Fashion e-commerce', restaurants: 'Restaurants' } as Record<string, string>)[t.slug] || t.slug}</a>
            </span>
          ))}
        </p>
      </div>
      <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-white/60 text-sm">© {new Date().getFullYear()} THE JIMMY LAB. All rights reserved.</p>
        <div className="flex gap-6 text-sm"><a href="/privacy" className="text-white/60 hover:text-white transition-colors">Privacy Policy</a><a href="/terms" className="text-white/60 hover:text-white transition-colors">Terms of Service</a></div>
      </div>
    </div>
  </footer>
);

const HomePage = () => {
  useEffect(() => {
    homeEntrancesPlayed = true;
  }, []);
  return (
  <div className="min-h-screen relative">
    <div className="liquid-bg" aria-hidden="true" />
    <div className="rule-grid" aria-hidden="true" />
    <div className="relative z-[1]">
      <Navigation />
      <main>
      <HeroSection />
      <ModesSection />
      <PartnersSection />
      <AboutSection />
      <CollaborationBandsSection />
      <ServicesSection />
      <PortfolioSection />
      <OurProcessSection />
      <TestimonialsSection />
      <FAQSection />
      <JournalSection />
      <ConnectSection />
      </main>
      <Footer />
    </div>
  </div>
  );
};

function NotFoundPage() {
  return (
    <main className="min-h-screen bg-[#070f1a] text-white flex flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm tracking-widest text-white/60 mb-4">404 - PAGE NOT FOUND</p>
      <h1 className="text-4xl md:text-6xl font-bold mb-4">This page doesn&apos;t exist.</h1>
      <p className="text-white/60 max-w-md mb-8">The link you followed may be outdated, or the address may have a typo. The home page and all services are still here.</p>
      <button onClick={() => navigateTo('/')} className="px-6 py-3 border border-white/35 hover:bg-white hover:text-black transition-colors font-mono text-sm tracking-wider">BACK TO HOME</button>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
        <a href="#services" className="text-white/60 hover:text-[#ff6b35] transition-colors">Services</a>
        <a href="#journal" className="text-white/60 hover:text-[#ff6b35] transition-colors">Journal</a>
        <a href="#connect" className="text-white/60 hover:text-[#ff6b35] transition-colors">Contact</a>
      </div>
    </main>
  );
}

// Branded loading state for the lazy pages: never a bare black screen while
// a page chunk loads.
const PageFallback = () => (
  <div className="min-h-screen bg-[#05070a] flex items-center justify-center">
    <div className="flex flex-col items-center gap-5">
      <div className="w-16 h-16 bg-[#ff6b35] rounded-xl flex items-center justify-center shadow-layer-3">
        <Code2 className="w-9 h-9 text-white" />
      </div>
      <span className="font-['Syne'] text-3xl md:text-4xl font-black text-white tracking-tight">
        THE JIMMY LAB<span className="text-[#ff3c2f]">.</span>
      </span>
    </div>
  </div>
);

// TEMPORARY diagnostic readout for the Back-centring investigation.
// Shows what the restore logic sees: the section at the current scroll,
// the stored return section, the recorded section, scroll Y and route.
// Remove once the cause is found.
function App() {
  const [route, setRoute] = useState<string>(() => normalizePath(window.location.pathname));
  // Warm the lazy page chunks shortly after mount, so the first click on a
  // service/journal/location card never waits on a cold chunk fetch. A cold
  // chunk once left the screen black for 10+ seconds (the Suspense fallback
  // was a bare dark div) until a reload, and on a fresh tab the first click
  // still took ~2s to settle while a repeat click took ~0.5s. The warm used
  // to wait for requestIdleCallback (up to 2s), so a quick first click was
  // still cold; a 300ms timeout warms the chunks well before the user
  // clicks, and the seven chunks are only ~12 kB each, so they do not
  // contend with the first paint.
  useEffect(() => {
    const warm = () => {
      void import('./pages/ServicePage');
      void import('./pages/JournalPostPage');
      void import('./pages/TeamPage');
      void import('./pages/ComingSoonPage');
      void import('./pages/TopicPage');
      void import('./pages/PrivacyPage');
      void import('./pages/TermsPage');
      void import('./pages/IntegrationsPage');
      void import('./pages/PricingPage');
    };
    const t = window.setTimeout(warm, 300);
    return () => window.clearTimeout(t);
  }, []);
  // Legacy hash URLs (#/services/..., #/team, #/journal/...) shared before
  // real-URL routing: redirect them once to the matching real path.
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#/')) {
      const path = normalizePath('/' + hash.slice(2));
      window.history.replaceState(null, '', path);
      setRoute(path);
    } else if (hash) {
      const section = hash.slice(1);
      if (['home', 'modes', 'about', 'services', 'portfolio', 'process', 'testimonials', 'faq', 'journal', 'connect', 'top', 'locations'].includes(section)) {
        try { window.sessionStorage.setItem('thejimmylab:pendingSection', section); } catch { /* storage may be blocked */ }
        setRoute('/');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Fragment-only navigation (typing/pasting an old hash link, or using
  // back/forward, in a tab where the app is already loaded) does NOT reload
  // the page and does NOT fire popstate - only hashchange. Without this
  // listener, a legacy hash link opened in an already-loaded tab would
  // silently stay on the current page instead of redirecting.
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/')) {
        const path = normalizePath('/' + hash.slice(2));
        window.history.replaceState(null, '', path);
        setRoute(path);
        window.scrollTo(0, 0);
        return;
      }
      if (hash) {
        const section = hash.slice(1);
        if (['home', 'modes', 'about', 'services', 'portfolio', 'process', 'testimonials', 'faq', 'journal', 'connect', 'top', 'locations'].includes(section) && normalizePath(window.location.pathname) !== '/') {
          try { window.sessionStorage.setItem('thejimmylab:pendingSection', section); } catch { /* storage may be blocked */ }
          setRoute('/');
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  // After landing on a page, apply the pending scroll BEFORE the browser
  // paints the new page. An explicit section (nav link from another page,
  // or a legacy hash link) wins; otherwise the Back/forward restore applies
  // - the section the user came from.
  //
  // A return to a section lands CENTRED: the section's heading sits at the
  // vertical centre of the viewport, not at the top under the nav and not
  // at the arbitrary scroll position the user happened to be at (which left
  // the section halfway up or halfway down). The browser Back and the
  // in-page "Back to ..." links both use this same centred landing, so the
  // two ways back agree. (The footer "Where we work" block is the one
  // exception: it is the last thing on the page, so it can only be centred
  // as far as the page allows - it lands at the bottom, fully visible.)
  //
  // This is a layout effect, not a plain effect, on purpose. The old
  // effect ran after paint and waited for layout, so a Back to the footer
  // flashed the hero top for a frame and then jumped down - a visible
  // second movement, now that there is no curtain to hide it. A layout
  // effect runs after the new page's DOM is in place but before paint, so
  // the scroll is set while the page is still invisible (mid-crossfade)
  // and the first paint is already at the target. The home page mounts
  // immediately (not lazy), so its sections are measurable synchronously
  // here. Forward navigations go to the top instantly.
  const pendingRestoreRef = useRef<{ y?: number; section?: string; instant?: boolean } | null>(null);
  const restoreTargetRef = useRef<number | null>(null);
  const restoreSectionRef = useRef<string | null>(null);
  const restoreYRef = useRef<number | null>(null);
  // Saved scroll Y when the layout effect fell back to the exact pixel
  // because the section was not derivable yet; the post-paint effect
  // derives the section from it once the home layout has settled.
  useLayoutEffect(() => {
    // Centring lives in navigation.ts (centerYForSection) so the restore,
    // the nav and the in-page links all land the same way.
    const centerSectionY = centerYForSectionRect;
    let target: number | null = null;
    if (route === '/') {
      let pending: string | null = null;
      try { pending = window.sessionStorage.getItem('thejimmylab:pendingSection'); } catch { /* storage may be blocked */ }
      if (pending) {
        try { window.sessionStorage.removeItem('thejimmylab:pendingSection'); } catch { /* storage may be blocked */ }
        pendingRestoreRef.current = null;
        // Do not scroll here: the home layout is still settling, so a
        // measurement now can be ~1000px off. Record the section and let
        // the post-paint effect centre it once the layout is stable.
        restoreSectionRef.current = pending;
      }
    }
    if (target === null) {
      const restore = pendingRestoreRef.current;
      pendingRestoreRef.current = null;
      if (restore) {
        if (restore.instant) {
          // Forward navigation to a new page: top, instantly. Record
          // 'top' so the post-paint effect re-affirms the top instead of
          // deriving the stale section from getLastHomeSection() and
          // centring it (that is what made the logo land on Services).
          restoreSectionRef.current = 'top';
          scrollToInstant(0);
          target = 0;
        } else if (restore.section) {
          restoreSectionRef.current = restore.section;
        } else if (typeof restore.y === 'number') {
          // Real Back/Forward: centre the section the user came from, so
          // the in-page "Back to ..." link and the browser Back agree.
          // The recorded section (captured when they left home) is the
          // reliable record of where they were; deriving one from the
          // saved pixel landed on the wrong section, so it is only a
          // fallback now. Never fall back to the exact pixel while a
          // section is known: that is what made Back restore the old
          // scroll instead of centring. Record the section and let the
          // post-paint retry centre it from the settled layout.
          const sectionId = getLastHomeSection() ?? sectionAtScrollY(restore.y);
          if (sectionId) {
            restoreSectionRef.current = sectionId;
          } else {
            // Section not derivable yet (home layout not settled): keep
            // the pixel for now but record it, so the post-paint effect
            // can derive the section and centre it once the layout is
            // measurable instead of leaving the exact pixel as the landing.
            restoreYRef.current = restore.y;
            scrollToInstant(restore.y);
            target = restore.y;
          }
        }
      }
    }
    restoreTargetRef.current = target;
  }, [route]);
  // Post-paint: re-centre the restored section from a fresh measurement
  // of the settled layout, once, while the crossfade is still running.
  // The before-paint scroll can land wrong (a title still sliding in, or
  // a restore that fell back to the exact pixel); this corrects it to the
  // centre from where the heading actually is now.
  useEffect(() => {
    const centre = (sectionId: string | null): boolean => {
      if (!sectionId) return false;
      // Native scrollIntoView, the mechanism the nav and in-page Back
      // links use. It measures the layout itself, so it centres even
      // when the app's own measurement is wrong. Verify it landed: if
      // the heading is not centred yet, keep retrying.
      if (!scrollSectionToCenterNative(sectionId)) return false;
      const y = centerYForSectionRect(sectionId);
      if (y === null) return false;
      return Math.abs(window.scrollY - y) <= 4;
    };
    let sectionId = restoreSectionRef.current;
    restoreSectionRef.current = null;
    restoreTargetRef.current = null;
    if (!sectionId && route === '/') {
      try { sectionId = window.sessionStorage.getItem('thejimmylab:pendingSection'); } catch { /* storage may be blocked */ }
      if (sectionId) {
        try { window.sessionStorage.removeItem('thejimmylab:pendingSection'); } catch { /* storage may be blocked */ }
      }
      sectionId = sectionId ?? getLastHomeSection();
    }
    if (!sectionId && route === '/' && restoreYRef.current !== null) {
      // The layout effect fell back to the exact pixel because the
      // section was not derivable yet; derive it now from the saved Y.
      const y = restoreYRef.current;
      restoreYRef.current = null;
      sectionId = sectionAtScrollY(y);
    }
    if (!sectionId && route === '/') {
      // Last resort, and the point of this method: derive the section
      // from where the browser actually landed. Every recording path can
      // come back empty, and then Back restores the exact pixel and
      // nothing corrects it. The settled scroll position itself tells us
      // which section the user was in; centre that. Only when scrolled
      // down (a Back restore), never for a deliberate trip to the top.
      if (window.scrollY > 100) {
        sectionId = sectionAtScrollY(window.scrollY);
      }
    }
    if (!sectionId) return;
    // ONE smooth scroll after the layout settles. The old retry loop
    // scrolled instantly up to 20 times and the watchdog re-centred
    // every 250ms for 10s, so the landing jumped after it arrived.
    // Wait for the exit transition (0.45s, it pushes home ~3500px down
    // while the old page is still in the DOM) and for the fonts, then
    // measure once and glide once smoothly to the target. Nothing
    // corrects after it, so nothing jumps. The floor clamp carries a
    // 100px buffer, so a few pixels of late settle drift is fine.
    const settleMs = 700;
    const go = () => {
      const y = sectionContentTargetY(sectionId);
      if (y === null) return;
      window.scrollTo({ top: y, behavior: 'smooth' });
    };
    const waitForFonts: Promise<void> = (() => {
      try {
        const fonts = (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts;
        if (fonts && fonts.ready) return fonts.ready.then(() => undefined);
      } catch { /* fonts API unavailable */ }
      return Promise.resolve();
    })();
    window.setTimeout(() => {
      void waitForFonts.then(() => {
        window.setTimeout(go, 50);
      });
    }, settleMs);
  }, [route]);
  // Own the scroll position: the browser's automatic restore on back/forward
  // is unreliable in this SPA (it fights the app's own scroll and lands in
  // the wrong place on phones), so the app restores it deliberately.
  useEffect(() => {
    try { window.history.scrollRestoration = 'manual'; } catch { /* unsupported */ }
  }, []);
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const next = normalizePath(window.location.pathname);
      if (next === route) return;
      if (e.isTrusted) {
        // Real Back/Forward: return to the section the user came from,
        // centred, not the top and not the exact old pixel. The recorded
        // section (captured when they left home) is the reliable record;
        // the saved pixel is only a fallback when no section was recorded.
        // The logo is always there for Home - Back means back.
        const key = window.location.pathname + window.location.hash;
        const savedY = getSavedScrollPosition(key);
        const hash = window.location.hash.slice(1);
        // Prefer the section stamped on the home history entry itself
        // (written by navigateTo when leaving home); it survives reloads
        // and is available synchronously here. Fall back to the recorded
        // section, then the hash, then the saved pixel.
        const stateSection = next === '/' ? ((e.state as { returnSection?: string } | null)?.returnSection ?? null) : null;
        const backSection = stateSection ?? (next === '/' ? getLastHomeSection() : null);
        if (backSection) {
          pendingRestoreRef.current = { section: backSection };
        } else if (['home', 'modes', 'about', 'services', 'portfolio', 'process', 'testimonials', 'faq', 'journal', 'connect', 'top', 'locations'].includes(hash)) {
          pendingRestoreRef.current = { section: hash };
        } else if (typeof savedY === 'number') {
          pendingRestoreRef.current = { y: savedY };
        } else {
          pendingRestoreRef.current = { y: 0 };
        }
      } else {
        // Forward navigation (a link click): top of the new page, instantly.
        pendingRestoreRef.current = { y: 0, instant: true };
      }
      // No artificial delay: the route changes at once and the crossfade
      // (AnimatePresence mode="popLayout") plays - old page slides out
      // while the new page slides in, overlapping, no black gap.
      setRoute(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [route]);
  // SPA link handling: plain <a> links to real internal paths, and home
  // section anchors clicked from another page, navigate without a reload.
  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href) return;
      if (href.startsWith('/services/') || href.startsWith('/journal/') || href.startsWith('/locations/') || href.startsWith('/industries/') || href === '/team' || href === '/coming-soon' || href === '/privacy' || href === '/terms' || href === '/integrations' || href === '/') {
        e.preventDefault();
        if (href === '/') {
          // Going home on purpose (logo): the top, not the section left
          // earlier. Clear the stored return section so Back's record
          // does not pull a deliberate home visit down to a section.
          try { window.sessionStorage.removeItem('thejimmylab:pendingSection'); } catch { /* storage may be blocked */ }
        }
        navigateTo(href, sectionOfElement(anchor));
        return;
      }
      if (href.startsWith('#')) {
        const section = href.slice(1);
        if (['home', 'modes', 'about', 'services', 'portfolio', 'process', 'testimonials', 'faq', 'journal', 'connect', 'top', 'locations'].includes(section)) {
          e.preventDefault();
          navigateHomeToSection(section);
        }
      }
    };
    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  }, []);

  const serviceMatch = route.match(/^\/services\/([^/?]+)/);
  const service = serviceMatch ? getServiceBySlug(serviceMatch[1]) : undefined;
  const journalMatch = route.match(/^\/journal\/([^/?]+)/);
  const journalPost = journalMatch ? getJournalPostById(journalMatch[1]) : undefined;
  const locationMatch = route.match(/^\/locations\/([^/?]+)/);
  const location = locationMatch ? getLocationBySlug(locationMatch[1]) : undefined;
  const industryMatch = route.match(/^\/industries\/([^/?]+)/);
  const industry = industryMatch ? getIndustryBySlug(industryMatch[1]) : undefined;
  const topic = location || industry;
  const isTeamPage = /^\/team$/.test(route);
  const isComingSoonPage = route === '/coming-soon';
  const isPrivacyPage = route === '/privacy';
  const isTermsPage = route === '/terms';
  const isIntegrationsPage = route === '/integrations';
  const isPricingPage = route === '/pricing';
  const isNotFound = route !== '/' && !service && !journalPost && !isTeamPage && !location && !industry && !isPrivacyPage && !isTermsPage && !isIntegrationsPage && !isPricingPage;
  // Per-page title + canonical + description + structured data.
  useEffect(() => {
    document.title = service ? (service.seoTitle || service.title + ' Services | THE JIMMY LAB') : journalPost ? journalPost.title + ' | THE JIMMY LAB' : topic ? topic.title + ' | THE JIMMY LAB' : isTeamPage ? 'Our Web Development & Design Team | THE JIMMY LAB' : isComingSoonPage ? 'Coming Soon | THE JIMMY LAB' : isPrivacyPage ? 'Privacy Policy | THE JIMMY LAB' : isTermsPage ? 'Terms of Service | THE JIMMY LAB' : isIntegrationsPage ? 'Integrations | THE JIMMY LAB' : isPricingPage ? 'Website Pricing from $1,500 | THE JIMMY LAB' : isNotFound ? 'Page Not Found | THE JIMMY LAB' : 'THE JIMMY LAB - Web Development & Design Agency';
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', 'https://thejimmylab.vercel.app' + (route === '/' ? '/' : route));
    const description = service ? (service.seoDescription || service.tagline + ' | THE JIMMY LAB - an in-house web development and design studio, serving clients in the USA, UK, Europe and the Gulf.') : journalPost ? journalPost.excerpt : topic ? topic.description : isTeamPage ? 'Meet the team behind THE JIMMY LAB, six operators covering design, engineering, SEO and automation, serving clients in the USA, UK, Europe and the Gulf.' : isComingSoonPage ? 'This section of THE JIMMY LAB is coming soon.' : isPrivacyPage ? 'Privacy Policy for THE JIMMY LAB: what information this website collects and how it is used.' : isTermsPage ? 'Terms of Service for THE JIMMY LAB: the terms for working with the studio and using this website.' : isIntegrationsPage ? 'Integrations by THE JIMMY LAB: CRMs, payments, marketing, AI and the tools your business already runs on, connected to your website and apps.' : isPricingPage ? 'Website pricing from $1,500: Basic, Standard and Premium packages, plus starting prices for logo, AI, e-commerce, animation and monthly care. Larger projects quoted individually.' : isNotFound ? 'This page does not exist on THE JIMMY LAB.' : 'In-house web development and design studio, building websites, web apps and mobile apps for clients in the USA, UK, Europe and the Gulf. Founded in 2013.';
    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (isComingSoonPage) { if (!robotsMeta) { const m = document.createElement('meta'); m.setAttribute('name', 'robots'); m.setAttribute('content', 'noindex'); document.head.appendChild(m); } else robotsMeta.setAttribute('content', 'noindex'); } else if (robotsMeta) robotsMeta.remove();
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', description);
    // Open Graph / Twitter cards must follow the page too - they stayed on
    // the home values on every route before this.
    const pageUrl = 'https://thejimmylab.vercel.app' + (route === '/' ? '/' : route);
    const setMetaContent = (sel: string, value: string) => { const el = document.querySelector(sel); if (el) el.setAttribute('content', value); };
    setMetaContent('meta[property="og:title"]', document.title);
    setMetaContent('meta[property="og:description"]', description);
    setMetaContent('meta[property="og:url"]', pageUrl);
    setMetaContent('meta[name="twitter:title"]', document.title);
    setMetaContent('meta[name="twitter:description"]', description);
    const oldLd = document.getElementById('page-jsonld');
    if (oldLd) oldLd.remove();
    let ld: unknown = null;
    if (service) {
      ld = { '@context': 'https://schema.org', '@graph': [
        { '@type': 'Service', name: service.title, description: service.seoDescription || service.tagline, url: 'https://thejimmylab.vercel.app/services/' + service.slug, areaServed: ['US', 'GB', 'AE', 'AU', 'CA'], provider: { '@type': 'Organization', name: 'THE JIMMY LAB', url: 'https://thejimmylab.vercel.app/' } },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://thejimmylab.vercel.app/' }, { '@type': 'ListItem', position: 2, name: 'Services', item: 'https://thejimmylab.vercel.app/#services' }, { '@type': 'ListItem', position: 3, name: service.title, item: 'https://thejimmylab.vercel.app/services/' + service.slug }] },
        { '@type': 'FAQPage', mainEntity: service.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
      ] };
    } else if (topic) {
      const topicUrl = 'https://thejimmylab.vercel.app/' + (topic.kind === 'location' ? 'locations/' : 'industries/') + topic.slug;
      ld = { '@context': 'https://schema.org', '@graph': [
        { '@type': 'Service', name: topic.title, description: topic.description, url: topicUrl, areaServed: ['US', 'GB', 'AE', 'AU', 'CA'], provider: { '@type': 'Organization', name: 'THE JIMMY LAB', url: 'https://thejimmylab.vercel.app/' } },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://thejimmylab.vercel.app/' }, ...(topic.kind === 'location' ? [{ '@type': 'ListItem', position: 2, name: 'Locations', item: 'https://thejimmylab.vercel.app/#locations' }] : []), { '@type': 'ListItem', position: topic.kind === 'location' ? 3 : 2, name: topic.title, item: topicUrl }] },
        { '@type': 'FAQPage', mainEntity: topic.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
      ] };
    } else if (journalPost) {
      const months: Record<string, string> = { January: '01', February: '02', March: '03', April: '04', May: '05', June: '06', July: '07', August: '08', September: '09', October: '10', November: '11', December: '12' };
      const parts = journalPost.date.replace(',', '').split(' ');
      const iso = parts.length === 3 && months[parts[0]] ? parts[2] + '-' + months[parts[0]] + '-' + parts[1].padStart(2, '0') : undefined;
      ld = { '@context': 'https://schema.org', '@type': 'Article', headline: journalPost.title, description: journalPost.excerpt, image: journalPost.image, url: 'https://thejimmylab.vercel.app/journal/' + journalPost.id, mainEntityOfPage: 'https://thejimmylab.vercel.app/journal/' + journalPost.id, author: { '@type': 'Organization', name: 'THE JIMMY LAB', url: 'https://thejimmylab.vercel.app/' }, publisher: { '@id': 'https://thejimmylab.vercel.app/#organization' }, ...(iso ? { datePublished: iso, dateModified: iso } : {}) };
    } else if (isTeamPage) {
      // Person schema for the team - name and role only. The LinkedIn URLs
      // in the team data look mismatched to the names, so no sameAs until
      // each is verified.
      ld = { '@context': 'https://schema.org', '@graph': team.map((m) => ({ '@type': 'Person', name: m.name, jobTitle: m.role, worksFor: { '@id': 'https://thejimmylab.vercel.app/#organization' } })) };
    } else if (!isTeamPage && !isComingSoonPage && !isNotFound) {
      // Home FAQPage schema - keep in sync with the HomePage faqs array.
      ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
        { '@type': 'Question', name: 'What technologies do you use?', acceptedAnswer: { '@type': 'Answer', text: 'We specialize in modern web technologies including React, Next.js, TypeScript, Tailwind CSS, Node.js, and various CMS platforms. Our stack is always evolving to incorporate the best tools for each project.' } },
        { '@type': 'Question', name: 'How long does a typical project take?', acceptedAnswer: { '@type': 'Answer', text: 'Project timelines vary based on complexity. A simple website typically takes 2-4 weeks, while complex web applications can take 2-6 months. We provide detailed timelines during our initial consultation.' } },
        { '@type': 'Question', name: 'Do you offer ongoing maintenance?', acceptedAnswer: { '@type': 'Answer', text: 'Yes! We offer various maintenance packages including security updates, content updates, performance monitoring, and technical support. We believe in building long-term relationships with our clients.' } },
        { '@type': 'Question', name: 'What is your pricing structure?', acceptedAnswer: { '@type': 'Answer', text: 'We offer both project-based pricing and retainer models. Every project is unique, so we provide custom quotes based on your specific requirements, timeline, and scope of work.' } },
        { '@type': 'Question', name: 'Can you help with existing websites?', acceptedAnswer: { '@type': 'Answer', text: 'Absolutely! We offer website redesigns, performance optimization, feature additions, and migration services for existing websites. We can work with most modern web technologies.' } },
      ] };
    }
    if (ld) {
      const script = document.createElement('script');
      script.id = 'page-jsonld';
      script.type = 'application/ld+json';
      script.text = JSON.stringify(ld);
      document.head.appendChild(script);
    }
  }, [route, service, journalPost, topic, isTeamPage, isComingSoonPage, isPrivacyPage, isTermsPage, isNotFound]);
  // GA4 (optional): set VITE_GA_MEASUREMENT_ID in Vercel env vars to activate.
  // No tracking code ships at all until that ID is set.
  useEffect(() => {
    const id = (import.meta as any).env?.VITE_GA_MEASUREMENT_ID as string | undefined;
    if (!id || document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(s);
    const w = window as any;
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag('js', new Date());
    w.gtag('config', id, { send_page_view: false });
  }, []);
  useEffect(() => {
    const g = (window as any).gtag;
    if (g) g('event', 'page_view', { page_path: route });
  }, [route]);

  const routeKey = service ? 'service-' + service.slug : journalPost ? 'journal-' + journalPost.id : topic ? 'topic-' + topic.kind + '-' + topic.slug : isTeamPage ? 'team' : isPrivacyPage ? 'privacy' : isTermsPage ? 'terms' : isIntegrationsPage ? 'integrations' : isPricingPage ? 'pricing' : isComingSoonPage ? 'comingsoon' : isNotFound ? 'notfound' : 'home';
  return (
    <>
      <ComingSoonToast />
      <Analytics />
      <AnimatePresence mode="popLayout">
        <PageTransition key={routeKey}>
          {service ? <Suspense fallback={<PageFallback />}><ServicePage service={service} /></Suspense> : journalPost ? <Suspense fallback={<PageFallback />}><JournalPostPage post={journalPost} /></Suspense> : topic ? <Suspense fallback={<PageFallback />}><TopicPage topic={topic} /></Suspense> : isTeamPage ? <Suspense fallback={<PageFallback />}><TeamPage /></Suspense> : isPrivacyPage ? <Suspense fallback={<PageFallback />}><PrivacyPage /></Suspense> : isTermsPage ? <Suspense fallback={<PageFallback />}><TermsPage /></Suspense> : isIntegrationsPage ? <Suspense fallback={<PageFallback />}><IntegrationsPage /></Suspense> : isPricingPage ? <Suspense fallback={<PageFallback />}><PricingPage /></Suspense> : isComingSoonPage ? <Suspense fallback={<PageFallback />}><ComingSoonPage /></Suspense> : isNotFound ? <NotFoundPage /> : <HomePage />}
        </PageTransition>
      </AnimatePresence>
    </>
  );
}

export default App;
