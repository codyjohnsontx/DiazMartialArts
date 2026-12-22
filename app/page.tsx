import Image from 'next/image';
import Link from 'next/link';

import { Button } from '@/components/Button';
import { HomeUpcomingClasses } from '@/components/HomeUpcomingClasses';
import { LocalBusinessSchema } from '@/components/LocalBusinessSchema';
import { programs } from '@/content/programs';
import { site } from '@/content/site';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Martial Arts in San Marcos',
  description:
    'Train at Diaz Martial Arts with Brazilian Jiu Jitsu, Muay Thai, Karate, self-defense, and youth programs in San Marcos, TX.',
  path: '/',
  keywords: [
    'martial arts san marcos',
    'bjj san marcos',
    'muay thai san marcos',
    'kids martial arts san marcos',
  ],
});

const why = [
  {
    n: '01',
    t: 'Clear coaching, not chaos',
    d: 'Defined tracks, age groups, and coach-guided progression. Nobody is left to figure it out alone.',
  },
  {
    n: '02',
    t: 'One gym, multiple paths',
    d: `Train across ${programs.length} program tracks: BJJ, Muay Thai, karate, self-defense, tactical, weapons, and youth. No bouncing between gyms.`,
  },
  {
    n: '03',
    t: 'Built for families and busy adults',
    d: 'Morning, lunch, evening, and weekend options to stay consistent through real schedules.',
  },
];

