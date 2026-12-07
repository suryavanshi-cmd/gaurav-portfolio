import { permanentRedirect } from 'next/navigation';

// Old V2 links continue to work; the storytelling version is now the homepage.
export default function LegacyV2Redirect() {
  permanentRedirect('/');
}
