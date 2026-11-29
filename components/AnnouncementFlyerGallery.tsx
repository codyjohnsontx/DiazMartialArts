'use client';

import Image from 'next/image';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { NO_END_DATE } from '@/content/announcements';
import { site } from '@/content/site';
import { cn, formatList, formatPriceUsd } from '@/lib/utils';

export type FlyerCategory = 'Events' | 'Promos' | 'Testings' | 'Closures';

export type AnnouncementFlyer = {
  id: string;
  src: string;
  alt: string;
  title: string;
  tag: string;
  /**
   * When the flyer runs, as the card's date row prints it. A promo that names
   * no expiry says `NO_END_DATE`, which is a statement that there is nothing to
   * report rather than a date, and the lightbox description leaves it out on
   * exactly that ground.
   */
  date: string;
  category: FlyerCategory;
  /**
   * The flyer file's true intrinsic pixel size, not a layout hint: next/image
   * reserves the box from these, so a wrong pair ships a layout shift.
   * `tests/e2e/public-pages.spec.ts` reads each flyer's own header bytes and
   * fails, naming the file, when the two disagree.
   */
  width: number;
  height: number;
  // The six fields below are what the flyer prints, structured so the card can
  // say it as page text under the title: a phone visitor reads the price
  // without opening the image, a screen reader gets it as text rather than
  // through the alt, and a search engine can index it. Each is transcribed from
  // the image - `callForAppointment` is the one exception, and says why - and
  // left off when the flyer does not print it, a missing field rendering
  // nothing rather than a placeholder. `alt` then describes the picture rather
  // than carrying the offer.
  /** The price the flyer prints, in US dollars. */
  priceUsd?: number;
  /**
   * The words the flyer prints beside that price - "to get started", "to get
   * them started" - so the amount does not read as a monthly rate. Left off
   * when the flyer prints the amount bare.
   */
  priceNote?: string;
  /**
   * What that price includes, one item per entry, as the flyer lists them. A
   * flyer that bundles nothing leaves the field off, which is what the
   * non-empty shape says: `includes: []` would render the word "Includes" with
   * nothing after it.
   */
  includes?: [string, ...string[]];
  /** The age brackets the flyer prints, one line per entry, or no field. */
  ages?: [string, ...string[]];
  /**
   * Any other line the flyer prints that a visitor acts on and no field here
   * carries - who may attend, which timetable applies - one line per entry,
   * as the flyer words it.
   */
  notes?: [string, ...string[]];
  /**
   * Set when the flyer prints "call to make an appointment" above the gym line;
   * the card then renders site.phone and site.phoneHref.
   *
   * The number itself is deliberately not transcribed the way the fields above
   * are, because the one on every flyer so far is the gym line that
   * content/site.ts already owns: re-typing it here would give the site a
   * second spelling of its own number and a second rule for building its `tel:`
   * target. A flyer printing a DIFFERENT number is not this field - that one
   * would need its own entry, with a comment saying why.
   */
  callForAppointment?: boolean;
  /**
   * The classes a schedule flyer lists, or the events a month calendar
   * prints in its day boxes, one entry per day in the flyer's order, each
   * line as the flyer prints it. A timetable is the whole message of such a
   * flyer, so the card renders it as page text rather than
   * leaving it as pixels a phone visitor has to zoom into and a screen reader
   * cannot read at all.
   */
  schedule?: [FlyerScheduleDay, ...FlyerScheduleDay[]];
};

export type FlyerScheduleDay = {
  /** The day as the card prints it, e.g. "Monday, November 23". */
  day: string;
  /**
   * Each class with its start time, e.g. "7:00 AM BJJ", or each event a
   * calendar prints for that day, e.g. "Closed Christmas Eve".
   */
  classes: [string, ...string[]];
};

type AnnouncementFlyerGalleryProps = {
  flyers: AnnouncementFlyer[];
};

// The order the filter row shows categories in, independent of the order the
// feed happens to list them. Only the ones the feed actually carries are
// rendered, so the row never advertises a button whose only content is the
// empty state, and a feed that carries a single category renders no row at all
// - every button there would select the whole feed.
const categoryOrder: FlyerCategory[] = ['Events', 'Promos', 'Testings', 'Closures'];

const CALL_LABEL = 'Call to make an appointment:';

