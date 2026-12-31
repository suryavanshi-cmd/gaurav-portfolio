import { ogCard, OG_SIZE } from '../components/og';

export const alt = 'Gaurav Suryavanshi — AI Full-Stack Engineer & SDET';
export const size = OG_SIZE;
export const contentType = 'image/png';

/* Plain Latin text only. An emoji or a symbol outside next/og's built-in font
   makes the build download a glyph from a CDN, and one failed request there
   fails the whole deploy. tests/site.test.mjs guards every card. */
export default function Image() {
  return ogCard({
    eyebrow: 'AI Full-Stack Engineer & SDET',
    title: 'I build AI systems, then prove they work.',
    footer: 'gauravspace.com',
  });
}
