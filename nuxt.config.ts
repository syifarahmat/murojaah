/* Single Page App Because Every Page Except Login Needs A Logged In Player And Nothing Needs Search Indexing. */
export default defineNuxtConfig({
  ssr: false,

  modules: [
    '@nuxt/ui'
  ],

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  colorMode: {
    preference: 'light'
  },

  runtimeConfig: {
    public: {
      siteUrl: 'http://localhost:3000'
    }
  },

  compatibilityDate: '2026-06-30'
})
