import {
  AnnouncementFlyerGallery,
  type AnnouncementFlyer,
} from '@/components/AnnouncementFlyerGallery';
import { NO_END_DATE } from '@/content/announcements';
import { pageMetadata } from '@/lib/seo';

// Every entry below is transcribed from the flyer image it points at. The
// price, the words printed beside it, what it includes, the ages and any other
// line a visitor acts on go in the structured fields (`priceUsd`, `priceNote`,
// `includes`, `ages`, `notes`), which the
// card renders as page text under the title; a field is left off when the
// flyer does not print it. The phone number is the exception and is NOT
// transcribed: every flyer that prints one prints the gym line, which
// content/site.ts owns, so `callForAppointment` says the flyer prints it and
// the card renders that single source. A flyer printing a different number
// would need its own explicit entry and a comment saying why.
// `alt` describes the picture, since the offer no longer has to travel through
// it. The three specials and the birthday discount carry no start date or expiry, so none is claimed
// for them - `NO_END_DATE` says so rather than guessing a run.
//
// The December 2026 calendar's day boxes go in `schedule`, one entry per day
// that prints something, with the weekday its column gives. Its side panel's
// January 2027 notes are one more entry, and its birthday list is not
// transcribed: only the discount line under it is, because the names are
// students' and the image already carries them as sent. "During you B-Day
// Month" takes "your", "Schedule Subject Change" reads as the "subject to
// change" it means, and the Gold Stripe flyer's "17h" takes "17th".
//
// Where a flyer and the calendar disagree, each entry says what its own image
// prints: the Gold Stripe flyer prints December 16 and 17, while the calendar
// marks Stripe Testing on the 16th only and Fite Nite BJJ on the 17th.
//
// A dated flyer retires once its day has passed, and four places move with
// it: its entry here, its image in public/announcements/, its entry in
// content/upcoming.ts, and the lines it contributes to OFFER_LINES in
// tests/e2e/announcement-offer-text.spec.ts, which pins this page's served
// HTML and is in the `test:smoke` list. That spec transcribes each live
// flyer's own copy on purpose, so retiring a flyer without it fails the smoke
// run on a correct change.
const flyers: AnnouncementFlyer[] = [
  {
    id: 'december-2026-calendar',
    src: '/announcements/december-2026-calendar.jpg',
    alt: 'December 2026 calendar grid for Diaz Martial Arts with event notes and holiday pictures in the day boxes, string lights and the school crest across the top, and a side panel with a December birthdays list, a birthday-month discount and January 2027 notes.',
    title: 'December 2026 Calendar',
    tag: 'Calendar',
    date: 'December 2026',
    category: 'Events',
    width: 1650,
    height: 1275,
    schedule: [
      { day: 'Wednesday, December 9', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Thursday, December 10', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Wednesday, December 16', classes: ['Stripe Testing (Gold Stripe)'] },
      { day: 'Thursday, December 17', classes: ['Fite Nite BJJ'] },
      { day: 'Friday, December 18', classes: ['No IPTT'] },
      { day: 'Saturday, December 19', classes: ['No IPTT'] },
      { day: 'Monday, December 21', classes: ['Holiday Schedule'] },
      { day: 'Tuesday, December 22', classes: ['Holiday Schedule', 'Fite Nite'] },
      { day: 'Wednesday, December 23', classes: ['Holiday Schedule'] },
      { day: 'Thursday, December 24', classes: ['Closed Christmas Eve'] },
      { day: 'Friday, December 25', classes: ['Closed Christmas'] },
      { day: 'Saturday, December 26', classes: ['Closed'] },
      { day: 'Monday, December 28', classes: ['Holiday Schedule'] },
      { day: 'Tuesday, December 29', classes: ['Holiday Schedule', 'Fite Nite'] },
      { day: 'Wednesday, December 30', classes: ['Holiday Schedule'] },
      { day: 'Thursday, December 31', classes: ['Closed'] },
      { day: 'Friday, January 1', classes: ['Closed'] },
      { day: 'Saturday, January 2', classes: ['Closed'] },
      { day: 'Happy Birthday', classes: ['20% off during your B-Day month'] },
      {
        day: 'January 2027',
        classes: [
          '4th: Normal Schedule',
          '4th: San Marcos Back to School',
          '13th & 14th: Black Belt Excellence Sheets Due',
          '27th & 28th: Black Stripe (Focus)',
          'Schedule subject to change',
        ],
      },
    ],
  },
  {
    id: 'gold-stripe-performance-2026',
    src: '/announcements/gold-stripe-performance-2026.jpg',
    alt: 'Orange flyer with three black silhouettes of martial artists kicking, under Gold Stripe in outlined white letters, with the dates below and a dictionary definition of performance along the bottom.',
    title: 'Gold Stripe Performance',
    tag: 'Testing',
    date: 'December 16 & 17, 2026',
    category: 'Testings',
    width: 1650,
    height: 1275,
  },
  {
    id: 'fite-nite-december-2026',
    src: '/announcements/fite-nite-december-2026.jpg',
    alt: 'Cartoon of a muscular Santa Claus holding an elf in a choke in front of a holly wreath, lettered Santa Choke, beside the Fite Nite dates and times in red.',
    title: 'Fite Nite',
    tag: 'BJJ',
    date: 'December 17, 22 & 29, 2026',
    category: 'Events',
    width: 1650,
    height: 1275,
    notes: ['DMA students & special guest only'],
    schedule: [
      { day: 'Thursday, December 17', classes: ['8:10 - 9:10 PM'] },
      { day: 'Tuesday, December 22', classes: ['7:00 - 8:00 PM'] },
      { day: 'Tuesday, December 29', classes: ['7:00 - 8:00 PM'] },
    ],
  },
  {
    id: 'new-year-closed-2026',
    src: '/announcements/new-year-closed-2026.jpg',
    alt: 'Silhouette of a runner leaping across the gap between two cliffs, from 2026 on the left to 2027 on the right, against a sunset, with the closure dates along the bottom.',
    title: 'Closed for New Year',
    tag: 'Closed',
    date: 'December 31, 2026 - January 2, 2027',
    category: 'Closures',
    width: 1650,
    height: 1275,
  },
  {
    id: 'open-for-classes-2027',
    src: '/announcements/open-for-classes-2027.jpg',
    alt: 'Gold 2027 in leaf-patterned numerals above Happy New Year in black script, with Open For Classes and the date in gold lettering, inside a gold border.',
    title: 'Open for Classes',
    tag: 'New Year',
    date: 'Monday, January 4, 2027',
    category: 'Events',
    width: 1650,
    height: 1275,
    notes: ['Times: Regular Schedule'],
  },
  {
    id: 'happy-birthday-20-off',
    src: '/announcements/happy-birthday-20-off.jpg',
    alt: 'Happy Birthday in glossy multicoloured 3D letters with curled streamers, and a 20% Off sale badge in the lower left corner.',
    title: 'Happy Birthday: 20% Off',
    tag: 'Birthday',
    date: NO_END_DATE,
    category: 'Promos',
    width: 1650,
    height: 1275,
  },
  {
    id: 'back-to-school-special',
    src: '/announcements/back-to-school-special.jpeg',
    alt: 'Cartoon flyer on notebook paper: a green dragon and two children in white karate uniforms, a backpack, and Back to School in big blue and red letters.',
    title: 'Back to School Special',
    tag: 'Kids',
    date: NO_END_DATE,
    category: 'Promos',
    width: 1247,
    height: 1600,
    priceUsd: 60,
    priceNote: 'to get them started',
    includes: ['uniform', 'belt'],
    ages: ['Lil Dragons Karate, ages 4-6', 'Karate Kids, ages 7-11'],
  },
  {
    id: 'jiu-jitsu-special',
    src: '/announcements/jiu-jitsu-special.jpeg',
    alt: 'Two students grappling on the mat in blue and white gis, with Jiu Jitsu Special in white and blue brush lettering.',
    title: 'Jiu Jitsu Special',
    tag: 'BJJ',
    date: NO_END_DATE,
    category: 'Promos',
    width: 1024,
    height: 1536,
    priceUsd: 130,
    priceNote: 'to get started',
    includes: ['a jiu jitsu gi', 'two private lessons'],
    callForAppointment: true,
  },
  {
    id: 'muay-thai-special',
    src: '/announcements/muay-thai-special.jpeg',
    alt: 'A fighter in black gloves and Muay Thai shorts throwing a punch at the camera, with Muay Thai Special in white and red brush lettering.',
    title: 'Muay Thai Special',
    tag: 'Muay Thai',
    date: NO_END_DATE,
    category: 'Promos',
    width: 1024,
    height: 1536,
    priceUsd: 60,
    priceNote: 'to get started',
    includes: ['16 oz gloves', 'two private lessons'],
    callForAppointment: true,
  },
];

