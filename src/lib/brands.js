// Company brands of the Pinoy Online Travel Biz Group.
// Each event is saved with one brand id; the whole interface (home, organizer page, guest page)
// then uses that brand's name, logo, colors and fonts.
//
// To add a company:
//   1. Put its logo in public/brands/ (PNG or SVG).
//   2. Copy one entry below, give it a new id (lowercase letters, numbers, dashes) and fill in the values.
//   3. If it uses a new font, install it (npm install @fontsource-variable/<font>) and import it in src/index.css.
//
// Color roles (check that text on each background stays readable):
//   deep      dark background behind white text (hero, nav, RSVP band)
//   primary   main brand color (glows, waves, date card)
//   sky       second brand color (waves, accents)
//   sun       button color; ctaInk is the text on it
//   lemon / tangerine  lighter and darker partners of sun (hero sun gradient)
//   accent    links and outline buttons on white (at least 4.5:1 on white)
//   accentDark  links in dark mode
//   ink, muted, line, bg, accentSoft  text, secondary text, borders, page background, soft tint

export const BRANDS = [
  {
    id: 'potb',
    name: 'Pinoy Online Travel Biz',
    logo: '/logo.png',
    logoZoom: 1.2, // the logo file has wide white margins
    fonts: { display: '"Poppins"', body: '"Montserrat Variable"' },
    colors: {
      deep: '#0a4a6e', primary: '#1293c6', sky: '#28cfe5',
      sun: '#ffc648', lemon: '#ffdc48', tangerine: '#fcae47', ctaInk: '#0f2f45',
      accent: '#0d72a0', accentDark: '#5cc8ea',
      ink: '#0f2f45', muted: '#4b6575', line: '#d5e4ec', bg: '#f3f8fb', accentSoft: '#e2f2f9',
    },
  },
  {
    id: 'gladex',
    name: 'Gladex Travel and Tours Corp.',
    logo: '/brands/gladex.webp',
    logoZoom: 1.12,
    // Brand kit heading font is LT Anlantis Bold, which is not available as a web font here; Lexend stands in.
    fonts: { display: '"Lexend Variable"', body: '"Montserrat Variable"' },
    colors: {
      // Brand palette: primary orange #FF8300, accent orange #FF5700, golden yellow #FFBA34,
      // primary blue #0090FF, deep blue #0072CB, teal #24ACAF. Dark surfaces use a deeper shade of the deep blue.
      deep: '#003466', primary: '#0090ff', sky: '#24acaf',
      sun: '#ff8300', lemon: '#ffba34', tangerine: '#ff5700', ctaInk: '#0b2340',
      accent: '#0072cb', accentDark: '#5cb8ff',
      ink: '#0b2340', muted: '#4d6177', line: '#d5e2ef', bg: '#f4f8fc', accentSoft: '#e3f0fb',
    },
  },
];

export const DEFAULT_BRAND = BRANDS[0];

export const brandById = id => BRANDS.find(b => b.id === id) || DEFAULT_BRAND;

// CSS variables read by src/index.css
export function brandVars(b) {
  const c = b.colors;
  return {
    '--brand-deep': c.deep, '--brand-primary': c.primary, '--brand-sky': c.sky,
    '--brand-sun': c.sun, '--brand-lemon': c.lemon, '--brand-tangerine': c.tangerine, '--brand-cta-ink': c.ctaInk,
    '--brand-accent': c.accent, '--brand-accent-dark': c.accentDark,
    '--brand-ink': c.ink, '--brand-muted': c.muted, '--brand-line': c.line, '--brand-bg': c.bg, '--brand-accent-soft': c.accentSoft,
    '--brand-font-display': `${b.fonts.display}, system-ui, "Segoe UI", sans-serif`,
    '--brand-font-body': `${b.fonts.body}, system-ui, "Segoe UI", sans-serif`,
  };
}
