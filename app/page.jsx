import HomeExperience from '../components/HomeExperience';
import { CERTIFICATES, PERSON, SITE, SKILLS, TIMELINE } from '../components/site';
import { posts } from '../components/posts';
import './minimal.css';

export const metadata = {
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: '/' },
};

export default function HomePage() {
  const featuredPosts = posts.slice(0, 4).map((post) => ({
    slug: post.slug,
    title: post.title,
    date: post.date,
    readingMinutes: post.readingMinutes,
    tags: post.tags,
    summary: post.summary,
  }));

  return (
    <HomeExperience
      featuredPosts={featuredPosts}
      person={PERSON}
      timeline={TIMELINE}
      skills={SKILLS}
      certificates={CERTIFICATES}
    />
  );
}
