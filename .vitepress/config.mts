import { defineConfig } from 'vitepress'
import links from '../links.json'
import { linkNames, resolveDeep } from '../tools/lib/links.mjs'

export default defineConfig({
  lang: 'en-US',
  title: 'Kef Yusuf',
  description:
    'Backend engineer building systems in Go, Python, Node.js and Laravel, with tests, observability and clear limits.',
  srcExclude: ['tools/**', 'standards/**'],
  // Pages write link:<name>; links.json holds the address. See tools/README.md.
  markdown: { config: (md) => linkNames(md, links) },
  transformPageData: (page) => ({ frontmatter: resolveDeep(page.frontmatter, links) }),
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: 'Kef Yusuf — Backend Engineer' }],
    ['meta', { property: 'og:description', content: 'Production-shaped Go, Node.js and Laravel systems with real auth, observability and delivery pipelines.' }],
    ['meta', { property: 'og:url', content: 'https://kefyusuf.github.io/' }],
    ['meta', { property: 'og:image', content: 'https://kefyusuf.github.io/og.png' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: 'Kef Yusuf — Backend Engineer' }],
    ['meta', { name: 'twitter:description', content: 'Production-shaped Go, Node.js and Laravel systems with real auth, observability and delivery pipelines.' }],
    ['meta', { name: 'twitter:image', content: 'https://kefyusuf.github.io/og.png' }]
  ],
  themeConfig: {
    nav: [
      { text: 'Home', link: '/' },
      { text: 'About', link: '/about' },
      { text: 'Projects', link: '/projects/' },
      { text: 'Notes', link: '/blog/' }
    ],
    sidebar: {
      '/projects/': [
        {
          text: 'Projects',
          items: [
            { text: 'Overview', link: '/projects/' },
            { text: 'RetailOps AI', link: '/projects/retailops' },
            { text: 'go-rest-api', link: '/projects/go-rest-api' },
            { text: 'search-memory-mcp', link: '/projects/search-memory-mcp' },
            { text: 'llm-terminal', link: '/projects/llm-terminal' },
            { text: 'winscp-filezilla-migrator', link: '/projects/winscp-filezilla-migrator' },
            { text: 'local-websearch-mcp (archived)', link: '/projects/local-websearch-mcp' }
          ]
        }
      ],
      '/blog/': [
        {
          text: 'Notes',
          items: [
            { text: 'Overview', link: '/blog/' },
            { text: 'Shipping an API in twelve reviewable layers', link: '/blog/twelve-layers' },
            { text: 'From tag to traffic', link: '/blog/from-tag-to-traffic' }
          ]
        }
      ]
    },
    socialLinks: [{ icon: 'github', link: links.github }],
    outline: { level: [2, 3] },
    footer: {
      message: 'Built with VitePress',
      copyright: 'Copyright © 2026 Kef Yusuf'
    }
  }
})
