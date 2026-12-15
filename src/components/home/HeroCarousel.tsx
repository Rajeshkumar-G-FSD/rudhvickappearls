import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { WHATSAPP_QUOTE_LINK } from '../../lib/contact';
import { chatGptImage } from './constants';

// Full-bleed hero: the active slide fills the background with its story on
// the left; round thumbnails of every slide sit on a vertical arc to the
// right. Changing slide glides the circles along the arc and opens the new
// background as an expanding circle from the active thumbnail.

interface Slide {
  id: string;
  /** Small label above the headline and on the card. */
  eyebrow: string;
  /** Card title. */
  title: string;
  /** Large headline when active. */
  heading: string;
  description: string;
  image: string;
  /** Background focus point (keeps faces in frame). */
  focus: string;
  to: string;
  cta: string;
}

const SLIDES: Slide[] = [
  {
    id: 'brand',
    eyebrow: 'Tirupur | Chennai',
    title: 'Ridhvick Uniforms',
    heading: 'One Partner. Every Uniform Solution.',
    description:
      'Ridhvick Uniforms provides premium-quality uniforms and branded uniform fabrics for schools, educational institutions, corporate organizations, industries, dealers and retailers.',
    image: chatGptImage('09_12_14'),
    focus: 'center 22%',
    to: '/our-uniform-solutions',
    cta: 'Our Uniform Solutions',
  },
  {
    id: 'school',
    eyebrow: 'Schools & Institutions',
    title: 'School Uniforms',
    heading: 'School Uniforms Designed for Everyday Excellence',
    description: 'Premium school uniforms designed for comfort, durability and a smart appearance.',
    image: chatGptImage('08_57_05'),
    focus: 'center 22%',
    to: '/school-uniforms',
    cta: 'Explore School Uniforms',
  },
  {
    id: 'primary',
    eyebrow: 'Primary School',
    title: 'Daily Wear',
    heading: 'Primary Daily Wear',
    description: 'Crisp, easy-care daily wear combos built for the primary school routine.',
    image: chatGptImage('08_21_21'),
    focus: 'center 22%',
    to: '/catalog/uniform-primary-daily',
    cta: 'View Collection',
  },
  {
    id: 'sports',
    eyebrow: 'Sports Wear & T-Shirts',
    title: 'Sports Wear',
    heading: 'Designed for Movement. Made for Performance.',
    description: 'Comfortable sports uniforms, house T-shirts, tracksuits and activity wear.',
    image: '/images/ridhvick_secondary_adultsdress_sports_seven.png',
    focus: 'center 18%',
    to: '/sports-wear-t-shirts',
    cta: 'Explore Sports Wear',
  },
  {
    id: 'winter',
    eyebrow: 'Winter Wear',
    title: 'Hoodies',
    heading: 'Sweaters & Winter Wear',
    description: 'Warm, comfortable fleece hoodies for cool-weather school days.',
    image: '/images/ridhvick_hoodies_four.png',
    focus: 'center 25%',
    to: '/catalog/hoodies',
    cta: 'View Collection',
  },
  {
    id: 'camendo',
    eyebrow: 'Outdoor & Activity',
    title: 'Camendo',
    heading: 'Camendo Uniforms',
    description: 'Rugged camo-inspired uniform styling for outdoor and activity days.',
    image: '/images/ridhvick_camndo_one.png',
    focus: 'center 22%',
    to: '/catalog/camendo',
    cta: 'View Collection',
  },
];


const AUTOPLAY_MS = 7000;
const EASE = [0.22, 1, 0.36, 1] as const;

// Circle layout along a right-hand arc: the active circle sits at the arc's
// outermost point; neighbours curve back towards the centre of the page.
// Circle size and spacing scale with the hero's height so all five fit.
const ARC_RADIUS = 440; // px — curvature of the arc
const ACTIVE_SCALE = 1.3;
// Spacing leaves a ~12px gap between the enlarged active circle and its neighbours,
// and the five visible circles fit inside the hero's height.
const arcMetrics = (heroHeight: number) => {
  const size = Math.round(Math.min(150, Math.max(96, (heroHeight / 2 - 34) / (2 * ((ACTIVE_SCALE + 1) / 2) + 0.5))));
  const step = Math.round(size * ((ACTIVE_SCALE + 1) / 2) + 12);
  return { size, step };
};
/** Where the active circle sits, as a % of the hero (used for the reveal origin). */
const REVEAL_ORIGIN = '82% 50%';

/** Signed shortest distance from the active slide, e.g. -2..+3 for six slides. */
function offsetFrom(index: number, active: number, count: number) {
  let d = index - active;
  if (d > count / 2) d -= count;
  if (d < -count / 2) d += count;
  return d;
}

