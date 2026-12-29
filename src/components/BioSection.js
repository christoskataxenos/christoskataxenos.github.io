import Link from 'next/link';
import { FaGithub, FaLinkedinIn, FaInstagram } from 'react-icons/fa';
import { FiArrowUpRight, FiTerminal, FiFilm, FiCode, FiActivity, FiMapPin } from 'react-icons/fi';
import { translations } from '../context/translations';
import Knot from './Knot';
import styles from './BioSection.module.css';

const github = 'https://github.com/christoskataxenos';
const icons = [FiTerminal, FiCode, FiFilm, FiActivity];

export default function BioSection({ language }) {
  const en = language === 'en';
  const base = en ? '/en' : '';
  const t = translations[language];
  const { researchDev, technician, security } = t.roles;
  const projects = [
    {
      name: 'EAP Online Compiler',
      url: github + '/Eap-online-compiler',
      desc: en
        ? 'Run Greek pseudocode in the browser, step through each line and inspect variables.'
        : 'Εκτέλεσε ελληνικό ψευδοκώδικα στον browser και δες πώς αλλάζουν οι μεταβλητές σε κάθε βήμα.',
    },
    ...researchDev.projects,
  ];
  const sections = [
    [t.experienceTitle, [
      [researchDev.title, researchDev.description, researchDev.date],
      [technician.title, technician.responsibilitiesList.join(' · '), technician.dateLocation],
      [security.title, security.description, security.date],
    ]],
    [t.skillsTitle, Object.values(t.skillGroups).map(group =>
      [group.title, group.skills.map(skill => skill.label).join(' · ')])],
    [t.educationTitle, [
      [t.education.university, t.education.degree, en ? '2025 – Present' : '2025 – Σήμερα'],
      [t.education.iek, t.education.iekDegree, '2008 – 2010'],
    ]],
    [t.interestsTitle, t.interests.map(item => [item.title, item.body])],
  ];

  return (
    <div lang={language} className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.header}>
          <Link href={base || '/'} className={styles.logo} aria-label={en ? 'Home' : 'Αρχική'}>
            CK<span>.</span>
          </Link>
          <nav>
            <Link href={base + '/blog'}>Blog</Link>
            <a href={github} aria-label="GitHub"><FaGithub /></a>
            <a href="https://www.linkedin.com/in/christos-kataxenos-4b9588267/" aria-label="LinkedIn"><FaLinkedinIn /></a>
            <a href="https://www.instagram.com/christoskataxenos/" aria-label="Instagram"><FaInstagram /></a>
            <Link href={en ? '/bio' : '/en/bio'} hrefLang={en ? 'el' : 'en'}>{en ? 'ΕΛ' : 'EN'}</Link>
          </nav>
        </header>
        <section className={styles.hero}>
          <div>
            <div className={styles.label}><FiMapPin /> Stuttgart, DE</div>
            <h1>Christos<br />Kataxenos<span>.</span></h1>
            <p>{en
              ? 'I build developer tools and automate the repetitive parts of working with code, networks and video.'
              : 'Φτιάχνω εργαλεία για προγραμματιστές και αυτοματοποιώ επαναλαμβανόμενες εργασίες στον κώδικα, στα δίκτυα και στο βίντεο.'}</p>
          </div>
          <Knot />
        </section>
        <section>
          <div className={styles.heading}>
            <h2>{en ? 'Selected projects' : 'Επιλεγμένα έργα'}</h2>
            <a href={github + '?tab=repositories'}>GitHub <FiArrowUpRight /></a>
          </div>
          <div className={styles.projects}>
            {projects.map(({name, desc, url}, index) => {
              const Icon = icons[index] ?? FiCode;
              return (
                <a key={url} href={url}>
                  <Icon aria-hidden="true" />
                  <div><h3>{name}</h3><p>{desc}</p></div>
                  <FiArrowUpRight aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </section>
        {sections.map(([title, rows]) => (
          <section className={styles.group} key={title}>
            <h2>{title}</h2>
            <div>
              {rows.map(([name, body, date]) => (
                <article key={name}>
                  {date && <small>{date}</small>}
                  <h3>{name}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