export default function HomePage() {
  return (
    <>
      <LocalBusinessSchema />

      {/* HERO */}
      <section className="relative bg-ink text-sand">
        {/* The photo is framed through a box a quarter taller than the section
            and anchored to its top, so the section only ever shows the top 80%
            of the image: object-cover cannot reach past row 0.8 x 639 = 511.
            That is what keeps the Diaz crest baked into the photo's
            bottom-right corner (rows 531-630) out of frame at every width
            rather than half-cut and fighting the header logo. A plain
            object-position could not do it: from about 1280px down the section
            is tall enough that object-cover scales to the height and the whole
            image is in frame, so every row is reachable. The overflow-hidden
            that holds that oversized box inside the section sits on a layer
            wrapped around the image alone rather than on the section itself, so
            only the photo is clipped: on the section it would also cut off the
            upcoming-classes card, whose rows carry a class name that cannot
            shrink and so run past both the card and a narrow viewport.
            Within that window 55% keeps the students' faces (rows 280-360)
            framed from 320px to 4K and 38% holds a face plus the standing coach
            in the narrow slice a 320px hero can show. saturate is the arbitrary
            form because 125 is off Tailwind's saturate scale and would emit no
            rule. The source is 960x639 and the optimizer does not upscale, so
            every requested width above 960 returns that same bitmap and at 1920
            CSS pixels the browser stretches it about 2x; the heavy scrim is what
            keeps that stretch from reading as blur. A sharper hero needs a
            larger source file, not a change to sizes or quality. */}
        <div className="absolute inset-0 overflow-hidden">
          {/* hero-parallax drifts this box, not the image inside it, so the
              travel is a percentage of the same 125% the framing is expressed
              in. The class is inert below 1024px, under a coarse pointer,
              under reduced motion, and in any browser without scroll
              timelines; see app/globals.css for why the travel runs downward
              and why it cannot reach the crest. */}
          <div className="hero-parallax absolute inset-x-0 top-0 h-[125%]">
            <Image
              src="/bjj.jpg"
              alt=""
              fill
              // `preload` replaces Next 16's deprecated `priority`, which also
              // set the high fetch priority that now has to be asked for.
              preload
              fetchPriority="high"
              sizes="100vw"
              className="object-cover object-[38%_55%] saturate-[1.25]"
            />
          </div>
        </div>
        {/* Scrim. `bjj.jpg` is a bright gym interior whose top third is a white
            wall holding genuine 255,255,255 pixels, so the hero is inverted to
            light-on-dark and the photo is carried by a scrim that never drops
            below 82% coverage anywhere in the section. That floor is what makes
            the contrast figures a guarantee rather than a reading off one crop.
            It is measured by painting the photo pure white (image hidden,
            framing box background #fff) and sampling the whole section, so the
            scrim shows its own floor independent of the photo: the lightest
            backdrop the section can produce anywhere is rgb(69,61,62), to
            within the unit the browser's gradient dithering moves it, giving
            sand 9.60:1, gold 4.44:1 and white/70 6.14:1. That corrects the
            optimistic rgb(65,59,60) this comment carried from PR #25, which the
            hero parallax then inherited; the figure was revised deliberately
            rather than drifting. Gold reads under 4.5:1 and still clears AA
            because gold is used only on the 96px h1 span, which is large text
            and so needs 3:1. The lightest point is in the section's lower right
            under the ember radial, where nothing renders anyway: at 1440px the
            copy stops at x=724 and the right-hand column holds an opaque card.
            Inside the rects where text does sit the worst cases are h1
            rgb(65,62,62) (sand 9.63:1, gold 4.46:1), subtext rgb(58,58,59)
            (white/70 6.51:1) and buttons rgb(48,47,49) (white/70 7.40:1), so
            nothing renders below AA. The floor is a bound on how much photo
            survives, and it does not depend on layer order: what reaches the
            eye from the photo is the product of every layer's (1 - alpha),
            which commutes. Order does matter to hue. CSS paints the first
            listed layer on top, so the ember radial sits above the ink and
            tints rather than darkens, lifting the red channel well above the
            naive 82%-over-white value of 59; every figure here is measured with
            that tint applied. The stops live here rather than in Tailwind
            gradient utilities, which only offer three fixed positions, and
            match the inline-gradient scrim the /ondemand hero already uses. */}
        <div
          className="absolute inset-0"
          style={{
            background: [
              'radial-gradient(circle at 78% 16%, rgba(180,35,24,0.18), transparent 58%)',
              'radial-gradient(115% 95% at 50% 62%, rgba(16,18,20,0) 42%, rgba(16,18,20,0.4) 100%)',
              'linear-gradient(180deg, rgba(16,18,20,0.94) 0%, rgba(16,18,20,0.86) 28%, rgba(16,18,20,0.82) 64%, rgba(16,18,20,0.95) 100%)',
            ].join(', '),
          }}
          aria-hidden="true"
        />
        {/* The card column is minmax(0,1fr) and the card a shrinkable flex
            item, so the card gives way when the row is short of room instead
            of running past it. With `auto` minimums the 96px h1's longest word held the
            lg left track at about 529px and the 390px card held the right, so
            below a layout width of about 1047px the row ran into its right
            padding; a classic scrollbar leaves the layout 15px narrower than
            the lg query sees, which pushed it past the viewport by up to 6px
            at windows of 1024-1029px. The phone column had the same fault on
            a smaller scale: 92vw is measured from the window, scrollbar
            included, so with a classic scrollbar the card overran the layout
            below about 388px (5px at 320). Wherever there is room the card
            is still min(92vw,390px): unchanged from 768 to 1023px, and again
            from a layout width of about 1047px. Between the two it is
            narrower than 390px, which is the fix. */}
        <div className="relative mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.15fr_minmax(0,1fr)] lg:gap-16 lg:px-8">
          <div>
            <h1 className="display text-5xl sm:text-7xl lg:text-[96px]">
              Martial arts
              <br />
              for real <span className="text-gold">progress.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Coach-led structure, a welcoming gym culture, and class options for kids, teens, and
              adults. Six days a week.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href={site.ctas.primary.href} variant="primary-light" size="lg">
                {site.ctas.primary.label} →
              </Button>
              <Button href={site.ctas.secondary.href} variant="outline-light" size="lg">
                {site.ctas.secondary.label}
              </Button>
            </div>
          </div>
          {/* HomeUpcomingClasses is an opaque sand card whose headings carry no
              colour of their own, so they inherit. Restating ink here keeps the
              card readable now that the section around it is dark. */}
          <div className="relative flex items-center justify-start text-ink lg:min-h-[520px] lg:justify-center">
            <HomeUpcomingClasses />
          </div>
        </div>
      </section>

      {/* WHY */}
      <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:grid lg:grid-cols-[1fr_2fr] lg:gap-20 lg:px-8 lg:py-24">
        <div>
          <h2 className="display text-3xl leading-[1.05] sm:text-4xl lg:text-[44px]">
            A better first step for beginners. A better long-term home for committed students.
          </h2>
        </div>
        <div className="mt-10 lg:mt-0">
          {why.map((row, i) => (
            <div
              key={row.n}
              className={`grid grid-cols-[60px_1fr] gap-6 py-7 ${
                i === 0 ? 'border-t border-black/20' : 'border-t border-black/10'
              } ${i === why.length - 1 ? 'border-b border-black/20' : ''}`}
            >
              <div className="text-[13px] font-extrabold tracking-[0.08em] text-ember">{row.n}</div>
              <div>
                <h3 className="text-xl font-extrabold tracking-tight sm:text-[22px]">{row.t}</h3>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-black/70">{row.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PROGRAMS */}
      <section className="border-t border-black/10 bg-sand">
        <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-8">
            <div>
              <h2 className="display text-4xl sm:text-5xl lg:text-[56px]">
                Classes for every stage
              </h2>
            </div>
            <Link
              href="/programs"
              className="border-b-2 border-ember pb-1 text-[13px] font-bold text-ink"
            >
              VIEW ALL PROGRAMS →
            </Link>
          </div>
          <div className="grid border border-black/10 bg-white sm:grid-cols-2">
            {programs.map((p, i) => {
              const lastRow = i >= programs.length - 2;
              const isLeft = i % 2 === 0;
              return (
                // Each card carries a `→` and reads as clickable, but the row
                // was a plain div, so the home page - the page with the most
                // authority to pass on - linked to none of the twelve program
                // pages. Together with /programs prerendering its own links
                // again, that took those pages from no internal inbound links
                // at all to one from each of the two pages a visitor actually
                // arrives on.
                <Link
                  key={p.title}
                  href={`/programs/${p.slug}`}
                  className={`grid grid-cols-[40px_1fr_auto] items-start gap-4 p-7 transition hover:bg-sand/50 ${
                    isLeft ? 'sm:border-r sm:border-black/10' : ''
                  } ${lastRow ? '' : 'border-b border-black/10'}`}
                >
                  <div className="text-[11px] font-extrabold text-ember [font-variant-numeric:tabular-nums]">
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div>
                    <h3 className="text-xl font-extrabold tracking-tight">{p.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-black/70">{p.description}</p>
                    <p className="mt-2 text-[13px] text-black/55">{p.age}</p>
                  </div>
                  <div className="text-2xl font-light text-black/30" aria-hidden="true">
                    →
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="relative overflow-hidden bg-ink text-sand">
        <div
          className="absolute inset-0"
          style={{
            background: 'radial-gradient(circle at 80% 20%, rgba(180,35,24,0.20), transparent 50%)',
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1.5fr_1fr] lg:gap-16 lg:px-8">
          <div>
            <h2 className="display text-4xl sm:text-5xl lg:text-[64px]">
              Your first class
              <br />
              is on us.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              Athletic clothes are enough. Arrive 15 minutes early. We&apos;ll handle the rest.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button href="/contact" variant="primary-light" size="lg" className="justify-between">
              Book a free trial <span aria-hidden="true">→</span>
            </Button>
            <Button
              href={site.phoneHref}
              variant="ghost-light"
              size="lg"
              className="justify-between"
            >
              Call {site.phone} <span aria-hidden="true">→</span>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