export default function HeroCarousel() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);
  const [heroHeight, setHeroHeight] = useState(740);
  const count = SLIDES.length;
  const slide = SLIDES[active];

  const go = useCallback(
    (index: number) =>
      setActive((current) => {
        const nextIndex = ((index % count) + count) % count;
        if (nextIndex !== current) setPrevious(current);
        return nextIndex;
      }),
    [count]
  );
  const next = useCallback(() => go(active + 1), [go, active]);
  const prev = useCallback(() => go(active - 1), [go, active]);

  // Preload every slide image so transitions never wait on the network
  useEffect(() => {
    SLIDES.forEach((s) => {
      const img = new Image();
      img.src = s.image;
    });
  }, []);

  // Track the hero's height to size the circle arc
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setHeroHeight(entry.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { size: BASE_SIZE, step: ARC_STEP } = arcMetrics(heroHeight);

  // Only autoplay while the hero is on screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const autoplay = !reduceMotion && !paused && inView;
  useEffect(() => {
    if (!autoplay) return undefined;
    const t = window.setTimeout(next, AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [autoplay, next, active]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    }
  };

  const spring = reduceMotion ? { duration: 0 } : { type: 'spring' as const, stiffness: 120, damping: 20, mass: 0.9 };

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Ridhvick Uniforms highlights"
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative w-full overflow-hidden bg-[#0b1b33] text-white min-h-[680px] lg:min-h-[640px] lg:h-[calc(100svh-108px)] xl:h-[calc(100svh-156px)] lg:max-h-[880px]"
    >
      {/* Background: previous slide stays underneath while the new one opens as an expanding circle */}
      {previous !== null && (
        <div className="absolute inset-0">
          <img src={SLIDES[previous].image} alt="" aria-hidden className="w-full h-full object-cover brightness-110 saturate-[1.08]" style={{ objectPosition: SLIDES[previous].focus }} />
        </div>
      )}
      <motion.div
        key={slide.id}
        className="absolute inset-0"
        initial={
          previous === null || reduceMotion
            ? false
            : { clipPath: `circle(0% at ${REVEAL_ORIGIN})`, scale: 1.12 }
        }
        animate={{ clipPath: `circle(150% at ${REVEAL_ORIGIN})`, scale: 1 }}
        transition={{
          clipPath: { duration: 1.25, ease: [0.65, 0, 0.35, 1] },
          scale: { duration: AUTOPLAY_MS / 1000 + 1.5, ease: 'linear' },
        }}
        onAnimationComplete={() => setPrevious(null)}
      >
        <img src={slide.image} alt="" aria-hidden className="w-full h-full object-cover brightness-110 saturate-[1.08]" style={{ objectPosition: slide.focus }} />
      </motion.div>

      {/* Light legibility washes — kept behind the copy only, so the photo stays bright */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#061328]/70 via-[#061328]/25 via-45% to-transparent to-65%" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#061328]/45 via-transparent via-35% to-transparent" />
      {/* Phones/tablets: copy spans the full width, so add a light even tint for legibility */}
      <div className="absolute inset-0 bg-[#061328]/35 lg:hidden" />

      <div className="relative z-10 h-full max-w-7xl mx-auto px-5 sm:px-6 md:px-8 flex flex-col justify-end lg:justify-center pt-14 pb-8 lg:py-0">
        {/* Story */}
        <div className="lg:w-[52%] xl:w-[50%] lg:pt-24" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial="hidden"
              animate="show"
              exit="exit"
              variants={{
                hidden: {},
                show: { transition: { staggerChildren: 0.1, delayChildren: 0.25 } },
                exit: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
              }}
            >
              {[
                <span
                  key="pill"
                  className="inline-flex items-center gap-3 rounded-full border border-white/30 bg-white/10 backdrop-blur-md pl-1.5 pr-5 py-1.5 text-sm sm:text-[15px]"
                >
                  <span className="rounded-full bg-white text-[#0b1b33] px-3.5 py-1 text-xs sm:text-sm font-headline font-bold">Featured</span>
                  {slide.eyebrow}
                </span>,
                <h1
                  key="h"
                  className="mt-6 text-[32px] min-[400px]:text-4xl sm:text-5xl xl:text-[58px] font-headline font-extrabold leading-[1.08] tracking-tight [text-shadow:0_2px_20px_rgba(0,0,0,0.5)]"
                >
                  {slide.heading}
                </h1>,
                <p key="d" className="mt-5 max-w-xl text-[15px] sm:text-lg text-white leading-relaxed [text-shadow:0_1px_12px_rgba(0,0,0,0.55)]">
                  {slide.description}
                </p>,
                <div key="c" className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => navigate(slide.to)}
                    className="group inline-flex items-center gap-2.5 h-12 sm:h-[52px] pl-6 pr-5 rounded-full border border-white/40 bg-white/10 backdrop-blur-md text-white font-headline font-semibold text-sm sm:text-base hover:bg-white hover:text-[#0b1b33] transition-colors cursor-pointer"
                  >
                    {slide.cta}
                    <ArrowUpRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                  <a
                    href={WHATSAPP_QUOTE_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 h-12 sm:h-[52px] px-6 rounded-full bg-brand-green text-white font-headline font-bold text-sm tracking-wide hover:bg-brand-green-dark transition-colors"
                  >
                    GET A QUOTE
                  </a>
                </div>,
              ].map((child) => (
                <motion.div
                  key={child.key}
                  variants={{
                    hidden: { opacity: 0, y: 26, filter: 'blur(10px)' },
                    show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.8, ease: EASE } },
                    exit: { opacity: 0, y: -14, filter: 'blur(6px)', transition: { duration: 0.3, ease: 'easeIn' } },
                  }}
                >
                  {child}
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile / tablet: circles in a row under the copy */}
        <div className="lg:hidden mt-9 -mx-5 sm:-mx-6 px-5 sm:px-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ul className="flex items-center gap-3 min-w-max pb-1" aria-label="Highlights">
            {SLIDES.map((s, i) => (
              <li key={s.id}>
                <motion.button
                  onClick={() => go(i)}
                  aria-label={`Show ${s.title}`}
                  aria-current={i === active}
                  animate={{ scale: i === active ? 1 : 0.82, opacity: i === active ? 1 : 0.75 }}
                  transition={spring}
                  className={`block w-[84px] h-[84px] rounded-full overflow-hidden cursor-pointer ${
                    i === active ? 'ring-4 ring-white/70' : 'ring-2 ring-white/30'
                  }`}
                >
                  <img src={s.image} alt="" className="w-full h-full object-cover" style={{ objectPosition: s.focus }} />
                </motion.button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Desktop: circles on a vertical arc */}
      <div className="hidden lg:block absolute inset-y-0 right-[13%] xl:right-[12%] w-0 z-10" aria-label="Highlights">
        {SLIDES.map((s, i) => {
          const off = offsetFrom(i, active, count);
          const isActive = off === 0;
          const y = off * ARC_STEP;
          const x = -(ARC_RADIUS - Math.sqrt(Math.max(0, ARC_RADIUS * ARC_RADIUS - y * y)));
          const visible = Math.abs(off) <= 2;
          return (
            <motion.div
              key={s.id}
              className="absolute top-1/2 left-0"
              style={{ width: BASE_SIZE, height: BASE_SIZE, marginLeft: -BASE_SIZE / 2, marginTop: -BASE_SIZE / 2 }}
              initial={false}
              animate={{ x, y, scale: isActive ? ACTIVE_SCALE : 1, opacity: visible ? 1 : 0, zIndex: isActive ? 3 : 2 - Math.abs(off) }}
              transition={spring}
            >
              {/* Label beside each upcoming circle */}
              <motion.span
                className="absolute right-full top-1/2 -translate-y-1/2 mr-4 text-right whitespace-nowrap pointer-events-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]"
                initial={false}
                animate={{ opacity: isActive || !visible ? 0 : 1, x: isActive ? 12 : 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <span className="block text-base xl:text-lg font-headline font-extrabold italic leading-tight">{s.title}</span>
                <span className="block text-[13px] text-white/85">{s.eyebrow}</span>
              </motion.span>

              <button
                onClick={() => go(i)}
                tabIndex={visible ? 0 : -1}
                aria-label={`Show ${s.title}`}
                aria-current={isActive}
                className={`relative block w-full h-full rounded-full cursor-pointer transition-shadow ${
                  isActive
                    ? 'p-2 bg-white/20 backdrop-blur-sm shadow-[0_18px_50px_rgba(0,0,0,0.45)]'
                    : 'shadow-[0_12px_32px_rgba(0,0,0,0.4)] hover:shadow-[0_0_0_4px_rgba(255,255,255,0.45)]'
                }`}
              >
                <span className="block w-full h-full rounded-full overflow-hidden">
                  <img src={s.image} alt="" className="w-full h-full object-cover" style={{ objectPosition: s.focus }} />
                </span>
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Vertical dot indicator */}
      <div className="absolute right-3 sm:right-5 xl:right-8 top-1/2 -translate-y-1/2 z-20 hidden lg:flex flex-col gap-3.5" role="tablist" aria-label="Choose highlight">
        {SLIDES.map((s, i) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={i === active}
            aria-label={`Go to ${s.title}`}
            onClick={() => go(i)}
            className="relative w-3.5 h-3.5 flex items-center justify-center cursor-pointer"
          >
            <motion.span
              className="block rounded-full bg-white"
              animate={{ width: i === active ? 14 : 9, height: i === active ? 14 : 9, opacity: i === active ? 1 : 0.45 }}
              transition={spring}
            />
          </button>
        ))}
      </div>

      {/* Autoplay progress (thin line along the bottom) */}
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10 z-20">
        <motion.span
          key={`${slide.id}-${autoplay}`}
          className="block h-full bg-brand-green-light"
          initial={{ width: '0%' }}
          animate={{ width: autoplay ? '100%' : '0%' }}
          transition={{ duration: autoplay ? AUTOPLAY_MS / 1000 : 0, ease: 'linear' }}
        />
      </div>
    </section>
  );
}
