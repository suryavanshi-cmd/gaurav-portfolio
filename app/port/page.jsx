import './port.css';
import AntigravityPort from '../../components/port/AntigravityPort';

export const metadata = {
  title: 'Antigravity Portfolio',
  description:
    'A live agent loop you can inspect: it plans, searches this site, writes cited notes, and rejects the ones its sources do not support.',
  alternates: { canonical: '/port' },
  openGraph: { url: '/port', title: 'Antigravity Portfolio — Gaurav Suryavanshi' },
};

export default function PortPage() {
  return <AntigravityPort />;
}