export const metadata = pageMetadata({
  title: 'Announcements',
  description:
    'Current announcements and beginner specials for Diaz Martial Arts in San Marcos, Texas: back to school karate for kids, jiu jitsu, and Muay Thai.',
  path: '/announcements',
  keywords: [
    'martial arts specials san marcos',
    'kids karate back to school',
    'beginner jiu jitsu special',
    'beginner muay thai special',
  ],
});

export default function AnnouncementsPage() {
  return (
    <>
      {/* HERO */}
      <section className="border-b border-black/10">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div>
            {/*
              ANNOUNCEMENTS is one thirteen-character word with nowhere to
              break, and in Manrope 800 at the `.display` tracking it measures
              8.83px of width per pixel of font size: 424px at the 48px base
              step, 635px at the 72px `sm` step. Both are wider than the column
              they sit in on a phone, so this page scrolled sideways at every
              width from 300 to 439px and again from 640 to 658px.

              The soft hyphen is the fix, over a smaller type step or a shorter
              word, because it costs nothing until the word does not fit: every
              width that already fit is untouched, the heading keeps the same
              scale every other page's h1 gets, and no measured pixel constant
              is involved. A smaller step would need one, and it would be a
              large one - holding a single line at 320px takes a 30px h1, a
              third smaller than the 48px elsewhere - and it would only be the
              right number for this font on the platform it was read on.

              Neither CSS route works here. `overflow-wrap: break-word` clears
              the overflow but breaks mid-syllable with no hyphen drawn
              (ANNOUNCEME / NTS), and `hyphens: auto` does nothing at all in a
              browser carrying no hyphenation dictionary, which headless
              Chromium is - it left all 159 overflowing widths overflowing.
              `hyphens: manual` is the CSS default, so this one character needs
              no rule beside it and breaks the same way in every browser.

              U+00AD is invisible to the accessible name - Chromium computes
              this heading as "Announcements" - so the by-name heading
              assertions in tests/e2e/public-pages.spec.ts match unchanged.
              That spec owns the regression guard.
            */}
            <h1 className="display text-5xl sm:text-7xl lg:text-[80px]">Announce&shy;ments</h1>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <AnnouncementFlyerGallery flyers={flyers} />
      </section>
    </>
  );
}
