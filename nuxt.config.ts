const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://bookalacarte.web.app'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  modules: ['@nuxt/ui'],

  css: ['~/assets/css/main.css'],

  ui: {
    colorMode: false,
    fonts: false,
  },

  icon: {
    clientBundle: {
      scan: {
        globInclude: ['**/*.{vue,ts,js}'],
      },
      icons: [
        'lucide:arrow-left',
        'lucide:arrow-right',
        'lucide:book-open',
        'lucide:brain',
        'lucide:check',
        'lucide:chevron-right',
        'lucide:compass',
        'lucide:dices',
        'lucide:download',
        'lucide:drama',
        'lucide:external-link',
        'lucide:eye',
        'lucide:file-text',
        'lucide:hard-drive',
        'lucide:languages',
        'lucide:library',
        'lucide:loader-circle',
        'lucide:moon',
        'lucide:rocket',
        'lucide:scroll-text',
        'lucide:search',
        'lucide:smile',
        'lucide:sparkles',
        'lucide:users',
        'lucide:x',
      ],
    },
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },

  runtimeConfig: {
    public: {
      siteUrl,
      siteName: 'Book a la Carte',
    },
  },

  nitro: {
    preset: 'static',
    prerender: {
      routes: ['/'],
      crawlLinks: false,
    },
  },

  routeRules: {
    '/': { prerender: true },
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'en',
      },
      title: 'Book a la Carte — Digital Bookshelf & Free PDF Library',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#6b4526' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Nunito:wght@400;600;700&display=swap',
        },
      ],
    },
  },
})
