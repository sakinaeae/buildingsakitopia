import { PortfolioData } from '../types';

export const fallbackPortfolioData: PortfolioData = {
  version: 2,
  youtube: {
    clients: [
      {
        id: 'work-graphic-brand',
        name: 'graphic & brand design',
        bg: '#EC7448',
        text: '#FFFFFF',
        font: 'Space Grotesk',
        desc: 'Identités visuelles, systèmes de marque, affiches et direction artistique globale.',
        desc_en: 'Brand identity systems, visual guidelines, posters, and global creative direction.',
        projects: [
          {
            id: 'design-santhe',
            title: 'DESIGN SANTHE ’26 — BRAND IDENTITY',
            title_en: 'DESIGN SANTHE ’26 — BRAND IDENTITY',
            role: 'Identité visuelle, illustration & signalétique',
            role_en: 'Brand Identity, Illustration & Event Collateral',
            desc: 'Brand identity and illustrated visual system for Design Santhe ’26, an annual design festival organised by the DSGNR Club at PES University’s Design Department. Inspired by Bauhaus geometry and bold visual expression, the identity brings together a distinctive wordmark, graphic elements, colour palette and cohesive applications across posters, event collaterals, signage, installations and social media.',
            desc_en: 'Brand identity and illustrated visual system for Design Santhe ’26, an annual design festival organised by the DSGNR Club at PES University’s Design Department. Inspired by Bauhaus geometry and bold visual expression, the identity brings together a distinctive wordmark, graphic elements, colour palette and cohesive applications across posters, event collaterals, signage, installations and social media.',
            bg: '#2754A5',
            text: '#FFFFFF',
            cover: '/assets/aistudio/ppt_bf802984.png',
            tools: ['ai', 'ps', 'procreate'],
            seamlessScroll: true,
            images: [
              '/assets/img/design-santhe/part-01.webp',
              '/assets/img/design-santhe/part-02.webp',
              '/assets/img/design-santhe/part-03.webp',
              '/assets/img/design-santhe/part-04.webp',
              '/assets/img/design-santhe/part-05.webp',
              '/assets/img/design-santhe/part-06.webp',
              '/assets/img/design-santhe/part-07.webp',
              '/assets/img/design-santhe/part-08.webp',
              '/assets/img/design-santhe/part-09.webp',
              '/assets/img/design-santhe/part-10.webp',
              '/assets/img/design-santhe/part-11.webp'
            ]
          },
          {
            id: 'branding-1',
            title: 'STUDIO ARCHIPEL — VISUAL IDENTITY & BRAND SYSTEM',
            title_en: 'STUDIO ARCHIPEL — VISUAL IDENTITY & BRAND SYSTEM',
            url: 'https://www.youtube.com/watch?v=UPXBC5QewGA',
            role: 'Direction artistique & Identité de marque',
            role_en: 'Art Direction & Brand Identity',
            desc: 'Conception complète de la charte graphique, typographies sur-mesure et papeterie tactile.',
            desc_en: 'Complete visual identity design, bespoke typography system, and tactile stationery.',
            text: '#FFFFFF'
          },
          {
            id: 'branding-2',
            title: 'KINETIC LABS — PACKAGING & EDITORIAL GUIDELINES',
            title_en: 'KINETIC LABS — PACKAGING & EDITORIAL GUIDELINES',
            url: 'https://www.youtube.com/watch?v=qLtpzNOXSvM&t=712s',
            role: 'Design packaging & Guidelines',
            role_en: 'Packaging Design & Brand Guidelines',
            desc: 'Système modulaire d’emballage durable et catalogue imprimé en sérigraphie.',
            desc_en: 'Sustainable packaging architecture and silkscreen-printed editorial catalog.',
            text: '#FFFFFF'
          },
          {
            id: 'posters-1',
            title: 'FESTIVAL CINÉMA MUTANT — SÉRIE D’AFFICHES SÉRIGRAPHIÉES',
            title_en: 'MUTANT FILM FESTIVAL — SILKSCREEN POSTER SERIES',
            url: 'https://www.youtube.com/watch?v=5kK_v1V_GfM',
            role: 'Typographie & Sérigraphie',
            role_en: 'Typography & Screenprinting',
            desc: 'Série de 6 affiches grand format explorant distorsions typographiques et encres fluorescentes.',
            desc_en: 'Series of 6 large-format posters exploring typographic distortion and fluorescent inks.',
            text: '#1C2440'
          }
        ]
      },
      {
        id: 'work-uiux',
        name: 'ui/ux & digital design',
        bg: '#3B82F6',
        text: '#FFFFFF',
        font: 'Space Grotesk',
        desc: 'Expériences produit numériques, design systems et interfaces interactives.',
        desc_en: 'Digital product experiences, scalable design systems, and responsive interfaces.',
        projects: [
          {
            id: 'uiux-1',
            title: 'PULSE SYNTH — INTERFACE TACTILE & DESIGN SYSTEM',
            title_en: 'PULSE SYNTH — HAPTIC AUDIO INTERFACE & DESIGN SYSTEM',
            url: 'https://www.youtube.com/watch?v=kY8R7Q93s_w',
            role: 'Product Design & Design System',
            role_en: 'Product Design & Design System',
            desc: 'Application de composition musicale modulaire avec micro-interactions et tokens Figma complets.',
            desc_en: 'Modular musical composition app featuring fluid micro-interactions and comprehensive design tokens.',
            text: '#FFFFFF'
          }
        ]
      },
      {
        id: 'work-motion',
        name: 'motion & animation',
        bg: '#FF8A00',
        text: '#181206',
        font: 'Archivo',
        desc: 'Habillages animés, titrages cinétiques et animation image par image.',
        desc_en: 'Kinetic typography, broadcast idents, and frame-by-frame 2D animation.',
        projects: [
          {
            id: 'motion-1',
            title: 'RESONANCE BROADCAST — PACK IDENTITÉ ANIMÉE',
            title_en: 'RESONANCE BROADCAST — ANIMATED BRAND IDENT PACK',
            url: 'https://www.youtube.com/watch?v=5kK_v1V_GfM',
            role: 'Motion Design & Direction artistique',
            role_en: 'Motion Design & Art Direction',
            desc: 'Générique d’ouverture et transitions fluides à 60fps pour programme culturel.',
            desc_en: 'High-energy 60fps title sequences and responsive kinetic broadcast lower-thirds.',
            text: '#181206'
          }
        ]
      },
      {
        id: 'work-art-illustration',
        name: 'art & illustration',
        bg: '#FF4D80',
        text: '#FFFFFF',
        font: 'Syne',
        desc: 'Illustrations éditoriales, compositions mixtes et expérimentations plastiques.',
        desc_en: 'Editorial illustrations, fine art installations, mixed media, and visual stories.',
        projects: [
          {
            id: 'illus-1',
            title: 'FLORA DENSE — SÉRIE ÉDITORIALE BOTANIQUE',
            title_en: 'FLORA DENSE — EDITORIAL BOTANICAL SUITE',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            role: 'Illustration & Colorimétrie',
            role_en: 'Illustration & Color Grading',
            desc: 'Ensemble d’illustrations vectorielles et textures papier pour presse internationale.',
            desc_en: 'Collection of vector illustrations and hand-drawn paper textures for international press.',
            text: '#FFFFFF'
          },
          {
            id: 'art-1',
            title: 'ÉCHOS MATIÈRE — ASSEMBLAGES MULTI-SUPPORTS',
            title_en: 'MATTER ECHOES — MULTI-SUBSTRATE ASSEMBLAGE',
            url: 'https://www.youtube.com/watch?v=UPXBC5QewGA',
            role: 'Création plastique & Volume',
            role_en: 'Plastic Arts & Spatial Volume',
            desc: 'Sculptures murales combinant résine teintée, carton brut et découpe laser.',
            desc_en: 'Wall sculptures blending tinted resin, raw cardboard, and precision laser cutting.',
            text: '#FFFFFF'
          }
        ]
      },
      {
        id: 'work-experiments',
        name: 'experiments & explorations',
        bg: '#14B8A6',
        text: '#042F2C',
        font: 'Righteous',
        desc: 'Expériences interactives, jeux, recherche matière et explorations créatives.',
        desc_en: 'Interactive experiments, games, material exploration, and creative R&D.',
        projects: [
          {
            id: 'game-1',
            title: 'LIMBO VAULT — EXPÉRIENCE NARRATIVE INTERACTIVE',
            title_en: 'LIMBO VAULT — NARRATIVE WEBGL EXPERIENCE',
            url: 'https://www.youtube.com/watch?v=qLtpzNOXSvM&t=712s',
            role: 'Game Design & Direction artistique 3D',
            role_en: 'Game Design & 3D Art Direction',
            desc: 'Exploration à la première personne dans le navigateur avec ambiance sonore dynamique.',
            desc_en: 'First-person atmospheric web narrative with dynamic procedural audio reactive shaders.',
            text: '#042F2C'
          },
          {
            id: 'material-1',
            title: 'TACTILE SPECIMENS — ÉCHANTILLONNAGE VÉGÉTAL & PAPIERS',
            title_en: 'TACTILE SPECIMENS — BOTANICAL & PAPER SAMPLING',
            url: 'https://www.youtube.com/watch?v=kY8R7Q93s_w',
            role: 'R&D Matière & Échantillonnage',
            role_en: 'Material Research & Tactile Prototyping',
            desc: 'Étude d’adhérence et de gaufrage sur pâtes à papier recyclées et fibres naturelles.',
            desc_en: 'Embossing and debossing research on recycled post-consumer pulp and raw vegetal fibers.',
            text: '#042F2C'
          }
        ]
      },
      {
        id: 'work-content-creation',
        name: 'content creation',
        bg: '#A855F7',
        text: '#FFFFFF',
        font: 'Bebas Neue',
        desc: 'Création de contenu, formats courts et dynamiques pour plateformes digitales.',
        desc_en: 'Content creation, short-form video formats, and digital storytelling.',
        projects: [
          {
            id: 'content-1',
            title: 'CONTENT CREATION & SOCIAL REELS',
            title_en: 'CONTENT CREATION & SOCIAL REELS',
            url: 'https://www.youtube.com/watch?v=5kK_v1V_GfM',
            role: 'Video Editing & Direction',
            role_en: 'Video Editing & Direction',
            desc: 'Engaging short-form video content and dynamic visual storytelling.',
            desc_en: 'Engaging short-form video content and dynamic visual storytelling.',
            text: '#FFFFFF'
          }
        ]
      },
      {
        id: 'work-internship',
        name: 'internship projects',
        bg: '#EC4899',
        text: '#FFFFFF',
        font: 'Special Elite',
        desc: 'Projets réalisés en immersion studio, assistanat plateau et livrables clients.',
        desc_en: 'Studio immersion projects, on-set production assistance, and live client deliverables.',
        projects: [
          {
            id: 'intern-1',
            title: 'ATELIER VINGT-SIX — PROJET DE STAGE DE FIN D’ÉTUDES',
            title_en: 'STUDIO 26 — END-OF-STUDIES INTERNSHIP DIRECTORY',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            role: 'Assistance de production & Design graphique',
            role_en: 'Production Assistance & Graphic Design',
            desc: 'Coordination de tournages, création de moodboards et post-production d’assets de diffusion.',
            desc_en: 'Set coordination, concept moodboard curation, and post-production assets delivery.',
            text: '#FFFFFF'
          }
        ]
      }
    ]
  },
  brand: {
    clients: [
      {
        id: 'br-shiseido',
        name: 'SHISEIDO',
        bg: '#002e7a',
        text: '#ff8647',
        font: 'Archivo',
        desc: 'Shiseido Blue Project x WSL — Peniche, Portugal\n\nÉvénement organisé dans le cadre du partenariat entre Shiseido Blue Project et la World Surf League, autour de la préservation des océans et de la diversité marine.',
        desc_en: 'Shiseido Blue Project x WSL — Peniche, Portugal\n\nEvent organised as part of the partnership between Shiseido Blue Project and the World Surf League, centred on ocean conservation and marine biodiversity.',
        projects: [
          {
            id: 'br-shiseido-1',
            title: 'SHISEIDO - WSL EVENT',
            title_en: 'SHISEIDO - WSL EVENT',
            url: 'https://www.youtube.com/watch?v=UPXBC5QewGA',
            role: 'Cheffe de projet',
            role_en: 'Project manager',
            photos: [
              'https://uxawdkq9uvyxt34g.public.blob.vercel-storage.com/covers/about-photo-mtmrzisa.jpg'
            ]
          }
        ]
      },
      {
        id: 'br-audi',
        name: 'AUDI - GP MONACO',
        bg: '#1C2440',
        text: '#DFEFFB',
        font: 'Anton',
        desc: 'Couverture du Grand Prix de Monaco avec Audi Sport.',
        desc_en: 'Monaco Grand Prix coverage with Audi Sport.',
        projects: [
          {
            id: 'br-audi-1',
            title: 'AUDI SPORT MONACO EXPERIENCE',
            title_en: 'AUDI SPORT MONACO EXPERIENCE',
            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            role: 'Direction artistique',
            role_en: 'Art direction'
          }
        ]
      }
    ]
  },
  shorts: {
    ratio: '9:16',
    items: [
      {
        id: 'sh-1',
        title: 'POPSLAY X VICTOIRES DE LA MUSIQUE',
        title_en: 'POPSLAY X VICTOIRES DE LA MUSIQUE',
        role: 'chargée de prod',
        role_en: 'production manager',
        url: 'https://www.instagram.com/reel/DUttB4YikeJ/',
        cover: 'https://uxawdkq9uvyxt34g.public.blob.vercel-storage.com/covers/sh-1-mtir0wyh.jpeg',
        bg: '#EC7448',
        text: '#FFFFFF',
        font: 'Anton'
      }
    ]
  },
  about: {
    photo: '',
    name: 'SAKITOPIA',
    title: 'MULTIDISCIPLINARY DESIGNER & CREATIVE',
    title_en: 'MULTIDISCIPLINARY DESIGNER & CREATIVE',
    stamp: 'OPEN TO WORK',
    stamp_en: 'OPEN TO WORK',
    note: 'Open for freelance & collabs.',
    note_en: 'Open for freelance & collabs.',
    cards: {
      desc: {
        label: 'about',
        text: "hello, i'm Sakina Ali\n\nI'm a student who loves turning little ideas into loud, happy visuals! I work on graphic, brand and visual design, interaction/UX, illustration and packaging, and I have an interest in communication and interaction design. I like art (a lot), and I make content on Instagram @sakitopia — come say hi!\n\ninterests: graphic design, brand design, visual design, illustration, packaging design, interaction design, UX design, UI/UX, art, music",
        label_en: 'about',
        text_en: "hello, i'm Sakina Ali\n\nI'm a student who loves turning little ideas into loud, happy visuals! I work on graphic, brand and visual design, interaction/UX, illustration and packaging, and I have an interest in communication and interaction design. I like art (a lot), and I make content on Instagram @sakitopia — come say hi!\n\ninterests: graphic design, brand design, visual design, illustration, packaging design, interaction design, UX design, UI/UX, art, music"
      },
      cv: {
        label: 'experience',
        text: "2026–present — Freelance Designer — ongoing.\nOngoing freelance design work.\n\nmay–jul 2026 — Graphic Design Intern — Zinc & Broccoli, Bengaluru\nBranding, social media creatives, presentations and digital design for clients including Bühler Group, Aetos and Metal Power Analytical.\n\njun–jul 2024 — Creative Design Intern — Greenwood High International School, Bengaluru\nSocial media posts, videos and visual content editing.\n\nLeadership:\n- Design Head — DSGNR, Official Design Club of PES University · 2026–2027\n- Media Head — Meraki, Official Fashion Club of PES University · 2026–2027\n- Design Head — DCOP, Dance Club of PES University · 2026–2027\n\nEducation: PES University, B.Des 2024–2028 · CGPA 9.64",
        label_en: 'experience',
        text_en: "2026–present — Freelance Designer — ongoing.\nOngoing freelance design work.\n\nmay–jul 2026 — Graphic Design Intern — Zinc & Broccoli, Bengaluru\nBranding, social media creatives, presentations and digital design for clients including Bühler Group, Aetos and Metal Power Analytical.\n\njun–jul 2024 — Creative Design Intern — Greenwood High International School, Bengaluru\nSocial media posts, videos and visual content editing.\n\nLeadership:\n- Design Head — DSGNR, Official Design Club of PES University · 2026–2027\n- Media Head — Meraki, Official Fashion Club of PES University · 2026–2027\n- Design Head — DCOP, Dance Club of PES University · 2026–2027\n\nEducation: PES University, B.Des 2024–2028 · CGPA 9.64"
      },
      hobbies: {
        label: 'interests',
        text: "graphic design, brand design, visual design, illustration, packaging design, interaction design, UX design, UI/UX, art, music",
        label_en: 'interests',
        text_en: "graphic design, brand design, visual design, illustration, packaging design, interaction design, UX design, UI/UX, art, music"
      },
      content: {
        label: 'Content Creation',
        text: 'Alongside my design work, I share art, sketchbooks, and visual stories on Instagram. Feel free to stop by, explore my latest posts, and say hello!',
        label_en: 'Content Creation',
        text_en: 'Alongside my design work, I share art, sketchbooks, and visual stories on Instagram. Feel free to stop by, explore my latest posts, and say hello!'
      }
    },
    how: "",
    how_en: "",
    photos: [
      '/assets/aistudio/Screenshot_2026-12-19_at_2.32.18_AM_db402a56.png'
    ],
    social: {
      handle: '@sakitopia',
      platforms: [
        { kind: 'linkedin', name: 'LinkedIn', handle: 'sakitopia', url: 'https://www.linkedin.com/in/sakitopia/' },
        { kind: 'instagram', name: 'Instagram', handle: '@sakitopia', followers: '26.4K', url: 'https://www.instagram.com/sakitopia/' },
        { kind: 'behance', name: 'Behance', handle: 'sakitopia', url: 'https://www.behance.net/sakitopia/projects' },
        { kind: 'linktree', name: 'Linktree', handle: 'linktr.ee/sakitopia', url: 'https://linktr.ee/sakitopia' }
      ],
      videos: [],
      photos: []
    }
  },
  contact: {
    photo: 'https://uxawdkq9uvyxt34g.public.blob.vercel-storage.com/covers/contact-photo-mtoa8nqt.jpg',
    first: 'sakitopia',
    last: '',
    brand: 'SAKITOPIA',
    title: 'OPEN TO FREELANCE',
    title_en: 'OPEN TO FREELANCE',
    email: 'sakitopia.co@gmail.com',
    phone: '',
    note: '',
    note_en: ''
  }
};

export async function fetchPortfolioData(): Promise<PortfolioData> {
  try {
    const res = await fetch('/content.json', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      return json;
    }
  } catch (err) {
    console.warn('Failed to load live content.json, falling back', err);
  }
  return fallbackPortfolioData;
}
