<script setup lang="ts">
/* Site Wide Head, Icons, Manifest, Theme Colour, And Social Card Defaults, Pages only Override Title And Description. */
const runtimeConfig = useRuntimeConfig()
const siteUrl = runtimeConfig.public.siteUrl as string

useHead({
  htmlAttrs: {
    lang: 'id'
  },
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    { name: 'application-name', content: 'Murojaah' },
    { name: 'apple-mobile-web-app-title', content: 'Murojaah' },
    { name: 'apple-mobile-web-app-capable', content: 'yes' },
    { name: 'mobile-web-app-capable', content: 'yes' },
    { name: 'theme-color', content: '#157a4b', media: '(prefers-color-scheme: light)' },
    { name: 'theme-color', content: '#0c1f18', media: '(prefers-color-scheme: dark)' },
    { name: 'format-detection', content: 'telephone=no' },
    { name: 'robots', content: 'noindex, nofollow' }
  ],
  link: [
    { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
    { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: '48x48' },
    { rel: 'apple-touch-icon', href: '/appletouchicon.png', sizes: '180x180' },
    { rel: 'manifest', href: '/manifest.webmanifest' }
  ]
})

useSeoMeta({
  title: 'Murojaah',
  description: 'Belajar menghafal Al-Quran Juz 30 dengan cara bermain.',
  ogSiteName: 'Murojaah',
  ogType: 'website',
  ogLocale: 'id_ID',
  ogImage: `${siteUrl}/icon512.png`,
  ogImageWidth: 512,
  ogImageHeight: 512,
  ogImageAlt: 'Logo Murojaah',
  twitterCard: 'summary',
  twitterImage: `${siteUrl}/icon512.png`
})
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
