import {
  Atom,
  Brain,
  Calculator,
  Code2,
  Cpu,
  Database,
  FlaskConical,
  Globe,
  Languages,
  Network,
  ShieldCheck,
} from 'lucide-react';

export const CATEGORY_LIST = [
  'MATHEMATIQUES',
  'PHYSIQUE',
  'CHIMIE',
  'INFORMATIQUE',
  'PROGRAMMATION',
  'IA',
  'CYBERSECURITE',
  'RESEAUX',
  'BASES_DE_DONNEES',
  'ANGLAIS',
  'CULTURE_GENERALE',
];

export const CATEGORY_CONFIG = {
  MATHEMATIQUES: {
    icon: Calculator,
    badge:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70',
    bar: '#3b82f6',
  },
  PHYSIQUE: {
    icon: Atom,
    badge:
      'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/70',
    bar: '#06b6d4',
  },
  CHIMIE: {
    icon: FlaskConical,
    badge:
      'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70',
    bar: '#14b8a6',
  },
  INFORMATIQUE: {
    icon: Cpu,
    badge:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
    bar: '#6366f1',
  },
  PROGRAMMATION: {
    icon: Code2,
    badge:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
    bar: '#8b5cf6',
  },
  IA: {
    icon: Brain,
    badge:
      'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800/70',
    bar: '#d946ef',
  },
  CYBERSECURITE: {
    icon: ShieldCheck,
    badge:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70',
    bar: '#f43f5e',
  },
  RESEAUX: {
    icon: Network,
    badge:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
    bar: '#0ea5e9',
  },
  BASES_DE_DONNEES: {
    icon: Database,
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
    bar: '#10b981',
  },
  ANGLAIS: {
    icon: Languages,
    badge:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
    bar: '#f59e0b',
  },
  CULTURE_GENERALE: {
    icon: Globe,
    badge:
      'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/70',
    bar: '#f97316',
  },
};
