// ─────────────────────────────────────────────────────────────
//  Tout le texte du site est ici. Chaque texte existe en FR et EN.
//  Modifie ce fichier sans toucher au code 3D (main.js).
// ─────────────────────────────────────────────────────────────

export const PROFILE = {
  name: 'Yossi Capelluto',
  role: { fr: 'Software Engineer · Architecte logiciel', en: 'Software Engineer · Software Architect' },
  location: { fr: 'Binche, Belgique', en: 'Binche, Belgium' },
  tagline: {
    fr: "Je conçois des systèmes logiciels robustes, j'orchestre des agents IA et j'automatise tout ce qui peut l'être.",
    en: 'I design robust software systems, orchestrate AI agents and automate everything that can be automated.',
  },
  email: 'yossi.capelluto@gmail.com',
  linkedin: 'https://www.linkedin.com/in/yossi-capelluto',
  cv: 'cv-web.pdf',
};

export const UI = {
  boot: { fr: '> factory.boot --owner yossi_capelluto', en: '> factory.boot --owner yossi_capelluto' },
  explore: { fr: 'Démarrer la Factory', en: 'Boot the Factory' },
  cvMode: { fr: 'Version CV', en: 'CV version' },
  close: { fr: 'Fermer', en: 'Close' },
  explored: { fr: 'Systèmes en ligne', en: 'Systems online' },
  open: { fr: 'Ouvrir', en: 'Open' },
  print: { fr: 'Imprimer', en: 'Print' },
  backToIsland: { fr: 'Retour à la Factory', en: 'Back to the Factory' },
  controlsTitle: { fr: 'Commandes', en: 'Controls' },
  controls: {
    fr: [
      '<kbd>ZQSD</kbd> / <kbd>WASD</kbd> / <kbd>←↑↓→</kbd> pour piloter le drone',
      '<kbd>Maj</kbd> pour accélérer',
      '<kbd>Espace</kbd> tonneau, double <kbd>Espace</kbd> looping, <kbd>R</kbd> vrille',
      '<kbd>F</kbd> pour tirer : sur les caisses, les arbres, l\'herbe… et les machines, si vous osez',
      '<kbd>G</kbd> grappin : attraper ou lâcher une caisse sous le drone',
      'La benne à mauvaises idées, près du QG, attend vos caisses',
      'Clic ou tap au sol pour aller quelque part',
      'Posez-vous sur un marqueur pour mettre un module en service',
      'Six caisses dorées sont cachées dans la Factory…',
    ],
    en: [
      '<kbd>WASD</kbd> / <kbd>←↑↓→</kbd> to fly the drone',
      '<kbd>Shift</kbd> to boost',
      '<kbd>Space</kbd> barrel roll, double <kbd>Space</kbd> loop, <kbd>R</kbd> spin',
      '<kbd>F</kbd> to fire: at boxes, trees, grass… and machines, if you dare',
      '<kbd>G</kbd> grapple: grab or drop a box below the drone',
      'The bad ideas bin, next to HQ, is waiting for your boxes',
      'Click or tap the floor to go somewhere',
      'Land on a marker to bring a module online',
      'Six golden crates are hidden around the Factory…',
    ],
  },
  hint: { fr: 'ZQSD / flèches · Maj : boost · Espace : figure · F : tir · G : grappin · clic : déplacement', en: 'WASD / arrows · Shift: boost · Space: trick · F: fire · G: grapple · click: move' },
  online: { fr: 'EN LIGNE', en: 'ONLINE' },
  standby: { fr: 'EN VEILLE', en: 'STANDBY' },
  done: { fr: 'Toute la Factory est en ligne. On en parle ? →', en: 'The whole Factory is online. Shall we talk? →' },
  noWebgl: {
    fr: "Votre navigateur n'affiche pas la 3D : voici la version CV.",
    en: "Your browser can't display 3D, here is the CV version.",
  },
  loading: { fr: 'Chargement…', en: 'Loading…' },
  trickRoll: { fr: 'Tonneau !', en: 'Barrel roll!' },
  trickLoop: { fr: 'Looping !', en: 'Loop!' },
  trickSpin: { fr: 'Vrille !', en: 'Spin!' },
  trickBtn: { fr: '✦ Figure', en: '✦ Trick' },
  shootBtn: { fr: '◎ Tir', en: '◎ Fire' },
  boom: { fr: 'Boum !', en: 'Boom!' },
  grabBtn: { fr: '⤓ Grappin', en: '⤓ Grab' },
  grabbed: { fr: 'Caisse accrochée', en: 'Box hooked' },
  grabNone: { fr: 'Aucune caisse sous le drone', en: 'No box below the drone' },
  heat: { fr: 'Surchauffe', en: 'Overheat' },
  overload: { fr: 'Surchauffe ! Redémarrage automatique…', en: 'Overheat! Auto-restarting…' },
  rebooted: { fr: 'redémarré ✓', en: 'restarted ✓' },
  binTitle: { fr: 'Benne à mauvaises idées', en: 'Bad ideas bin' },
  binCount: { fr: 'RECYCLÉES', en: 'RECYCLED' },
  binCount1: { fr: 'RECYCLÉE', en: 'RECYCLED' },
  binShort: { fr: 'mauvaises idées recyclées', en: 'bad ideas recycled' },
  binShort1: { fr: 'mauvaise idée recyclée', en: 'bad idea recycled' },
  // Une caisse recyclée emporte une de ces idées (blagues de développeur, pas de faits sur le parcours)
  badIdeas: [
    { fr: 'Déployer un vendredi à 17 h', en: 'Deploying on Friday at 5 pm' },
    { fr: 'On ajoutera les tests plus tard', en: "We'll add tests later" },
    { fr: 'Tout réécrire ce week-end', en: 'Rewrite everything this weekend' },
    { fr: 'Le mot de passe en dur, c\'est temporaire', en: 'Hardcoded password, just for now' },
    { fr: 'Une classe de 4 000 lignes', en: 'One 4,000-line class' },
    { fr: 'Ça marche sur ma machine', en: 'Works on my machine' },
    { fr: 'Pas besoin de logs', en: 'Who needs logs anyway' },
    { fr: 'Un microservice par fonction', en: 'One microservice per function' },
    { fr: 'Commit direct sur main', en: 'Commit straight to main' },
    { fr: 'Le cache, on verra', en: "We'll deal with caching later" },
    { fr: 'Un agent IA sans garde-fou', en: 'An AI agent with no guardrails' },
    { fr: 'La doc ? Le code parle de lui-même', en: 'Docs? The code speaks for itself' },
    { fr: 'Corriger directement en prod', en: 'Hotfix straight in production' },
    { fr: 'Un seul gros script pour tout', en: 'One giant script for everything' },
  ],
  crate: { fr: 'Caisse dorée', en: 'Golden crate' },
  crateAll: { fr: 'Toutes les caisses trouvées : drone doré débloqué !', en: 'All crates found: golden drone unlocked!' },
};

