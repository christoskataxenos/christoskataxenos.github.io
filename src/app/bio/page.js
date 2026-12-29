import BioSection from '../../components/BioSection';

export const metadata = {
  title: 'Βιογραφικό',
  description: 'Έργα λογισμικού, αυτοματισμοί, δίκτυα και επαγγελματική εμπειρία του Χρήστου Καταξένου.',
  alternates: {
    canonical: '/bio',
    languages: { 'el-GR': '/bio', 'en-US': '/en/bio' },
  },
};

export default function BioPage() {
  return <BioSection language="el" />;
}