/**
 * The offer's wording, in one place, because two views render it: the card
 * below the title and the lightbox's accessible description. The label and the
 * number are kept apart so the card can wrap the number in a `tel:` link while
 * the description says the same words as plain text.
 */
function offerParts(flyer: AnnouncementFlyer) {
  const { priceUsd, priceNote, includes, ages, notes, callForAppointment } = flyer;
  const amount = priceUsd === undefined ? null : formatPriceUsd(priceUsd);

  return {
    price: amount && priceNote ? `${amount} ${priceNote}` : amount,
    details: [
      ...(includes ? [`Includes ${formatList(includes)}`] : []),
      ...(ages ?? []),
      ...(notes ?? []),
    ],
    call: callForAppointment ? CALL_LABEL : null,
  };
}

/**
 * Everything the card says about a flyer except its title, as one string for
 * the lightbox to name as its description, in the order the card says it. The
 * dialog is `aria-modal`, so while it is open the card that carries this text
 * is outside the accessibility tree and the flyer's `alt` describes the
 * picture rather than the offer - which would leave a screen-reader user in
 * the enlarged view of an image of text with none of that text. The date is
 * here because a dated seminar's day is the actionable fact on it, and it is
 * dropped when it is only `NO_END_DATE`, which states no fact to carry.
 *
 * Empty when the flyer says none of it, which is what keeps the dialog from
 * carrying a description element with nothing in it.
 */
function flyerOfferDescription(flyer: AnnouncementFlyer): string {
  const { price, details, call } = offerParts(flyer);
  const date = flyer.date === NO_END_DATE ? null : flyer.date;

  const schedule = (flyer.schedule ?? []).map(
    ({ day, classes }) => `${day}: ${classes.join(', ')}`,
  );

  return [price, ...details, call && `${call} ${site.phone}`, ...schedule, date]
    .filter((line): line is string => Boolean(line))
    .join('. ');
}

/**
 * The flyer's offer as page text: price, what it includes, ages, any other
 * notes, the phone line and any class timetable, in that order, each present
 * only when the flyer prints it. A flyer that prints none of them renders no
 * block at all, so nothing sits empty between the title and the date row.
 */
