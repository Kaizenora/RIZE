"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Check, Moon, Sun } from "lucide-react";
import { RizeMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/components/theme-provider";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const [filterOn, setFilterOn] = useState(true);
  const pageRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".hero-enter",
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.24,
            stagger: 0.05,
            ease: "power3.out",
            clearProps: "transform",
          }
        );

        ScrollTrigger.batch(".st-reveal", {
          start: "top 88%",
          once: true,
          onEnter: (elements) => {
            gsap.fromTo(
              elements,
              { opacity: 0.35, y: 10 },
              {
                opacity: 1,
                y: 0,
                duration: 0.22,
                stagger: { amount: 0.14 },
                ease: "power3.out",
                clearProps: "transform",
              }
            );
          },
        });

        ScrollTrigger.refresh();
      });
      return () => mm.revert();
    },
    { scope: pageRef }
  );

  return (
    <div ref={pageRef} className="min-h-screen bg-bg text-fg">
      {/* Top Nav */}
      <header className="mx-auto flex max-w-[1280px] items-center justify-between px-6 py-5 md:px-10">
        <Link href="/" className="flex items-center gap-1.5">
          <RizeMark />
          <span className="text-[17px] font-semibold tracking-wider">RIZE</span>
        </Link>

        <nav
          aria-label="Landing navigation"
          className="hidden items-center gap-7 text-body text-fg-2 md:flex"
        >
          <a href="#how-it-works" className="hover:text-fg">
            How it works
          </a>
          <a href="#product" className="hover:text-fg">
            Product
          </a>
          <a href="#who-it-is-for" className="hover:text-fg">
            Shops
          </a>
          <a href="#pricing" className="hover:text-fg">
            Pricing
          </a>
          <a href="#questions" className="hover:text-fg">
            Questions
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-pill border border-border bg-surface text-fg-2 hover:text-fg"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            href="/signin"
            className="hidden rounded-pill border border-border bg-surface px-4 py-2 text-small font-medium text-fg hover:bg-surface-2 sm:inline-flex"
          >
            Sign in
          </Link>
          <Link href="/signup">
            <Button size="sm">Start 14-day trial</Button>
          </Link>
        </div>
      </header>

      {/* 1. Hero — Editorial composition with oversized Instrument Serif headline + solid wine block + live Filter on switch */}
      <section className="mx-auto max-w-[1280px] px-6 pt-6 pb-16 md:px-10 md:pt-10 md:pb-24">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between py-4 lg:col-span-7">
            <div>
              <h1 className="hero-enter display-serif text-[48px] text-fg sm:text-[64px] lg:text-[76px]">
                Every counter visit leaves with a clear, honest page.
              </h1>
              <p className="hero-enter mt-5 max-w-[48ch] text-[17px] leading-relaxed text-fg-2">
                Put a QR card next to the billing desk. Your customer taps a star, edits a short draft in their own voice, or sends feedback directly to your desk.
              </p>
              <div className="hero-enter mt-8 flex flex-wrap items-center gap-3">
                <Link href="/signup">
                  <Button size="lg">
                    Start 14-day trial
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link
                  href="/r/demo-counter"
                  className="inline-flex h-12 items-center gap-2 rounded-pill border border-border bg-surface px-5 text-body font-medium text-fg hover:bg-surface-2"
                >
                  Open live sample page
                </Link>
              </div>
            </div>

            <p className="hero-enter mt-10 font-mono text-caption text-muted">
              Laxmi Road, Pune · Live counter QR demo
            </p>
          </div>

          {/* Looping ambient video block carrying the single live switch element */}
          <div className="hero-enter relative flex flex-col justify-between overflow-hidden rounded-sidebar border border-border bg-[#140B0E] p-7 text-white shadow-sidebar lg:col-span-5">
            <video
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            >
              <source src="/videos/hero-counter.mp4" type="video/mp4" />
            </video>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(16,11,13,0.52) 0%, rgba(16,11,13,0.28) 48%, rgba(16,11,13,0.78) 100%)",
              }}
            />
            <div className="relative z-10">
              <p className="text-caption font-medium text-white/80">Counter review</p>
              <p className="mt-3 display-serif text-[32px] leading-[1.1] text-white">
                “Bought a gold chain for my daughter&apos;s wedding. Staff showed many designs without rushing.”
              </p>
              <p className="mt-2 text-small text-white/80">
                Priya Deshmukh · Pune
              </p>
            </div>

            {/* Live "Filter on" switch card */}
            <div className="relative z-10 mt-8 rounded-card border border-border bg-surface/95 p-5 text-fg shadow-card backdrop-blur-md">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 rounded-pill ${
                      filterOn ? "bg-green" : "bg-muted"
                    }`}
                  />
                  <span className="text-[15px] font-semibold">
                    {filterOn ? "Filter on" : "Filter paused"}
                  </span>
                </div>
                <Switch
                  checked={filterOn}
                  onCheckedChange={setFilterOn}
                  aria-label="Toggle counter page state"
                />
              </div>

              {filterOn ? (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface-2 px-3 py-2">
                    <span className="shrink-0 rounded-pill bg-crimson/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-crimson dark:bg-crimson-dark/20 dark:text-crimson-dark">
                      1–3 ★
                    </span>
                    <span className="text-caption font-medium text-fg-2">
                      Backend auto-reply drafted · held in private inbox
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface-2 px-3 py-2">
                    <span className="shrink-0 rounded-pill bg-green/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-green">
                      4–5 ★
                    </span>
                    <span className="text-caption font-medium text-fg-2">
                      Editable draft ready · customer posts on Google
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface-2 px-3 py-2">
                    <span className="shrink-0 rounded-pill bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted">
                      Paused
                    </span>
                    <span className="text-caption font-medium text-fg-2">
                      Counter QR paused · no auto-replies queued
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-surface-2 px-3 py-2">
                    <span className="shrink-0 rounded-pill bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted">
                      Saved
                    </span>
                    <span className="text-caption font-medium text-fg-2">
                      Existing reviews and customer inbox stay safe
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. How it works — Four steps, numbered, hairline dividers, no boxes */}
      <section id="how-it-works" className="mx-auto max-w-[1280px] px-6 py-14 md:px-10">
        <div className="st-reveal">
          <p className="text-caption font-medium text-muted">How it works</p>
          <h2 className="mt-2 text-[28px] font-semibold heading-tight">
            Twenty seconds at the billing desk
          </h2>
        </div>

        <div className="mt-8 divide-y divide-border border-y border-border">
          {[
            {
              n: "01",
              title: "The standee goes down",
              body: "Print the A6 card or place the QR next to your UPI scanner. No app, no hardware.",
            },
            {
              n: "02",
              title: "The customer scans and taps a star",
              body: "Your shop name, street, and five stars load in under a second on 4G.",
            },
            {
              n: "03",
              title: "A draft appears in their own words",
              body: "They tap two keywords from the visit, tweak any word in place, or write directly to your desk.",
            },
            {
              n: "04",
              title: "They post it themselves",
              body: "One tap copies their text and opens your Google review box. Nothing ever posts on their behalf.",
            },
          ].map((step) => (
            <div
              key={step.n}
              className="st-reveal grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-baseline"
            >
              <span className="font-mono text-small text-crimson dark:text-crimson-dark md:col-span-2">
                {step.n}
              </span>
              <h3 className="text-[18px] font-semibold heading-tight md:col-span-4">
                {step.title}
              </h3>
              <p className="text-body text-fg-2 md:col-span-6">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. The product — Real captured screenshots, cropped & overlapping, zero drawn device frames */}
      <section id="product" className="product-showcase mx-auto max-w-[1280px] px-6 py-14 md:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="st-reveal lg:col-span-4">
            <p className="text-caption font-medium text-muted">The product</p>
            <h2 className="mt-2 text-[28px] font-semibold heading-tight">
              One desk for scans, suggested replies, and customer messages
            </h2>

            <div className="mt-6 space-y-5">
              {[
                {
                  t: "Suggested reply ready in your voice",
                  d: "Trained on your shop notes and language — English, Hindi, Marathi, or Hinglish.",
                },
                {
                  t: "One-click customer message inbox",
                  d: "See unread messages first, call back if they left a number, and keep an internal note.",
                },
                {
                  t: "Real scan outcomes, not vanity graphs",
                  d: "Know how many scans became copied drafts and how many stopped at the stars.",
                },
              ].map((item) => (
                <div
                  key={item.t}
                  className="border-l-2 border-crimson pl-4 dark:border-crimson-dark"
                >
                  <p className="text-body font-semibold">{item.t}</p>
                  <p className="mt-0.5 text-small text-fg-2">{item.d}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Real screenshots overlapping composition — crisp 2x native ratios without subpixel blur */}
          <div className="st-reveal relative lg:col-span-8">
            <div className="relative pb-8 sm:pr-6">
              <div className="overflow-hidden rounded-card border border-border bg-surface shadow-floating">
                <img
                  src="/screenshots/dashboard-overview.png"
                  alt="RIZE owner overview showing counter KPIs and star distribution"
                  width={1080}
                  height={680}
                  className="h-auto w-full object-cover"
                />
              </div>

              <div className="mt-4 overflow-hidden rounded-card border border-border bg-surface shadow-floating sm:mt-0 sm:w-[76%] sm:ml-auto sm:-mt-20 sm:relative sm:z-10">
                <img
                  src="/screenshots/dashboard-reviews.png"
                  alt="RIZE reviews screen with customer messages and suggested replies"
                  width={920}
                  height={540}
                  className="h-auto w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Who it is for — Three shop types */}
      <section id="who-it-is-for" className="mx-auto max-w-[1280px] px-6 py-14 md:px-10">
        <div className="st-reveal">
          <p className="text-caption font-medium text-muted">Who it is for</p>
          <h2 className="mt-2 text-[28px] font-semibold heading-tight">
            Built for high-street counters, not software teams
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              type: "Jewellery",
              shop: "Showroom & jewellery counters",
              street: "High-street retail",
              quote:
                "“Customers rarely know what to write after buying. Now they tap two chips while we pack the box.”",
            },
            {
              type: "Salon",
              shop: "Salons, studios & clinics",
              street: "Appointment desks",
              quote:
                "“If a client had a long wait, I see it the same afternoon with their note and optional callback number.”",
            },
            {
              type: "Mithai and dining",
              shop: "Sweet shops & restaurants",
              street: "Billing counters",
              quote:
                "“Over 1,200 scans in a month. No staff login needed at the counter, just one A6 card.”",
            },
          ].map((card) => (
            <div
              key={card.shop}
              className="st-reveal flex flex-col justify-between rounded-card border border-border bg-surface p-6 shadow-card"
            >
              <div>
                <span className="text-caption font-semibold text-crimson dark:text-crimson-dark">
                  {card.type}
                </span>
                <h3 className="mt-3 text-[19px] font-semibold heading-tight">
                  {card.shop}
                </h3>
                <p className="text-small text-muted">{card.street}</p>
                <p className="mt-4 text-body text-fg-2">{card.quote}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Proof & 6. Setup (4 minutes) with real QR & customer screenshots */}
      <section className="mx-auto max-w-[1280px] px-6 py-14 md:px-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="st-reveal flex flex-col justify-between rounded-card border border-border bg-surface p-7 shadow-card lg:col-span-5">
            <div>
              <p className="text-caption font-medium text-muted">From pilot shops</p>
              <div className="mt-6 grid grid-cols-3 gap-4 border-b border-border pb-6">
                <div>
                  <p className="text-[28px] font-semibold tabular-nums">8</p>
                  <p className="text-caption text-muted">Active shops</p>
                </div>
                <div>
                  <p className="text-[28px] font-semibold tabular-nums">2,608</p>
                  <p className="text-caption text-muted">Drafts this month</p>
                </div>
                <div>
                  <p className="text-[28px] font-semibold tabular-nums">1.4s</p>
                  <p className="text-caption text-muted">Median load</p>
                </div>
              </div>
              <blockquote className="mt-6">
                <p className="display-serif text-[26px] leading-[1.15] text-fg">
                  “Thirty seconds at the billing desk. No one asks how to spell the shop name anymore.”
                </p>
                <footer className="mt-3 text-small text-fg-2">
                  Alex · Showroom owner, Pune
                </footer>
              </blockquote>
            </div>

            <div className="mt-6 flex items-center gap-4 border-t border-border pt-5">
              <img
                src="/screenshots/customer-mobile.png"
                alt="Mobile customer rating screen"
                width={375}
                height={760}
                className="h-44 w-auto rounded-[14px] border border-border object-cover shadow-card"
              />
              <div>
                <p className="text-small font-semibold">Mobile counter page</p>
                <p className="mt-1 text-caption text-fg-2">
                  No app download, no account, server-rendered for mid-range phones on 4G.
                </p>
              </div>
            </div>
          </div>

          <div className="st-reveal rounded-card border border-border bg-surface p-7 shadow-card lg:col-span-7">
            <p className="text-caption font-medium text-muted">
              Setup · Four minutes, no sales call
            </p>
            <h2 className="mt-2 text-[24px] font-semibold heading-tight">
              From landing page to a printed counter QR
            </h2>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                { step: "01", title: "Account", time: "40 sec", desc: "Name, email, password." },
                { step: "02", title: "Business", time: "2 min", desc: "Shop name, what you sell, address." },
                { step: "03", title: "Google link", time: "1 min", desc: "Paste Maps link, verify the place." },
                { step: "04", title: "QR code", time: "20 sec", desc: "Download PNG or A6 print card." },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-control border border-border bg-surface-2 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-caption text-crimson dark:text-crimson-dark">
                      {s.step}
                    </span>
                    <span className="font-mono text-caption text-muted">{s.time}</span>
                  </div>
                  <p className="mt-2 text-body font-semibold">{s.title}</p>
                  <p className="mt-0.5 text-small text-fg-2">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 overflow-hidden rounded-control border border-border">
              <img
                src="/screenshots/dashboard-qr.png"
                alt="RIZE counter QR and A6 print card screen"
                width={1020}
                height={560}
                className="h-64 w-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Pricing */}
      <section id="pricing" className="mx-auto max-w-[1280px] px-6 py-14 md:px-10">
        <div className="st-reveal">
          <p className="text-caption font-medium text-muted">Pricing</p>
          <h2 className="mt-2 text-[28px] font-semibold heading-tight">
            14 days free. Then one straightforward plan
          </h2>
          <p className="mt-1 text-body text-fg-2">
            Prices in rupees, exclusive of GST. No credit card needed for the trial.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              name: "Monthly",
              price: "₹300",
              unit: "per month",
              note: "Cancel whenever. Good for trying the counter for a month.",
              features: ["1 shop", "Unlimited QR scans", "AI drafts and suggested replies"],
              featured: false,
            },
            {
              name: "Yearly",
              price: "₹3,000",
              unit: "per year",
              note: "Two months free. Most shops pick this after the trial.",
              features: [
                "1 shop",
                "Unlimited QR scans",
                "AI drafts and suggested replies",
                "A6 print card set",
              ],
              featured: true,
            },
            {
              name: "Multi-outlet",
              price: "₹200",
              unit: "per shop / month",
              note: "For 3 or more outlets, billed together on one invoice.",
              features: [
                "3 shops or more",
                "Shared reply tone",
                "One invoice",
                "Priority support",
              ],
              featured: false,
            },
          ].map((p) => (
            <div
              key={p.name}
              className={`st-reveal flex flex-col justify-between rounded-card border p-6 shadow-card ${
                p.featured
                  ? "border-crimson bg-surface dark:border-crimson-dark"
                  : "border-border bg-surface"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[16px] font-semibold">{p.name}</span>
                  {p.featured && (
                    <span className="rounded-pill bg-gold/25 px-2.5 py-0.5 text-caption font-medium text-ink dark:text-gold">
                      Best for one shop
                    </span>
                  )}
                </div>
                <p className="mt-4 text-[32px] font-semibold tabular-nums">
                  {p.price}{" "}
                  <span className="text-small font-normal text-muted">{p.unit}</span>
                </p>
                <p className="mt-2 text-small text-fg-2">{p.note}</p>
                <ul className="mt-5 space-y-2 border-t border-border pt-4 text-small text-fg-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-green" aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/signup" className="mt-6 block">
                <Button
                  variant={p.featured ? "primary" : "outline"}
                  className="w-full"
                >
                  Start 14-day trial
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Questions */}
      <section id="questions" className="mx-auto max-w-[1280px] px-6 py-14 md:px-10">
        <div className="st-reveal">
          <p className="text-caption font-medium text-muted">Questions</p>
          <h2 className="mt-2 text-[28px] font-semibold heading-tight">
            What shop owners ask before putting the card down
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {[
            {
              q: "Will Google remove reviews written after scanning?",
              a: "Customers post from their own phone and their own Google account, and every word on the draft screen is editable. We never post or submit on a customer's behalf.",
            },
            {
              q: "Does the customer have to install an app or sign in?",
              a: "No. Their phone camera opens a fast web page directly in Chrome or Safari.",
            },
            {
              q: "What happens when someone writes something bad?",
              a: "It lands straight in your Feedback inbox with an unread badge, their tags, and an optional phone number so you can call them back.",
            },
            {
              q: "Can I set the tone and language of the drafts?",
              a: "Yes. Choose Friendly, Formal, or Casual across English, Hindi, Marathi, or Hinglish, plus notes about your shop.",
            },
            {
              q: "How do I get the QR standee or print card?",
              a: "Download a 1024 px PNG or an A6 300 dpi PDF in light or dark directly from your dashboard after step 4.",
            },
            {
              q: "What happens if my plan expires?",
              a: "All your reviews, scans, and customer messages stay safe. Only new scans pause until you renew.",
            },
          ].map((item) => (
            <div
              key={item.q}
              className="st-reveal rounded-card border border-border bg-surface p-6 shadow-card"
            >
              <h3 className="text-[16px] font-semibold">{item.q}</h3>
              <p className="mt-2 text-body text-fg-2">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Closing call */}
      <section className="mx-auto max-w-[1280px] px-6 py-14 md:px-10">
        <div className="st-reveal rounded-sidebar border border-border bg-surface p-8 shadow-card md:p-12">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="display-serif text-[36px] text-fg md:text-[44px]">
                Put the QR on your counter today.
              </h2>
              <p className="mt-2 text-body text-fg-2">
                Four minutes to set up · No app for the customer · Cancel anytime
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup">
                <Button size="lg">Start 14-day trial</Button>
              </Link>
              <Link href="/signin">
                <Button variant="outline" size="lg">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-[1280px] px-6 py-12 md:px-10">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            <div>
              <p className="text-caption font-semibold text-muted">Product</p>
              <ul className="mt-3 space-y-2 text-small text-fg-2">
                <li>
                  <a href="#how-it-works" className="hover:text-fg">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-fg">
                    Pricing
                  </a>
                </li>
                <li>
                  <Link href="/r/demo-counter" className="hover:text-fg">
                    Live demo counter
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-caption font-semibold text-muted">Shop types</p>
              <ul className="mt-3 space-y-2 text-small text-fg-2">
                <li>Jewellery showrooms</li>
                <li>Salons and clinics</li>
                <li>Restaurants and mithai</li>
              </ul>
            </div>
            <div>
              <p className="text-caption font-semibold text-muted">Company</p>
              <ul className="mt-3 space-y-2 text-small text-fg-2">
                <li>RIZE Software, Pune</li>
                <li>support@rize.app</li>
                <li>Mon–Sat, 10 am–7 pm IST</li>
              </ul>
            </div>
            <div>
              <p className="text-caption font-semibold text-muted">Legal</p>
              <ul className="mt-3 space-y-2 text-small text-fg-2">
                <li>
                  <Link href="/signin" className="hover:text-fg">
                    Owner sign in
                  </Link>
                </li>
                <li>
                  <Link href="/admin/login" className="hover:text-fg">
                    Admin console
                  </Link>
                </li>
                <li>GSTIN 27AABCR9482R1Z8</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-border pt-6 text-caption text-muted space-y-1.5">
            <p>
              RIZE is independent and not affiliated with Google. Google and Google Reviews are trademarks of Google LLC.
            </p>
            <p>
              Reviews are written and posted by customers from their own accounts. RIZE never writes, edits or publishes a review on a customer&apos;s behalf. Prices in rupees, exclusive of GST.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
