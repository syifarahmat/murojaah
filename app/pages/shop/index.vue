<script setup lang="ts">
useHead({ title: 'Toko dan Power Up ~ Murojaah' })

/* Paid Package Shape, One Time QRIS Purchase From The Shop Catalogue. */
interface PaidPackage {
  name: string
  price: number
  description: string
  benefit: string
  icon: string
  featured: boolean
}

/* Star Exchange Shape, Redeemable With Collected Stars, No Money Involved. */
interface StarExchange {
  name: string
  starCost: number
  description: string
  icon: string
}

/* One Time Purchase Packages, Prices Match The Reference Catalogue Exactly. */
const paidPackages: PaidPackage[] = [
  { name: 'Hafidz Pro VIP', price: 49000, description: 'Akses VIP seumur hidup untuk pemain serius.', benefit: 'Nyawa tak terbatas selamanya', icon: 'i-lucide-crown', featured: true },
  { name: 'Buka Seluruh 30 Juz', price: 50000, description: 'Buka Juz 1 sampai 29 di samping Juz 30 gratis.', benefit: 'Seluruh 114 surah terbuka', icon: 'i-lucide-book-open', featured: false },
  { name: 'Paket Komplit', price: 79000, description: 'Paket gabungan sekali bayar untuk akses penuh.', benefit: 'Rincian isi gabungan menyusul', icon: 'i-lucide-package', featured: false },
  { name: 'Kantong 300 Bintang', price: 15000, description: 'Tambah 300 bintang ke saldo untuk ditukar di toko.', benefit: '300 bintang langsung masuk saldo', icon: 'i-lucide-star', featured: false }
]

/* Star Exchange Catalogue, Prices In Stars, No Money Involved. */
const starExchanges: StarExchange[] = [
  { name: 'Isi Penuh Nyawa', starCost: 150, description: 'Pulihkan nyawa sampai penuh kembali.', icon: 'i-lucide-heart' },
  { name: 'Bekukan Istiqomah', starCost: 250, description: 'Jaga streak tetap aman saat satu hari terlewat.', icon: 'i-lucide-snowflake' },
  { name: 'Paket 5x Petunjuk Kata', starCost: 80, description: 'Lima petunjuk kata tambahan untuk arena.', icon: 'i-lucide-lightbulb' },
  { name: 'Peci Emas', starCost: 100, description: 'Penutup kepala emas untuk bot teman belajar.', icon: 'i-lucide-award' },
  { name: 'Kacamata Keren', starCost: 120, description: 'Kacamata keren untuk bot teman belajar.', icon: 'i-lucide-glasses' }
]

/* Honest Starting Balances, No Account Or Saved Progress Exists Yet. */
const starBalance = 0
const lifeBalance = 0
const maximumLives = 5

/* Coming Soon Modal State, Shared By Every Buy And Exchange Button. */
const selectedProductName = ref('')
const selectedProductKind = ref<'paid' | 'stars'>('paid')
const isComingSoonModalOpen = ref(false)

function openComingSoonModal(productName: string, productKind: 'paid' | 'stars') {
  selectedProductName.value = productName
  selectedProductKind.value = productKind
  isComingSoonModalOpen.value = true
}

function closeComingSoonModal() {
  isComingSoonModalOpen.value = false
}

function formatRupiah(price: number): string {
  return `Rp${price.toLocaleString('id-ID')}`
}
</script>