// Ordre = ordre des raccourcis et de la version CV.
export const ZONES = [
  {
    id: 'about',
    emoji: '◆',
    color: '#2a9d8f',
    short: { fr: 'QG', en: 'HQ' },
    title: { fr: 'À propos', en: 'About me' },
    kicker: { fr: 'Architecte logiciel · IA · Automatisation', en: 'Software architecture · AI · Automation' },
    intro: {
      fr: "Architecte data et logiciel : modélisation de données, gouvernance et structuration de systèmes. Je livre des infrastructures évolutives en utilisant l'IA comme levier d'optimisation dans les workflows logiciels, avec des méthodes agiles et des pipelines CI/CD modernes.",
      en: 'Data and software architect: data modeling, governance and system structuring. I deliver scalable infrastructures by integrating AI as an optimization lever across software workflows, supported by agile methodologies and modern CI/CD pipelines.',
    },
    items: [
      {
        title: { fr: 'Ce que je fais', en: 'What I do' },
        text: {
          fr: "Concevoir des architectures et des intégrations fiables, structurer les données, automatiser la livraison et mettre l'IA au service des équipes de développement.",
          en: 'Design reliable architectures and integrations, structure data, automate delivery and put AI to work for development teams.',
        },
      },
      {
        title: { fr: 'Formation', en: 'Education' },
        text: { fr: 'École 42 (Bruxelles), 2018 – 2021 : programmation et informatique.', en: '42 School (Brussels), 2018 – 2021: programming and computer science.' },
      },
      { title: { fr: 'Langues', en: 'Languages' }, text: { fr: 'Français, anglais.', en: 'French, English.' } },
      {
        title: { fr: 'Comment visiter ?', en: 'How to visit?' },
        text: {
          fr: "Chaque module de la Factory correspond à une partie de mon profil. Pilotez le drone jusqu'aux marqueurs, ou utilisez les raccourcis en bas de l'écran.",
          en: 'Each Factory module is one part of my profile. Fly the drone to the markers, or use the shortcuts at the bottom of the screen.',
        },
      },
    ],
  },
  {
    id: 'architecture',
    emoji: '⬡',
    color: '#3d7dd8',
    short: { fr: 'Architecture', en: 'Architecture' },
    title: { fr: 'Architecture & intégration', en: 'Architecture & Integration' },
    kicker: { fr: 'Systèmes · APIs · Data', en: 'Systems · APIs · Data' },
    intro: {
      fr: 'Faire dialoguer des systèmes de façon fiable et sécurisée, modéliser les processus et garder le socle à jour.',
      en: 'Making systems talk to each other reliably and securely, modeling processes and keeping the foundations up to date.',
    },
    items: [
      {
        title: { fr: "Contrats d'API & intégration ESB", en: 'API contracts & ESB integration' },
        text: {
          fr: "Découpage de l'intégration ESB par marché, mocks d'API dans Docker (OpenAPI / Prism), authentification JWT, masquage des données sensibles. Maintenance pendant 2,5 ans des contrats d'API partagés (JSON Schema, OpenAPI) entre l'ERP, l'ESB et les partenaires.",
          en: 'Split ESB integration by market, set up API mocking in Docker (OpenAPI / Prism), implemented JWT authentication and sensitive-data masking, and maintained shared API contracts (JSON Schema, OpenAPI) for 2.5 years across ERP, ESB and third parties.',
        },
      },
      {
        title: { fr: 'Processus métier & machines à états', en: 'Business processes & state machines' },
        text: {
          fr: "Catalogue de services configurable (éligibilité, options, règles d'exception) branché directement sur une machine à états, couvert par des scénarios de test automatisés rejouables. Opérations critiques unitaires et en masse, fiabilisées avec la gestion des fuseaux horaires, des états et des scénarios de repli.",
          en: 'Configurable service catalogue (eligibility, option and exception rules) wired directly to a state machine, backed by replayable automated test scenarios. Critical single and bulk operations hardened with timezone handling, state management and fallback scenarios.',
        },
      },
      {
        title: { fr: 'Pipelines de données', en: 'Data pipelines' },
        text: {
          fr: 'Pipelines de traitement des données de mesure, publication des données vers des partenaires, gestion complète du cycle de vie des abonnements et endpoint REST générique.',
          en: 'Processing pipelines for measurement data, data publication to partners, full subscription lifecycle management and a generic REST endpoint.',
        },
      },
      {
        title: { fr: 'Migration Odoo 13 → 15', en: 'Odoo 13 → 15 migration' },
        text: { fr: "Pilotage d'une migration majeure : modules, vues, tests unitaires, forks OCA.", en: 'Led a major migration: modules, views, unit tests, OCA forks.' },
      },
      {
        title: { fr: "Gestion d'actifs", en: 'Asset management' },
        text: {
          fr: "Cycle de vie complet des actifs (imports en masse, journaux d'audit), exports comptables, prépaiement et planification des interventions.",
          en: 'Full asset lifecycle management (bulk imports, audit logs), accounting exports, prepayment and field service scheduling.',
        },
      },
    ],
    tags: ['OpenAPI', 'JSON Schema', 'JWT', 'Docker', 'Odoo', 'PostgreSQL', 'State machines', 'Data modeling'],
  },
  {
    id: 'ai',
    emoji: '◎',
    color: '#7c5cd6',
    short: { fr: 'IA & agents', en: 'AI & agents' },
    title: { fr: 'IA & orchestration multi-agents', en: 'AI Engineering & Multi-Agent Orchestration' },
    kicker: { fr: 'Agents · LLM · Garde-fous', en: 'Agents · LLM · Guardrails' },
    intro: {
      fr: 'Des agents LLM qui travaillent en parallèle, chacun dans son périmètre, avec des garde-fous solides et une validation humaine.',
      en: 'LLM agents working in parallel, each in its own sandbox, with solid guardrails and human validation.',
    },
    stats: [
      { value: '>50 %', label: { fr: 'des plans défectueux rejetés avant le code', en: 'of defective plans rejected before code' } },
      { value: '~50M', label: { fr: 'tokens économisés', en: 'tokens saved' } },
      { value: '250+', label: { fr: 'commentaires de revue seniors analysés', en: 'senior review comments distilled' } },
    ],
    items: [
      {
        title: { fr: 'Pipeline multi-agents « Fleet »', en: '"Fleet" multi-agent pipeline' },
        text: {
          fr: "Workflow d'agents LLM en parallèle sur des git worktrees isolés : recherche, revue adversariale du plan, développement isolé, CI locale, supervision desktop (PySide6 / Redis).",
          en: 'Parallel LLM agent workflow using isolated git worktrees: research, adversarial plan review, isolated dev, local CI execution, PySide6 / Redis desktop monitoring.',
        },
      },
      {
        title: { fr: 'Garde-fous & sécurité', en: 'Safety & quality guardrails' },
        text: {
          fr: 'Hooks git pour la sécurité des agents autonomes (détection de secrets, validation des push, permissions au moindre privilège) et checklist de revue IA tirée de plus de 250 commentaires de revue seniors.',
          en: 'Git hooks for autonomous agent safety (secret detection, push validation, least-privilege permissions) and an AI review checklist derived from 250+ senior review comments.',
        },
      },
      {
        title: { fr: 'Productivité & connaissance', en: 'Productivity & knowledge' },
        text: {
          fr: "Proxy d'optimisation de tokens, extension navigateur pour le contexte LLM, et skills d'équipe publiés sur une marketplace IA partagée avec mémoire d'agent persistante (SQLite).",
          en: 'Token optimization proxy, custom browser extension for LLM context, and team skills published to a shared AI marketplace with persistent agent memory (SQLite).',
        },
      },
      {
        title: { fr: 'Yoca AI Factory (projet perso)', en: 'Yoca AI Factory (side project)' },
        text: {
          fr: "Une « usine » IA pilotée par des GitHub Issues et Claude Code : rédaction des specs, développement, pull request, CI et base de connaissances RAG locale, sans clé d'API.",
          en: 'An AI "factory" driven by GitHub Issues and Claude Code: spec writing, development, pull request, CI and a local RAG knowledge base, with no API key.',
        },
      },
    ],
    tags: ['Claude API', 'LangChain', 'LangGraph', 'RAG', 'pgvector', 'Chroma', 'Qdrant', 'PySide6', 'Redis'],
  },
  {
    id: 'devops',
    emoji: '▶',
    color: '#3aa655',
    short: { fr: 'DevOps', en: 'DevOps' },
    title: { fr: 'DevOps & qualité', en: 'DevOps & Code Quality' },
    kicker: { fr: 'CI/CD · Tests · Qualité', en: 'CI/CD · Testing · Quality' },
    intro: {
      fr: 'Des pipelines qui tournent la nuit et des tests qui laissent des preuves.',
      en: 'Pipelines that run at night and tests that leave evidence behind.',
    },
    items: [
      {
        title: { fr: 'CI/CD', en: 'CI/CD' },
        text: {
          fr: "Pipelines GitLab CI nocturnes multi-clients générés automatiquement, webhooks d'alerte en cas d'échec, cherry-pick automatisé des releases.",
          en: 'Automatically generated multi-client nightly GitLab CI pipelines with failure webhooks and automated release cherry-picking.',
        },
      },
      {
        title: { fr: 'Qualité de code', en: 'Code quality' },
        text: { fr: 'Migration de toute la base de code vers le linter Ruff.', en: 'Codebase-wide migration to Ruff linting.' },
      },
      {
        title: { fr: 'Tests UI automatisés', en: 'Automated UI testing' },
        text: {
          fr: "Tests end-to-end Playwright avec horloge serveur contrôlable, comparaison visuelle, audits d'accessibilité (axe) et preuves vidéo annotées pour l'audit.",
          en: 'End-to-end Playwright tests with controllable server clocks, visual regression diffing, accessibility audits (axe) and annotated video evidence for auditing.',
        },
      },
    ],
    tags: ['GitLab CI', 'GitHub Actions', 'Playwright', 'axe', 'Ruff', 'Docker', 'Kubernetes', 'Ansible'],
  },
  {
    id: 'projects',
    emoji: '✦',
    color: '#e08a1e',
    short: { fr: 'R&D', en: 'R&D' },
    title: { fr: 'R&D · Projets perso', en: 'R&D · Side projects' },
    kicker: { fr: 'Ce que je construis à côté', en: 'What I build on the side' },
    items: [
      {
        title: { fr: 'Yoca AI Factory', en: 'Yoca AI Factory' },
        text: {
          fr: 'Usine IA pilotée par GitHub Issues et Claude Code, de la spec à la pull request.',
          en: 'AI factory driven by GitHub Issues and Claude Code, from spec to pull request.',
        },
      },
      {
        title: { fr: 'FireReach', en: 'FireReach' },
        text: {
          fr: 'Application web pour suivre un patrimoine immobilier et simuler un parcours FIRE (Python, Docker, multi-utilisateur), avec un prototype mobile en Expo.',
          en: 'Web app to track a real-estate portfolio and simulate a FIRE path (Python, Docker, multi-user), with a mobile prototype in Expo.',
        },
      },
      {
        title: { fr: 'Runway', en: 'Runway' },
        text: { fr: 'Jeu 3D en monde ouvert sous Godot 4, en cours de développement.', en: 'Open-world 3D game built with Godot 4, in development.' },
      },
      {
        title: { fr: 'Entreprenor 2.0', en: 'Entreprenor 2.0' },
        text: { fr: 'Module Odoo de gestion pour entrepreneurs : projets, facturation, CRM.', en: 'Odoo module for entrepreneurs: projects, invoicing, CRM.' },
      },
      {
        title: { fr: 'Odoo Infra', en: 'Odoo Infra' },
        text: { fr: "Déploiement d'Odoo avec Docker : Nginx multi-domaine, PostgreSQL, CI GitHub Actions.", en: 'Dockerised Odoo deployment: multi-domain Nginx, PostgreSQL, GitHub Actions CI.' },
      },
      {
        title: { fr: 'Trade-bot', en: 'Trade-bot' },
        text: { fr: 'Bot de trading crypto en Python et Docker.', en: 'Crypto trading bot in Python and Docker.' },
      },
      {
        title: { fr: 'Projets 42', en: '42 projects' },
        text: {
          fr: 'minishell (un shell en C), Philosophers (concurrence et threads), modules C++ 00 à 08.',
          en: 'minishell (a shell in C), Philosophers (concurrency and threads), C++ modules 00 to 08.',
        },
      },
    ],
  },
  {
    id: 'skills',
    emoji: '⌬',
    color: '#1f9bb8',
    short: { fr: 'Arbre techno', en: 'Tech tree' },
    title: { fr: 'Arbre techno', en: 'Tech tree' },
    kicker: { fr: 'Compétences débloquées', en: 'Unlocked skills' },
    groups: [
      { name: { fr: 'Langages', en: 'Languages' }, tags: ['Python', 'C', 'C++', 'Bash', 'HTML', 'CSS', 'XML'] },
      {
        name: { fr: 'IA', en: 'AI' },
        tags: ['Anthropic Claude API', 'LangChain', 'LangGraph', 'Autonomous agents', 'RAG', 'Function calling', 'pgvector', 'Chroma'],
      },
      { name: { fr: 'ERP & APIs', en: 'ERP & APIs' }, tags: ['Odoo', 'REST APIs', 'FastAPI'] },
      { name: { fr: 'DevOps & Cloud', en: 'DevOps & Cloud' }, tags: ['Docker', 'Kubernetes', 'Ansible', 'CI/CD'] },
      {
        name: { fr: 'Outils & systèmes', en: 'Tools & systems' },
        tags: ['Git', 'GitLab', 'Linux', 'Red Hat', 'Ubuntu', 'PostgreSQL', 'Shell', 'Multithreading', 'Data cleaning'],
      },
      {
        name: { fr: 'Data & conformité', en: 'Data & compliance' },
        tags: ['Data modeling & SQL', 'Data governance & mapping', 'RGPD / GDPR', 'OpenData'],
      },
      { name: { fr: 'Langues', en: 'Languages' }, tags: ['Français', 'English'] },
    ],
  },
  {
    id: 'journey',
    emoji: '≡',
    color: '#d64f7a',
    short: { fr: 'Parcours', en: 'Journey' },
    title: { fr: 'Parcours', en: 'Journey' },
    kicker: { fr: 'Journal de missions', en: 'Mission log' },
    items: [
      {
        title: { fr: 'Haulogy · Software Engineer / Architecte logiciel', en: 'Haulogy · Software Engineer / Software Architect' },
        meta: { fr: "Févr. 2022 → aujourd'hui", en: 'Feb 2022 → present' },
        text: {
          fr: "ERP Odoo / Python à grande échelle : architecture, intégrations, données, DevOps et IA. Domaine d'application : l'énergie (électricité et gaz).",
          en: 'Large-scale Odoo / Python ERP: architecture, integrations, data, DevOps and AI. Application domain: energy (electricity and gas).',
        },
      },
      {
        title: { fr: 'Web World SRL · Junior Software Developer', en: 'Web World SRL · Junior Software Developer' },
        meta: { fr: 'Mars 2021 → janv. 2022', en: 'Mar 2021 → Jan 2022' },
        text: {
          fr: "Personnalisation et extension des modules Odoo (ventes, stock, facturation) en Python et XML. Scripts SQL et pipelines d'import / export pour l'onboarding et le nettoyage des données clients sur PostgreSQL. Maintenance, correctifs et déploiements sur des environnements Linux de production et de staging.",
          en: 'Customised and extended Odoo core modules (sales, inventory, invoicing) in Python and XML. SQL scripts and import / export pipelines for client data onboarding and cleanup on PostgreSQL. Maintenance, bug fixing and deployments on Linux production and staging environments.',
        },
      },
      {
        title: { fr: 'École 42 · Bruxelles', en: '42 School · Brussels' },
        meta: { fr: '2018 → 2021', en: '2018 → 2021' },
        text: { fr: 'Programmation et informatique.', en: 'Programming and computer science.' },
      },
    ],
  },
  {
    id: 'contact',
    emoji: '⌁',
    color: '#d94b3d',
    short: { fr: 'Contact', en: 'Contact' },
    title: { fr: 'Contact', en: 'Contact' },
    kicker: { fr: 'Binche, Belgique', en: 'Binche, Belgium' },
    intro: {
      fr: "Un projet, un poste ou simplement envie d'échanger ? Écrivez-moi.",
      en: 'A project, a role, or just want to chat? Drop me a line.',
    },
    links: [
      { label: { fr: '✉ yossi.capelluto@gmail.com', en: '✉ yossi.capelluto@gmail.com' }, url: 'mailto:yossi.capelluto@gmail.com' },
      { label: { fr: 'in · LinkedIn', en: 'in · LinkedIn' }, url: 'https://www.linkedin.com/in/yossi-capelluto' },
      { label: { fr: '↓ Télécharger le CV (PDF)', en: '↓ Download CV (PDF)' }, url: 'cv-web.pdf' },
    ],
  },
];
