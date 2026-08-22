import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'en-US',
  title: 'Kef Yusuf',
  description:
    'Backend engineer building production-shaped systems in Go, Node.js and Laravel — with real auth, observability and delivery pipelines.',
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]],
  themeConfig: {
    nav: [
      { text: 'Home', link: '/' },
      { text: 'About', link: '/about' },
      { text: 'Projects', link: '/projects/' }
    ],
    sidebar: {
      '/projects/': [
        {
          text: 'Projects',
          items: [
            { text: 'Overview', link: '/projects/' },
            { text: 'go-rest-api', link: '/projects/go-rest-api' }
          ]
        }
      ]
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/kefyusuf' }],
    outline: { level: [2, 3] },
    footer: {
      message: 'Built with VitePress',
      copyright: 'Copyright © 2026 Kef Yusuf'
    }
  }
})
