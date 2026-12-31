import './port.css';
import AntigravityPort from '../../components/port/AntigravityPort';

export const metadata = {
  title: 'Antigravity Portfolio',
  description:
    'Dual-mode Antigravity portfolio featuring MODULE_01 AGENTIC_AI — a non-stop 100-message autonomous multi-agent prompt and creation studio.',
  alternates: { canonical: '/port' },
  openGraph: { url: '/port', title: 'Antigravity Portfolio — Gaurav Suryavanshi' },
};

export default function PortPage() {
  return <AntigravityPort />;
}
