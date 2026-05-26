/**
 * Curated skill taxonomy. Free-text skills are not allowed — UI uses autocomplete
 * against this list. Add new skills here when needed.
 */

export const SKILL_TAXONOMY = {
  development: [
    'React',
    'Next.js',
    'Vue.js',
    'Angular',
    'TypeScript',
    'JavaScript',
    'Node.js',
    'Python',
    'Django',
    'FastAPI',
    'Flask',
    'Go',
    'Rust',
    'Ruby on Rails',
    'PHP',
    'Laravel',
    'Java',
    'Spring Boot',
    'Kotlin',
    'Swift',
    'iOS Development',
    'Android Development',
    'Flutter',
    'React Native',
    'GraphQL',
    'REST API Design',
    'PostgreSQL',
    'MySQL',
    'MongoDB',
    'Redis',
    'Supabase',
    'Firebase',
    'AWS',
    'GCP',
    'Azure',
    'Docker',
    'Kubernetes',
    'CI/CD',
    'DevOps',
    'WebSockets',
    'WebRTC',
  ],
  design: [
    'UI Design',
    'UX Research',
    'Figma',
    'Adobe XD',
    'Sketch',
    'Prototyping',
    'Wireframing',
    'Design Systems',
    'Brand Identity',
    'Logo Design',
    'Illustration',
    'Motion Graphics',
    '3D Modeling',
    'Blender',
    'Adobe Photoshop',
    'Adobe Illustrator',
    'Print Design',
    'Typography',
  ],
  content: [
    'Copywriting',
    'Content Writing',
    'Technical Writing',
    'SEO Writing',
    'Editing',
    'Proofreading',
    'Scriptwriting',
    'Translation',
    'Localization',
  ],
  marketing: [
    'SEO',
    'SEM',
    'Google Ads',
    'Meta Ads',
    'Email Marketing',
    'Social Media Marketing',
    'Content Strategy',
    'Influencer Marketing',
    'Marketing Analytics',
    'Brand Strategy',
  ],
  video: [
    'Video Editing',
    'Premiere Pro',
    'Final Cut Pro',
    'DaVinci Resolve',
    'After Effects',
    'Color Grading',
    'Motion Design',
    'Animation 2D',
    'Animation 3D',
    'YouTube Editing',
    'Short-Form Video',
  ],
  audio: [
    'Audio Engineering',
    'Music Production',
    'Sound Design',
    'Podcast Editing',
    'Voiceover',
    'Mixing',
    'Mastering',
  ],
  data: [
    'Data Analysis',
    'Data Visualization',
    'Tableau',
    'Power BI',
    'Excel',
    'SQL',
    'Python (Pandas)',
    'R',
    'Machine Learning',
    'Deep Learning',
    'NLP',
    'Computer Vision',
    'MLOps',
  ],
} as const;

export type SkillCategory = keyof typeof SKILL_TAXONOMY;

export const ALL_SKILLS: readonly string[] = Object.values(SKILL_TAXONOMY).flat();

export function isValidSkill(skill: string): boolean {
  return ALL_SKILLS.includes(skill);
}

export function searchSkills(query: string, limit = 8): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return ALL_SKILLS.filter((s) => s.toLowerCase().includes(q)).slice(0, limit);
}
