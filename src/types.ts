export interface CaseStudySection {
  title: string;
  subtitle?: string;
  images: string[];
}

export interface Project {
  id: string;
  title: string;
  title_en?: string;
  url?: string;
  role?: string;
  role_en?: string;
  desc?: string;
  desc_en?: string;
  bg?: string;
  text?: string;
  font?: string;
  format?: string;
  photos?: string[];
  cover?: string;
  tools?: string[];
  images?: string[];
  seamlessScroll?: boolean;
  caseStudySections?: CaseStudySection[];
}

export interface Client {
  id: string;
  name: string;
  bg?: string;
  text?: string;
  font?: string;
  finish?: string;
  desc?: string;
  desc_en?: string;
  projects?: Project[];
}

export interface ShortsItem {
  id: string;
  title: string;
  title_en?: string;
  role?: string;
  role_en?: string;
  url?: string;
  cover?: string;
  bg?: string;
  text?: string;
  font?: string;
}

export interface SocialPlatform {
  kind?: string;
  name?: string;
  handle?: string;
  followers?: string;
  url: string;
  icon?: string;
}

export interface HubTile {
  url: string;
  cover?: string;
  title?: string;
  title_en?: string;
  views?: string;
}

export interface HubPhoto {
  img?: string;
  url?: string;
  link?: string;
  caption?: string;
}

export interface AboutCard {
  label: string;
  label_en?: string;
  text: string;
  text_en?: string;
}

export interface AboutData {
  photo?: string;
  name?: string;
  title?: string;
  title_en?: string;
  stamp?: string;
  stamp_en?: string;
  note?: string;
  note_en?: string;
  cards: {
    desc?: AboutCard;
    cv?: AboutCard;
    hobbies?: AboutCard;
    content?: AboutCard;
  };
  how?: string;
  how_en?: string;
  photos?: string[];
  fonts?: {
    type?: string;
    body?: string;
    hand?: string;
  };
  social?: {
    handle?: string;
    platforms?: SocialPlatform[];
    videos?: HubTile[];
    collabs?: HubTile[];
    photos?: HubPhoto[];
  };
}

export interface ContactData {
  photo?: string;
  first?: string;
  last?: string;
  brand?: string;
  title?: string;
  title_en?: string;
  email?: string;
  phone?: string;
  note?: string;
  note_en?: string;
}

export interface PortfolioData {
  version?: number;
  youtube: {
    clients: Client[];
  };
  brand: {
    clients: Client[];
  };
  shorts: {
    ratio?: string;
    items: ShortsItem[];
  };
  fonts?: Record<string, string>;
  about: AboutData;
  contact: ContactData;
  updatedAt?: string;
}

export type Language = 'en' | 'fr';
export type Theme = 'light' | 'dark';
export type PageRoute = 'home' | 'about' | 'youtube' | 'shorts' | 'brand';
