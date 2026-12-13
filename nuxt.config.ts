import Database from 'better-sqlite3'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

function listPrerenderEntityRoutes() {
  const dbPath = resolve(process.env.TIWIKI_DB_PATH || resolve(process.cwd(), 'data/ti.db'))
  if (!existsSync(dbPath)) return []
  const sqlite = new Database(dbPath, { readonly: true })
  try {
    const teamIds = (sqlite.prepare(`
      SELECT DISTINCT team_id FROM (
        SELECT team_id FROM participants
        UNION
        SELECT team_id FROM placements
      )
    `).all() as Array<{ team_id: string }>).map((row) => `/teams/${row.team_id}`)
    const playerIds = (sqlite.prepare(`
      SELECT DISTINCT player_id FROM rosters
    `).all() as Array<{ player_id: string }>).map((row) => `/players/${row.player_id}`)
    return [...teamIds, ...playerIds]
  } finally {
    sqlite.close()
  }
}

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: process.env.NODE_ENV === 'development' },

  modules: ['@nuxtjs/tailwindcss','@vercel/speed-insights/nuxt'],

  css: ['@fontsource/cormorant-garamond/700.css', '~/assets/css/main.css'],

  // Flat component names: <AppHeader/> not <LayoutAppHeader/>, <TiCard/> not <TiTiCard/>
  components: [{ path: '~/components', pathPrefix: false }],

  runtimeConfig: {
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://tiwiki.vercel.app',
    },
  },

  hooks: {
    'pages:extend'(pages) {
      if (process.env.NODE_ENV !== 'production') return
      const adminIndex = pages.findIndex((page) => page.path === '/admin')
      if (adminIndex !== -1) pages.splice(adminIndex, 1)
    },
    'prerender:routes'(ctx) {
      for (const route of listPrerenderEntityRoutes()) {
        ctx.routes.add(route)
      }
    },
  },

  app: {
    // Subtle route crossfade (brand register: motion as voice, not noise).
    pageTransition: { name: 'page', mode: 'out-in' },
    head: {
      htmlAttrs: { lang: 'zh-CN', class: 'dark' },
      title: 'Ti 百科 — Dota2 国际邀请赛中文资料库',
      // Progressive enhancement: gates the reveal start-state behind html.js so
      // content ships visible when JS is off / in headless renderers.
      script: [
        { innerHTML: "document.documentElement.classList.add('js')", tagPosition: 'head' },
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        {
          name: 'description',
          content:
            '中文 Dota2 Ti（The International）历届赛事资料站，收录 Ti1~Ti15 基础资料、冠军、奖金池、参赛队伍、最终排名与中国战队表现。',
        },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  // SSG: crawl all internal links so every /ti/:id, /teams/:id, and /players/:id detail page is prerendered.
  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ['/', '/ti', '/china', '/rankings', '/teams', '/players', '/search', '/about', '/sitemap.xml', '/search-index.json'],
      ignore: ['/admin'],
    },
  },
})