<template>
  <div>
    <!-- Shop Heading. -->
    <div class="mb-6">
      <h1 class="font-display text-3xl font-semibold">
        Toko dan Power Up
      </h1>
      <p class="mt-1 text-zinc-500 dark:text-zinc-400">
        Paket sekali bayar lewat QRIS dan penukaran bintang untuk power up.
      </p>
    </div>

    <!-- Honest Balance Summary, Zero Until An Account And Progress Exist. -->
    <div class="mb-6 grid gap-4 sm:grid-cols-2">
      <UCard class="arena-tactile-card">
        <div class="flex items-center gap-3">
          <span class="flex size-11 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40">
            <UIcon name="i-lucide-star" class="size-6 text-amber-500" />
          </span>
          <div>
            <p class="text-sm text-zinc-500 dark:text-zinc-400">
              Bintang Kamu
            </p>
            <p class="text-2xl font-bold tabular-nums">
              {{ starBalance }}
            </p>
          </div>
        </div>
      </UCard>
      <UCard class="arena-tactile-card">
        <div class="flex items-center gap-3">
          <span class="flex size-11 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-900/40">
            <UIcon name="i-lucide-heart" class="size-6 text-rose-500" />
          </span>
          <div>
            <p class="text-sm text-zinc-500 dark:text-zinc-400">
              Nyawa
            </p>
            <p class="text-2xl font-bold tabular-nums">
              {{ lifeBalance }} dari {{ maximumLives }}
            </p>
          </div>
        </div>
      </UCard>
    </div>

    <!-- Honest Notice That QRIS Checkout Is Not Built Yet. -->
    <UAlert
      color="warning"
      variant="subtle"
      icon="i-lucide-info"
      title="Pembayaran QRIS Segera Hadir"
      description="Checkout belum dibuat dan provider QRIS belum dipilih, jadi belum ada pembelian yang bisa diproses. Tidak ada data pembayaran yang diminta di halaman ini."
      class="mb-8"
    />

    <!-- One Time Purchase Packages. -->
    <div class="mb-4 flex items-center justify-between gap-3">
      <h2 class="font-display text-xl font-semibold">
        Paket Sekali Bayar
      </h2>
      <UBadge color="primary" variant="subtle">
        Sekali Bayar
      </UBadge>
    </div>
    <div class="mb-10 grid gap-4 sm:grid-cols-2">
      <UCard
        v-for="paidPackage in paidPackages"
        :key="paidPackage.name"
        class="arena-tactile-card"
        :class="paidPackage.featured ? 'arena-tactile-card-featured' : ''"
      >
        <div class="flex items-start gap-3">
          <span class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/40">
            <UIcon :name="paidPackage.icon" class="size-6 text-emerald-700 dark:text-emerald-400" />
          </span>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <p class="font-bold">
                {{ paidPackage.name }}
              </p>
              <UBadge v-if="paidPackage.featured" color="warning" variant="subtle">
                Paling Laris
              </UBadge>
            </div>
            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {{ paidPackage.description }}
            </p>
            <p class="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              {{ paidPackage.benefit }}
            </p>
          </div>
        </div>
        <template #footer>
          <div class="flex items-center justify-between gap-3">
            <p class="font-display text-2xl font-semibold tabular-nums">
              {{ formatRupiah(paidPackage.price) }}
            </p>
            <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-shopping-cart" @click="openComingSoonModal(paidPackage.name, 'paid')">
              Beli
            </UButton>
          </div>
        </template>
      </UCard>
    </div>

    <!-- Instant Life Refill, Price Not Shown By The Reference. -->
    <h2 class="mb-4 font-display text-xl font-semibold">
      Isi Ulang Nyawa Instan
    </h2>
    <UCard class="arena-tactile-card mb-10">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <span class="flex size-11 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-900/40">
            <UIcon name="i-lucide-heart-pulse" class="size-6 text-rose-500" />
          </span>
          <div>
            <p class="font-bold">
              Isi Ulang 5 Nyawa
            </p>
            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Lima nyawa langsung pulih lewat QRIS.
            </p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <UBadge color="neutral" variant="subtle">
            Harga Menyusul
          </UBadge>
          <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-shopping-cart" @click="openComingSoonModal('Isi Ulang 5 Nyawa', 'paid')">
            Beli
          </UButton>
        </div>
      </div>
    </UCard>

    <!-- Star Exchanges, No Money Involved. -->
    <div class="mb-4 flex items-center justify-between gap-3">
      <h2 class="font-display text-xl font-semibold">
        Tukar Bintang
      </h2>
      <UBadge color="warning" variant="subtle">
        Bintang Kamu {{ starBalance }}
      </UBadge>
    </div>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <UCard v-for="starExchange in starExchanges" :key="starExchange.name" class="arena-tactile-card">
        <div class="flex items-start gap-3">
          <span class="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40">
            <UIcon :name="starExchange.icon" class="size-6 text-amber-600 dark:text-amber-400" />
          </span>
          <div class="min-w-0">
            <p class="font-bold">
              {{ starExchange.name }}
            </p>
            <p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {{ starExchange.description }}
            </p>
          </div>
        </div>
        <template #footer>
          <div class="flex items-center justify-between gap-3">
            <p class="inline-flex items-center gap-1 font-bold tabular-nums">
              <UIcon name="i-lucide-star" class="text-amber-500" />
              {{ starExchange.starCost }} bintang
            </p>
            <UButton class="arena-tactile-button arena-tactile-button-secondary" icon="i-lucide-repeat" @click="openComingSoonModal(starExchange.name, 'stars')">
              Tukar
            </UButton>
          </div>
        </template>
      </UCard>
    </div>

    <!-- Coming Soon Dialog, Honest Status For Every Buy And Exchange Button. -->
    <UModal v-model:open="isComingSoonModalOpen" title="Segera Hadir">
      <template #body>
        <p class="text-sm text-zinc-500 dark:text-zinc-400">
          <template v-if="selectedProductKind === 'paid'">
            Pembelian {{ selectedProductName }} belum bisa diproses karena pembayaran QRIS masih disiapkan. Harga di atas adalah harga katalog, bukan tagihan.
          </template>
          <template v-else>
            Penukaran {{ selectedProductName }} belum bisa diproses karena fitur penukaran bintang masih disiapkan dan saldo bintang masih 0.
          </template>
        </p>
        <p class="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
          Tidak ada data pembayaran yang diminta di halaman ini.
        </p>
      </template>
      <template #footer>
        <div class="flex justify-end">
          <UButton class="arena-tactile-button arena-tactile-button-emerald" @click="closeComingSoonModal">
            Mengerti
          </UButton>
        </div>
      </template>
    </UModal>
  </div>
</template>
