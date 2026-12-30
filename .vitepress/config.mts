import { defineConfig } from 'vitepress'
import links from '../links.json'
import { linkNames, resolveDeep } from '../scripts/lib/links.mjs'

const siteUrl = 'https://kefyusuf.github.io'

// Matches the links VitePress generates and the sitemap: /, /projects/, /about.html
const pageUrl = (page: string) =>
  `${siteUrl}/${page.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '.html')}`

export default defineConfig({
  lang: 'en-US',
  title: 'Kef Yusuf',
  description:
    'Backend engineer building systems in Go, Python, Node.js and Laravel, with tests, observability and clear limits.',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]],
  srcExclude: ['README.md', 'scripts/**', 'standards/**'],
  // Pages write link:<name>; links.json holds the address. See scripts/README.md.
  markdown: { config: (md) => linkNames(md, links) },
  transformPageData: (page) => ({ frontmatter: resolveDeep(page.frontmatter, links) }),
  sitemap: { hostname: siteUrl },
  transformHead({ page, title, description }) {
    if (page === '404.md') return []
    const url = pageUrl(page)
    const type = page.startsWith('blog/') && !page.endsWith('index.md') ? 'article' : 'website'
    return [
      ['link', { rel: 'canonical', href: url }],
      ['meta', { property: 'og:site_name', content: 'Kef Yusuf' }],
      ['meta', { property: 'og:type', content: type }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:image', content: `${siteUrl}/og.png` }],
      ['meta', { property: 'og:image:width', content: '1200' }],
      ['meta', { property: 'og:image:height', content: '630' }],
      ['meta', { property: 'og:image:alt', content: 'Kef Yusuf, Backend Engineer' }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }]
    ]
  },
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
