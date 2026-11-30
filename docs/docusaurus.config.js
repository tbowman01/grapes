// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import {themes as prismThemes} from 'prism-react-renderer';
import repoInfoModule from './repo-info.cjs';

// Provider-neutral repository links (GitHub or GitLab); see repo-info.cjs.
const repo = repoInfoModule.getRepoInfo();

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'GRAPES Hub',
  tagline: 'Git Remote AI Powered Evaluation Solution',
  favicon: 'img/favicon.ico',

  // Set the production url of your site here. CI sets DOCS_URL / DOCS_BASE_URL
  // for GitLab Pages (see .gitlab/ci/docs.yml); defaults target GitHub Pages.
  url: process.env.DOCS_URL || 'https://tbowman01.github.io',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub/GitLab Pages project sites it is usually '/<projectName>/'
  baseUrl: process.env.DOCS_BASE_URL || '/grapes/',

  // Pages deployment config (used by `docusaurus deploy` on GitHub only).
  organizationName: 'tbowman01',
  projectName: 'grapes',

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          editUrl: repo.editUrl,
        },
        blog: {
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          editUrl: repo.editUrl,
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/grapes-social-card.jpg',
      navbar: {
        title: '🍇 GRAPES Hub',
        logo: {
          alt: 'GRAPES Hub Logo',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'tutorialSidebar',
            position: 'left',
            label: 'Documentation',
          },
          {to: '/blog', label: 'Blog', position: 'left'},
          {
            href: repo.repoUrl,
            label: repo.label,
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              {
                label: 'Getting Started',
                to: '/docs/intro',
              },
              {
                label: 'Roadmap',
                to: '/docs/roadmap',
              },
              {
                label: 'ADRs',
                to: '/docs/adr',
              },
            ],
          },
          {
            title: 'Community',
            items: [
              // GitHub Discussions has no GitLab equivalent.
              ...(repo.discussionsUrl
                ? [{label: 'GitHub Discussions', href: repo.discussionsUrl}]
                : []),
              {
                label: 'Issues',
                href: repo.issuesUrl,
              },
            ],
          },
          {
            title: 'More',
            items: [
              {
                label: 'Blog',
                to: '/blog',
              },
              {
                label: repo.label,
                href: repo.repoUrl,
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} GRAPES Hub. Built with Docusaurus.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash', 'json', 'yaml', 'docker', 'python'],
      },
      colorMode: {
        defaultMode: 'light',
        disableSwitch: false,
        respectPrefersColorScheme: true,
      },
    }),
};

export default config;
