import { useEffect } from "react";
import { ArrowLeft, ArrowRight, Check, Code2 } from "lucide-react";
import { services } from "../data/services";

/**
 * Pricing - three packages, Basic / Standard / Premium, each with a
 * starting price. Anything above a package, or with custom scope, is
 * quoted individually. The strip below holds the starting prices for
 * the services that sit outside the three website packages.
 */
const tiers: {
  name: string;
  price: string;
  blurb: string;
  features: string[];
  popular?: boolean;
}[] = [
  {
    name: "Basic",
    price: "$1,500",
    blurb: "A sharp landing page or small business website, live fast.",
    features: [
      "Up to 5 pages",
      "Mobile responsive design",
      "Contact form",
      "Basic on-page SEO",
      "Delivered in 2 weeks",
    ],
  },
  {
    name: "Standard",
    price: "$3,500",
    blurb: "A full business website your team can update themselves.",
    features: [
      "Up to 15 pages",
      "Content management (CMS)",
      "On-page SEO and analytics",
      "Third-party integrations",
      "Training on handover",
      "Delivered in 3 to 4 weeks",
    ],
    popular: true,
  },
  {
    name: "Premium",
    price: "$8,000",
    blurb: "An e-commerce store or custom web app, built to scale.",
    features: [
      "Unlimited pages and custom features",
      "E-commerce or custom web app",
      "Advanced SEO and performance",
      "AI chatbot or automation included",
      "Priority support for 30 days",
      "Delivered in 6 to 8 weeks",
    ],
  },
];

const otherServices: { name: string; price: string }[] = [
  { name: "Logo & Branding", price: "from $150" },
  { name: "E-Commerce", price: "from $2,000" },
  { name: "AI & Automation", price: "from $800" },
  { name: "Animation & Motion", price: "from $400" },
  { name: "Monthly Care & SEO", price: "from $99/month" },
  { name: "1:1 Consultation & Training", price: "from $75/hour" },
];

export default function PricingPage() {
  // Jump to one service's row when a service page links here with an anchor
  // (for example /pricing#pricing-logo-design-branding).
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }, []);

  return (
    <div className="min-h-screen bg-[#05070a] text-white">
      <div className="rule-grid" aria-hidden="true" />
      {/* ---------- header ---------- */}
      <header className="sticky top-0 z-50 bg-[#05070a]/85 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-[#ff6b35] rounded-lg shadow-layer-3 flex items-center justify-center group-hover:rotate-12 transition-transform">
              <Code2 className="w-6 h-6 text-white" />
            </div>
            <span className="font-['Syne'] font-black text-lg tracking-tight text-white">
              THE JIMMY LAB<span className="text-[#ff3c2f]">.</span>
            </span>
          </a>
          <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-white/70 hover:text-[#ff6b35] transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </a>
        </div>
      </header>
      <main>
        <section className="relative py-20 md:py-24 overflow-hidden border-b-2 border-[#ff6b35]/30">
          <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-white/50 mb-4">Pricing</p>
            <h1 className="font-['Syne'] text-4xl md:text-5xl font-bold tracking-tight leading-[1.05] text-white mb-6">Simple pricing, no surprises.</h1>
            <p className="text-white/70 text-base leading-relaxed max-w-2xl mx-auto">Three packages, each with a starting price. Pick the one that fits, and we quote the exact price for your scope before any work starts. Anything bigger or custom is quoted individually.</p>
          </div>
        </section>
        <section className="py-16">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid md:grid-cols-3 gap-6">
              {tiers.map((tier) => (
                <div
                  key={tier.name}
                  className={
                    "rounded-3xl border p-8 flex flex-col " +
                    (tier.popular
                      ? "border-[#ff6b35] bg-[#ff6b35]/[0.08] shadow-[0_0_40px_rgba(255,107,53,0.18)]"
                      : "border-white/10 bg-white/[0.04]")
                  }
                >
                  {tier.popular && (
                    <span className="self-start text-[10px] font-bold tracking-[0.18em] uppercase bg-[#ff6b35] text-white px-3 py-1 rounded-full mb-5">Most popular</span>
                  )}
                  <h2 className="font-['Syne'] text-2xl font-bold text-white mb-1">{tier.name}</h2>
                  <p className="text-white/60 leading-relaxed text-sm mb-6">{tier.blurb}</p>
                  <p className="mb-6">
                    <span className="text-sm text-white/50">Starting from</span>
                    <span className="block font-['Syne'] text-4xl font-bold text-white mt-1">{tier.price}</span>
                  </p>
                  <ul className="space-y-3 mb-8">
                    {tier.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm text-white/75 leading-relaxed">
                        <Check className="w-4 h-4 mt-0.5 shrink-0 text-[#ff6b35]" /> {feature}
                      </li>
                    ))}
                  </ul>
                  <a href="/#connect" className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold mt-auto">
                    Start with {tier.name} <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
            <div className="mt-14">
              <h2 className="font-['Syne'] text-2xl font-bold text-white mb-2 text-center">Other services</h2>
              <p className="text-white/60 leading-relaxed mb-8 text-center max-w-xl mx-auto">Starting prices for the work that sits outside the three website packages.</p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {otherServices.map((service) => (
                  <div key={service.name} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 flex items-center justify-between gap-4">
                    <span className="font-semibold text-white">{service.name}</span>
                    <span className="text-sm text-white/70 whitespace-nowrap">{service.price}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-14">
              <h2 className="font-['Syne'] text-2xl font-bold text-white mb-2 text-center">Pricing by service</h2>
              <p className="text-white/60 leading-relaxed mb-8 text-center max-w-xl mx-auto">Every service, with its own Basic, Standard and Premium starting prices. Larger or custom work is quoted individually.</p>
              <div className="rounded-2xl border border-white/10 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[640px]">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.04]">
                        <th className="px-5 py-4 font-semibold text-white">Service</th>
                        <th className="px-5 py-4 font-semibold text-white">Basic</th>
                        <th className="px-5 py-4 font-semibold text-white">Standard</th>
                        <th className="px-5 py-4 font-semibold text-white">Premium</th>
                      </tr>
                    </thead>
                    <tbody>
                      {services.map((service) => (
                        <tr key={service.slug} id={`pricing-${service.slug}`} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03] transition-colors scroll-mt-24">
                          <td className="px-5 py-4">
                            <a href={`/services/${service.slug}`} className="font-semibold text-white hover:text-[#ff6b35] transition-colors">{service.title}</a>
                          </td>
                          <td className="px-5 py-4 text-white/70 whitespace-nowrap">{service.tiers?.[0] ? `from ${service.tiers[0].price}` : "Custom quote"}</td>
                          <td className="px-5 py-4 text-white/70 whitespace-nowrap">{service.tiers?.[1] ? `from ${service.tiers[1].price}` : "Custom quote"}</td>
                          <td className="px-5 py-4 text-white/70 whitespace-nowrap">{service.tiers?.[2] ? `from ${service.tiers[2].price}` : "Custom quote"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="rounded-3xl glass p-8 sm:p-10 text-center mt-14">
              <h2 className="font-['Syne'] text-2xl font-bold text-white mb-3">Need something bigger or custom?</h2>
              <p className="text-white/60 leading-relaxed mb-6 max-w-xl mx-auto">Larger platforms, custom scope and ongoing work are quoted individually. Tell us what you are building and we will give you an exact price before any work starts.</p>
              <a href="/#connect" className="btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold">
                Get a custom quote <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
