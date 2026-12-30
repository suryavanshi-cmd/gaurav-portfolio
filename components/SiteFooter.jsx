import Link from 'next/link';
import { PERSON } from './site';

export default function SiteFooter() {
  return (
    <footer className="footer" style={{ padding: '22px 0' }}>
      <div className="wrap" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 14 }}>
        <span>© {new Date().getFullYear()} {PERSON.name}</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <Link href="/projects">Projects</Link>
          <Link href="/port">Studio</Link>
          <Link href="/lab">Lab</Link>
          <Link href="/writing">Writing</Link>
          <Link href="/story">Story</Link>
          <a href={PERSON.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={PERSON.resume} download>Résumé</a>
        </div>
      </div>
    </footer>
  );
}
