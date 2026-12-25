import React from 'react';

export interface ToolItem {
  id: string;
  name: string;
  bg: string;
  img: string;
  border?: string;
  fullBleed?: boolean;
  invert?: boolean;
}

export interface ToolGroup {
  title: string;
  titleFr: string;
  items: ToolItem[];
}

export const TOOL_GROUPS: ToolGroup[] = [
  {
    title: 'Design & Creative',
    titleFr: 'Design & Création',
    items: [
      { id: 'ps', name: 'Photoshop', bg: '#001E36', img: '/assets/img/tools/ps.svg', fullBleed: true },
      { id: 'ai', name: 'Illustrator', bg: '#330000', img: '/assets/img/tools/ai.svg', fullBleed: true },
      { id: 'id', name: 'InDesign', bg: '#49021F', img: '/assets/img/tools/id.svg', fullBleed: true },
      { id: 'ae', name: 'After Effects', bg: '#00005B', img: '/assets/img/tools/ae.svg', fullBleed: true },
      { id: 'procreate', name: 'Procreate', bg: 'transparent', img: '/assets/img/tools/procreate.png', fullBleed: true },
      { id: 'canva', name: 'Canva', bg: 'transparent', img: '/assets/img/tools/canva.svg', fullBleed: true },
    ],
  },
  {
    title: 'Web & Code',
    titleFr: 'Web & Code',
    items: [
      { id: 'figma', name: 'Figma', bg: '#1E1E1E', img: '/assets/img/tools/figma.svg' },
      { id: 'framer', name: 'Framer', bg: '#000000', img: '/assets/img/tools/framer.svg', invert: true },
      { id: 'github', name: 'GitHub', bg: '#FFFFFF', img: '/assets/img/tools/github.svg', border: 'rgba(0,0,0,0.1)' },
      { id: 'vercel', name: 'Vercel', bg: '#000000', img: '/assets/img/tools/vercel.svg', invert: true },
      { id: 'vscode', name: 'VS Code', bg: '#FFFFFF', img: '/assets/img/tools/vscode.svg', border: 'rgba(0,0,0,0.1)' },
      { id: 'arduino', name: 'Arduino', bg: '#00979D', img: '/assets/img/tools/arduino.svg', fullBleed: true },
    ],
  },
  {
    title: 'AI Apps',
    titleFr: 'Apps IA',
    items: [
      { id: 'codex', name: 'Codex', bg: '#FFFFFF', img: '/assets/img/tools/codex.svg', border: 'rgba(0,0,0,0.1)' },
      { id: 'claude', name: 'Claude', bg: '#FAF5EE', img: '/assets/img/tools/claude.svg', border: 'rgba(0,0,0,0.1)' },
      { id: 'lovable', name: 'Lovable', bg: '#FFFFFF', img: '/assets/img/tools/lovable.svg', border: 'rgba(0,0,0,0.1)' },
    ],
  },
];

export const ALL_TOOLS_MAP: Record<string, ToolItem> = TOOL_GROUPS.reduce(
  (acc, group) => {
    for (const item of group.items) {
      acc[item.id] = item;
    }
    return acc;
  },
  {} as Record<string, ToolItem>
);

export function getToolItems(ids?: string[]): ToolItem[] {
  if (!ids || ids.length === 0) return [];
  return ids.map((id) => ALL_TOOLS_MAP[id]).filter((item): item is ToolItem => Boolean(item));
}

