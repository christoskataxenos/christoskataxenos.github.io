import BioSection from '../../../components/BioSection';

export const metadata = {
  title: 'Bio',
  description: 'Explore software projects, automation tools and network engineering experience by Christos Kataxenos.',
  alternates: {
    canonical: '/en/bio',
    languages: { 'el-GR': '/bio', 'en-US': '/en/bio' },
  },
};

export default function BioPage() {
  return <BioSection language="en" />;
}
