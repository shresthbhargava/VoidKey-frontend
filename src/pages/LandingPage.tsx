import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useInView } from '../hooks/useInView';
import { Reveal } from '../components/landing/Reveal';
import { LiveInbox } from '../components/landing/LiveInbox';
import { RulesDemo } from '../components/landing/RulesDemo';
import { SearchDemo } from '../components/landing/SearchDemo';
import { ComparePlayground } from '../components/landing/ComparePlayground';

const STEPS = [
  {
    n: '01',
    title: 'Build the form',
    text: 'Add questions and show-if rules, so follow-ups appear only for the people they apply to.',
  },
  {
    n: '02',
    title: 'Share one link',
    text: 'Anyone can answer from a phone or laptop. No account needed to fill it in.',
  },
  {
    n: '03',
    title: 'Review what got flagged',
    text: 'Near-duplicate and junk answers wait side by side for a yes or no. Your choices tune the checker.',
  },
];

const StepsRow: React.FC = () => {
  const { ref, inView } = useInView<HTMLOListElement>();
  return (
    <ol ref={ref} className={`relative grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 ${inView ? 'is-visible' : ''}`}>
      <span
        aria-hidden="true"
        className="draw-line hidden md:block absolute left-0 right-0 top-[27px] h-px bg-[#CFD8E3]"
      />
      {STEPS.map((s, i) => (
        <Reveal as="li" key={s.n} delay={i * 140} className="relative">
          <span className="relative inline-block bg-canvas pr-4 font-display text-[44px] leading-none text-[#CC4A33]">
            {s.n}
          </span>
          <h3 className="mt-4 text-[17px] font-semibold text-[#101B2A]">{s.title}</h3>
          <p className="mt-1.5 text-[14px] text-[#52525B] leading-relaxed max-w-[34ch]">{s.text}</p>
        </Reveal>
      ))}
    </ol>
  );
};