function FlyerDetails({ flyer }: { flyer: AnnouncementFlyer }) {
  const { price, details, call } = offerParts(flyer);
  const { schedule } = flyer;

  if (!price && details.length === 0 && !call && !schedule) return null;

  return (
    <div className="mt-2 space-y-1 text-xs leading-relaxed text-black/70">
      {price && <p className="text-sm font-extrabold tabular-nums text-ink">{price}</p>}
      {details.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {call && (
        <p>
          {`${call} `}
          <a
            href={site.phoneHref}
            className="font-semibold text-ink underline decoration-black/30 underline-offset-2 hover:text-ember"
          >
            {site.phone}
          </a>
        </p>
      )}
      {schedule && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-x-8 gap-y-3 pt-2">
          {schedule.map(({ day, classes }) => (
            <div key={day}>
              <p className="text-sm font-extrabold text-ink">{day}</p>
              <ul className="mt-1 space-y-0.5">
                {classes.map((line) => (
                  <li key={line} className="tabular-nums">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnnouncementFlyerGallery({ flyers }: AnnouncementFlyerGalleryProps) {
  const [filter, setFilter] = useState<'All' | FlyerCategory>('All');
  const [activeId, setActiveId] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const filters = useMemo<('All' | FlyerCategory)[]>(
    () => ['All', ...categoryOrder.filter((c) => flyers.some((f) => f.category === c))],
    [flyers],
  );

  const visible = useMemo(
    () => (filter === 'All' ? flyers : flyers.filter((f) => f.category === filter)),
    [filter, flyers],
  );

  const activeFlyer = flyers.find((flyer) => flyer.id === activeId);
  const offerDescription = activeFlyer ? flyerOfferDescription(activeFlyer) : '';

  function openFlyer(id: string) {
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActiveId(id);
  }

  // Stable so the effect below can list it and still run only when a flyer
  // opens or closes, rather than on every render.
  const closeFlyer = useCallback(() => setActiveId(null), []);

  /**
   * A layout effect, and the focus move is direct rather than deferred to a
   * frame, because both halves of opening a modal have to be atomic with the
   * dialog entering the DOM.
   *
   * React runs the mutation phase and layout effects in one synchronous block,
   * so nothing outside - not a paint, not a keystroke, not a test's DOM read -
   * can observe the dialog present with focus still behind it. A
   * `requestAnimationFrame` inside `useEffect` broke that: it left a whole
   * frame (measured at 2-22ms, and unbounded when frames throttle) in which the
   * lightbox was open, opaque and `aria-modal`, with focus still on the page
   * behind it. Worse, the grab was unconditional, so a focus move made by
   * anything else during that frame - the visitor's own Tab, a screen reader,
   * an extension - was silently overridden a frame later.
   *
   * That single window is what made `tests/e2e/announcement-lightbox.spec.ts`
   * flake from both sides: the Tab-walk test read focus before the frame
   * arrived, and the Escape-from-anywhere test had its own `focus()` stolen
   * back by a frame that arrived just after it. Issue #44 has the measurements.
   */
  useLayoutEffect(() => {
    if (!activeFlyer) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    /**
     * Bound to the document, not to the overlay, and handling both keys in one
     * place because they answer the same question - where focus happens to be -
     * and used to get it wrong in the same way.
     *
     * A handler on the overlay only runs while focus is inside it, and focus is
     * not guaranteed to be. Clicking the flyer is the one click in here that
     * deliberately does not close the lightbox, and Chrome gives that click to
     * the nearest focusable ancestor - the overlay's own `tabIndex={0}` root.
     * The trap enumerates the overlay's focusable DESCENDANTS, so the root is
     * neither its first stop nor its last; a Tab from there fell through to the
     * browser and landed focus on the card behind an opaque scrim, where an
     * overlay-bound Escape reached nothing and the lightbox could not be closed
     * from the keyboard at all.
     *
     * So the trap wraps from any position that is not one of its own stops, and
     * Escape no longer depends on the trap being perfect.
     * `tests/e2e/announcement-lightbox.spec.ts` reproduces both halves in a real
     * browser and owns the rest of that reasoning.
     */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeFlyer();
        return;
      }

      if (event.key !== 'Tab') return;

      const stops = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      );

      if (!stops.length) return;

      const active = document.activeElement;
      const at = active instanceof HTMLElement ? stops.indexOf(active) : -1;

      // -1 is the overlay root and anything on the page behind it alike: from
      // either, the browser's own next stop is outside the lightbox.
      const leaving = event.shiftKey ? at === 0 || at === -1 : at === stops.length - 1 || at === -1;

      if (leaving) {
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreFocusRef.current?.focus();
    };
  }, [activeFlyer, closeFlyer]);

  return (
    <>
      {/* FILTERS */}
      {filters.length > 2 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {filters.map((t) => {
            const active = filter === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(t)}
                className={cn(
                  'rounded-full px-3.5 py-2 text-xs font-bold uppercase tracking-[0.06em] transition',
                  active
                    ? 'border border-ink bg-ink text-sand'
                    : 'border border-black/20 bg-transparent text-black/70 hover:border-black/40',
                )}
              >
                {t}
              </button>
            );
          })}
        </div>
      )}

      {/* GRID */}
      <div className="grid gap-8 md:grid-cols-2">
        {visible.map((flyer, i) => {
          const featured = i === 0 && filter === 'All';
          return (
            <article
              key={flyer.id}
              className={cn(
                'flex flex-col overflow-hidden border border-black/10 bg-white shadow-[0_20px_70px_-45px_rgba(16,18,20,0.45)]',
                featured && 'md:col-span-2',
              )}
            >
              <button
                type="button"
                aria-label={`Enlarge ${flyer.title}`}
                aria-describedby={`${flyer.id}-description`}
                onClick={() => openFlyer(flyer.id)}
                className="group relative block w-full cursor-zoom-in overflow-hidden bg-white"
              >
                {featured ? (
                  <Image
                    src={flyer.src}
                    alt={flyer.alt}
                    width={flyer.width}
                    height={flyer.height}
                    loading="eager"
                    className="h-auto w-full transition group-hover:scale-[1.01]"
                  />
                ) : (
                  <span className="flex aspect-[4/3] items-center justify-center bg-white">
                    <Image
                      src={flyer.src}
                      alt={flyer.alt}
                      width={flyer.width}
                      height={flyer.height}
                      loading="lazy"
                      className="h-full w-full object-contain transition group-hover:scale-[1.01]"
                    />
                  </span>
                )}
              </button>
              <p id={`${flyer.id}-description`} className="sr-only">
                {flyer.alt}
              </p>
              <div className="border-t border-black/10 p-4">
                <h3
                  className={cn(
                    'font-extrabold tracking-tight',
                    featured ? 'text-2xl' : 'text-base',
                  )}
                >
                  {flyer.title}
                </h3>
                <FlyerDetails flyer={flyer} />
                {/*
                  The tag sits in this row rather than over the image, where it
                  covered whatever the flyer printed in its top-left corner -
                  on the December 2026 calendar, the gym's address block.
                */}
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-black/60">{flyer.date}</span>
                  <span className="ml-auto shrink-0 bg-sand px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-ember">
                    {flyer.tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => openFlyer(flyer.id)}
                    className="shrink-0 whitespace-nowrap text-xs font-bold uppercase tracking-[0.06em] text-ember hover:text-[#941f15]"
                  >
                    View →
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length === 0 && (
        <p className="mt-10 text-center text-sm text-black/60">
          No announcements in this category.
        </p>
      )}

      {/**
       * Portalled to `document.body` rather than left where it is written,
       * because `z-[100]` is only ever compared against siblings in the same
       * stacking context, and in the tree this markup sits in it never reaches
       * the one the header is in.
       *
       * `main { isolation: isolate }` in `app/globals.css` makes `<main>` a
       * stacking context. It is unpositioned, so it takes part in the root
       * stacking context as though its z-index were 0, and everything inside it
       * - this overlay's 100 included - is painted within that single layer. The
       * header is `sticky top-0 z-40`, a positioned sibling at the root with a
       * z-index of 40, so it paints over the whole of `<main>` and therefore
       * over the lightbox. The Close button sits under the header's own box: at
       * a desktop width `document.elementFromPoint` at the button's centre
       * returned the `<header>`, and at a phone width the header's "Toggle menu"
       * button. Escape and a backdrop click still closed the dialog, so the
       * symptom was one inert control rather than a trapped visitor.
       *
       * Raising the number does nothing - 100 and 40 are not compared - and
       * dropping the `isolation` would fix this one overlay by letting every
       * page's content compete with the header site-wide. Portalling moves the
       * node to a child of `<body>`, where `z-[100]` is finally measured against
       * the header's 40, and it stays correct if some future ancestor grows a
       * `transform`, `filter` or `will-change` and forms a stacking context of
       * its own.
       *
       * Nothing about the dialog's behaviour is portable-by-luck here: the keys
       * are already bound to the document, the scroll lock already writes to
       * `document.body`, and the focus grab and the Tab trap already work
       * through refs, all of which are indifferent to where the node lives.
       * `tests/e2e/announcement-lightbox.spec.ts` re-checks each of them from
       * the new position, and pins the hit test that a unit test cannot see.
       *
       * `document.body` is read only inside this branch, and the branch is
       * unreachable on the server: `activeId` starts null, so the first render
       * on both sides renders no dialog and only a visitor's click opens one.
       */}
      {activeFlyer &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={activeFlyer.title}
            aria-describedby={offerDescription ? `${activeFlyer.id}-offer` : undefined}
            // Keeps a click on the flyer inside the dialog subtree - without it
            // that click drops focus to <body>, outside the modal context
            // `aria-modal` promises. The keys are handled on the document above.
            tabIndex={0}
            className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/85 p-4 sm:p-8"
            onClick={closeFlyer}
          >
            <button
              ref={closeButtonRef}
              type="button"
              className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-soft sm:right-6 sm:top-6"
              onClick={closeFlyer}
            >
              Close
            </button>
            <Image
              src={activeFlyer.src}
              alt={activeFlyer.alt}
              width={activeFlyer.width}
              height={activeFlyer.height}
              loading="eager"
              className="max-h-full w-auto max-w-full rounded-lg bg-white object-contain shadow-[0_30px_90px_rgba(0,0,0,0.45)]"
              onClick={(event) => event.stopPropagation()}
            />
            {offerDescription && (
              <p id={`${activeFlyer.id}-offer`} className="sr-only">
                {offerDescription}
              </p>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
