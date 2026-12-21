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
// Month" takes "your", and "Schedule Subject Change" reads as the "subject to
// change" it means.
//
// The calendar's arrow from the 16th's Stripe Testing box carries testing on
// to the 17th, so it spans testing over the 16th and 17th.
//
// The January, February and March 2027 calendars follow the same rules: an
// arrow lists its event on every day it crosses, and birthday names stay in
// the image. Two slips are corrected: January's "Clear Up Week" is the Clean Up
// Week the other two print, and February 25's "White Testing (White)" is the
// second day of the 24th's Stripe Testing (White). "20% Off On your B-Day
// Month" takes "in", and March's "B-Day Month & Receive 20% off in our
// Pro-Shop!" is put in the same order as the other two.
//
// January's "Fite Nite Regular Class Time" box is left out of the text because
// its date is not certain: it sits in the row below the 28th with no arrow.
// February's sits the same way, but its arrows point up to the 25th.
//
// January's and February's side panels preview the month after, and for these
// three calendars those previews are left out because that month's own
// calendar is on this page and does not always agree with them. March's April
// notes are kept, since no April calendar is posted yet. The December 2026
// calendar's January 2027 entry predates the January calendar and stays
// as transcribed; it leaves with the December calendar after January 2.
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
    date: 'December 2026',
    category: 'Events',
    width: 1650,
    height: 1275,
    schedule: [
      { day: 'Wednesday, December 9', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Thursday, December 10', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Wednesday, December 16', classes: ['Stripe Testing (Gold Stripe)'] },
      {
        day: 'Thursday, December 17',
        classes: ['Stripe Testing (Gold Stripe)', 'Fite Nite BJJ'],
      },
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
    id: 'january-2027-calendar',
    src: '/announcements/january-2027-calendar.jpg',
    alt: 'January 2027 calendar grid for Diaz Martial Arts with event notes, a red arrow and small pictures in the day boxes, a 2027 ornament banner and the school crest across the top, and a side panel with a January birthdays list over balloons, a birthday-month discount and February 2027 notes.',
    title: 'January 2027 Calendar',
    date: 'January 2027',
    category: 'Events',
    width: 1650,
    height: 1275,
    schedule: [
      { day: 'Thursday, December 31', classes: ['Closed'] },
      { day: 'Friday, January 1', classes: ['Happy New Year 2027'] },
      { day: 'Saturday, January 2', classes: ['Closed'] },
      { day: 'Monday, January 4', classes: ['Open Regular Classes'] },
      { day: 'Tuesday, January 5', classes: ['Clean Up Week'] },
      { day: 'Wednesday, January 6', classes: ['Clean Up Week'] },
      { day: 'Thursday, January 7', classes: ['Clean Up Week'] },
      { day: 'Monday, January 11', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Tuesday, January 12', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Wednesday, January 13', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Thursday, January 14', classes: ['Black Belt Excellence Sheets Due'] },
      // 'Fite Nite Regular Class Time' joins the classes of whichever day the school
      // confirms; the note above this list says why it is not here yet.
      { day: 'Wednesday, January 27', classes: ['Black Stripe Focus'] },
      { day: 'Thursday, January 28', classes: ['Black Stripe Focus'] },
      { day: 'Happy Birthday', classes: ['20% off in your B-Day month'] },
    ],
  },
  {
    id: 'february-2027-calendar',
    src: '/announcements/february-2027-calendar.jpg',
    alt: 'February 2027 calendar grid for Diaz Martial Arts with event notes, a gray arrow and lightning pictures in the day boxes, pink hearts and the school crest across the top, and a side panel with a February birthdays list, a birthday-month discount and March 2027 notes.',
    title: 'February 2027 Calendar',
    date: 'February 2027',
    category: 'Events',
    width: 1650,
    height: 1275,
    schedule: [
      { day: 'Monday, February 1', classes: ['Clean Up Week'] },
      { day: 'Tuesday, February 2', classes: ['Clean Up Week'] },
      { day: 'Wednesday, February 3', classes: ['Clean Up Week'] },
      { day: 'Thursday, February 4', classes: ['Clean Up Week'] },
      { day: 'Wednesday, February 10', classes: ['Black Belt Excellence Sheet Due'] },
      { day: 'Thursday, February 11', classes: ['Black Belt Excellence Sheet Due'] },
      { day: 'Sunday, February 14', classes: ["Happy Valentine's Day"] },
      { day: 'Wednesday, February 24', classes: ['Stripe Testing (White)'] },
      {
        day: 'Thursday, February 25',
        classes: ['Stripe Testing (White)', 'Fite Nite During Regular Class'],
      },
      { day: 'Happy Birthday', classes: ['20% off in your B-Day month'] },
    ],
  },
  {
    id: 'march-2027-calendar',
    src: '/announcements/march-2027-calendar.jpg',
    alt: 'March 2027 calendar grid for Diaz Martial Arts with event notes, a green arrow and holiday pictures in the day boxes, shamrocks across the top, and a side panel with a March birthdays list, a birthday-month discount over a shamrock-filled hat and April 2027 notes.',
    title: 'March 2027 Calendar',
    date: 'March 2027',
    category: 'Events',
    width: 1650,
    height: 1275,
    schedule: [
      { day: 'Monday, March 1', classes: ['Clean Up Week'] },
      { day: 'Tuesday, March 2', classes: ['Clean Up Week'] },
      { day: 'Wednesday, March 3', classes: ['Clean Up Week'] },
      { day: 'Thursday, March 4', classes: ['Clean Up Week'] },
      { day: 'Monday, March 8', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Tuesday, March 9', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Wednesday, March 10', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Thursday, March 11', classes: ['Black Belt Excellence Sheets Due'] },
      { day: 'Wednesday, March 17', classes: ["St. Patrick's Day", 'Open'] },
      { day: 'Wednesday, March 24', classes: ['Stripe Testing Intensity (Red)'] },
      { day: 'Thursday, March 25', classes: ['Stripe Testing Intensity (Red)'] },
      { day: 'Friday, March 26', classes: ['Good Friday', 'Open Regular Classes'] },
      { day: 'Saturday, March 27', classes: ['Regular Class Times'] },
      { day: 'Sunday, March 28', classes: ['Happy Easter'] },
      { day: 'Monday, March 29', classes: ['Spring Break Schedule'] },
      { day: 'Tuesday, March 30', classes: ['Spring Break Schedule'] },
      { day: 'Wednesday, March 31', classes: ['Spring Break Schedule'] },
      { day: 'Thursday, April 1', classes: ['Closed for Spring Break'] },
      { day: 'Friday, April 2', classes: ['Closed for Spring Break'] },
      { day: 'Saturday, April 3', classes: ['Closed for Spring Break'] },
      { day: 'Happy Birthday', classes: ['20% off in our Pro-Shop in your B-Day month'] },
      {
        day: 'April 2027',
        classes: [
          '12-15: Black Belt Excellence Sheets Due',
          '28-29: Stripe Testing (Green Stripe)',
          'Schedule subject to change',
        ],
      },
    ],
  },
  {
    id: 'fite-nite-december-2026',
    src: '/announcements/fite-nite-december-2026.jpg',
    alt: 'Cartoon of a muscular Santa Claus holding an elf in a choke in front of a holly wreath, lettered Santa Choke, beside the Fite Nite dates and times in red.',
    title: 'Fite Nite',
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
    date: 'Monday, January 4, 2027',
    category: 'Events',
    width: 1650,
    height: 1275,
    notes: ['Times: Regular Schedule'],
  },
  {
    id: 'black-stripe-progress-check-2027',
    src: '/announcements/black-stripe-progress-check-2027.jpg',
    alt: 'Black flyer with three silhouettes of martial artists kicking, each in a white box, under Black Stripe in heavy white letters and the words Focus the Eyes, Focus the Mind, Focus the Body.',
    title: 'Black Stripe Progress Check',
    date: 'January 27 & 28, 2027',
    category: 'Testings',
    width: 1650,
    height: 1275,
  },
  {
    id: 'happy-birthday-20-off',
    src: '/announcements/happy-birthday-20-off.jpg',
    alt: 'Happy Birthday in glossy multicoloured 3D letters with curled streamers, and a 20% Off sale badge in the lower left corner.',
    title: 'Happy Birthday: 20% Off',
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