const Feature: React.FC<{
  kicker: string;
  title: React.ReactNode;
  text: string;
  demo: React.ReactNode;
  flip?: boolean;
}> = ({ kicker, title, text, demo, flip }) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
    <Reveal className={`lg:col-span-5 space-y-3 ${flip ? 'lg:order-2' : ''}`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#CC4A33]">{kicker}</p>
      <h2 className="font-display text-[30px] sm:text-[34px] leading-[1.1] text-[#101B2A]">{title}</h2>
      <p className="text-[15px] text-[#52525B] leading-relaxed">{text}</p>
    </Reveal>
    <Reveal delay={120} className={`lg:col-span-7 ${flip ? 'lg:order-1' : ''}`}>
      {demo}
    </Reveal>
  </div>
);

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const startHref = isAuthenticated ? '/dashboard' : '/auth?mode=signup';

  return (
    <div className="w-full text-[#18181B]">
      {/* HERO */}
      <section className="bg-ink overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <p className="enter-up inline-flex items-center gap-2 text-[13px] font-medium text-[#F5A391]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FCE588]" aria-hidden="true" />
              For anyone who collects reports through a form
            </p>
            <h1
              className="enter-up font-display text-[42px] sm:text-[56px] leading-[1.02] !text-white"
              style={{ animationDelay: '80ms' }}
            >
              Forms that catch{' '}
              <span className="marker-sweep rounded-[4px] px-1.5 -mx-0.5">
                duplicate
              </span>{' '}
              reports before you do.
            </h1>
            <p className="enter-up text-[16px] text-[#C3CEDD] leading-relaxed max-w-[46ch]" style={{ animationDelay: '160ms' }}>
              Build a form with show-if rules, share one link, and VoidKey flags repeated and junk answers as they come
              in. It runs on your own server, with no outside AI service.
            </p>

            <div className="enter-up flex flex-wrap items-center gap-3 pt-1" style={{ animationDelay: '240ms' }}>
              <Link
                to={startHref}
                className="group inline-flex items-center gap-2 h-11 px-5 rounded-[8px] bg-[#FCE588] hover:bg-[#F8D95C] text-[#101B2A] text-[14px] font-semibold transition-colors"
              >
                {isAuthenticated ? 'Go to My forms' : 'Get started'}
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a
                href="#try-it"
                className="inline-flex items-center h-11 px-4 rounded-[8px] text-[14px] font-medium text-white border border-white/20 hover:bg-white/10 transition-colors"
              >
                Try the checker
              </a>
            </div>

            <p className="enter-up text-[12.5px] text-[#8E9DB4]" style={{ animationDelay: '320ms' }}>
              Show-if rules · Full-text search · Duplicate &amp; spam review
            </p>
          </div>

          <div className="lg:col-span-7 enter-up" style={{ animationDelay: '200ms' }}>
            <LiveInbox />
            <p className="mt-3 text-[12px] text-[#8E9DB4]">
              A replay of the review screen: the near-duplicate is matched word by word as it arrives.
            </p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-canvas py-20 px-6 border-b border-[#E4E2DA]">
        <div className="max-w-6xl mx-auto space-y-12">
          <Reveal className="max-w-2xl space-y-2">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#CC4A33]">How it works</p>
            <h2 className="font-display text-[34px] sm:text-[40px] leading-[1.08] text-[#101B2A]">
              Three steps, and the repeats come to you.
            </h2>
          </Reveal>
          <StepsRow />
        </div>
      </section>

      {/* FEATURES WITH LIVE DEMOS */}
      <section className="bg-white py-20 sm:py-24 px-6">
        <div className="max-w-6xl mx-auto space-y-24">
          <Feature
            kicker="Show-if rules"
            title="Ask each person only what applies to them."
            text="Follow-up questions appear the moment an earlier answer matches a rule, and stay hidden otherwise. Drag the age below and watch question 2."
            demo={<RulesDemo />}
          />
          <Feature
            flip
            kicker="Search"
            title="Find any answer in seconds."
            text="Search across every written answer from the Responses tab, then open the full submission beside the list. Type anything below."
            demo={<SearchDemo />}
          />
        </div>
      </section>

      {/* THE CHECKER, HANDS ON */}
      <section id="try-it" className="bg-canvas py-20 sm:py-24 px-6 border-y border-[#E4E2DA] scroll-mt-14">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <Reveal className="lg:col-span-4 space-y-3 lg:sticky lg:top-24">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#CC4A33]">Duplicates &amp; spam</p>
            <h2 className="font-display text-[34px] sm:text-[40px] leading-[1.06] text-[#101B2A]">
              Put two answers <span className="marker">side by side</span>.
            </h2>
            <p className="text-[15px] text-[#52525B] leading-relaxed">
              The checker compares the wording of every pair of written answers. Above 80% alike, it asks you to take a
              look. Short answers like an age or a yes/no are skipped, since those repeat naturally.
            </p>
            <p className="text-[15px] text-[#52525B] leading-relaxed">Edit either answer and the score follows.</p>
          </Reveal>
          <Reveal delay={120} className="lg:col-span-8">
            <ComparePlayground />
          </Reveal>
        </div>
      </section>

      {/* CLOSING CALL TO ACTION */}
      <section className="bg-ink">
        <Reveal className="max-w-6xl mx-auto px-6 py-20 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3 max-w-xl">
            <h2 className="font-display text-[36px] sm:text-[44px] leading-[1.05] !text-white">
              Try it on your <span className="marker">next form</span>.
            </h2>
            <p className="text-[15px] text-[#AFBDD0]">
              Build a form, share the link, and let VoidKey point out the answers worth a second look.
            </p>
          </div>
          <Link
            to={startHref}
            className="group inline-flex items-center gap-2 justify-center h-12 px-6 rounded-[8px] bg-[#FCE588] hover:bg-[#F8D95C] text-[#101B2A] text-[15px] font-semibold transition-colors shrink-0"
          >
            {isAuthenticated ? 'Go to My forms' : 'Create a free account'}
            <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Reveal>
      </section>
    </div>
  );
};

export default LandingPage;
