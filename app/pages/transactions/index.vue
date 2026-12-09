<script setup lang="ts">
usePageMeta('Riwayat Transaksi', 'Riwayat penukaran dan perolehan bintang kamu.')

/* Transaction Row Shape From The Server, Stars Are Negative When Spent. */
interface TransactionRow {
  id: string
  description: string
  kind: string
  starAmount: number
  status: string
  createdAt: string
}

/* Transaction Table Columns, Header Stays Visible When The List Is Empty. */
const transactionTableColumns = [
  { accessorKey: 'createdAt', header: 'Tanggal' },
  { accessorKey: 'description', header: 'Keterangan' },
  { accessorKey: 'kind', header: 'Jenis' },
  { accessorKey: 'starAmount', header: 'Jumlah' },
  { accessorKey: 'status', header: 'Status' }
]

const { data: transactionList } = await useFetch<TransactionRow[]>('/api/transactions', { server: false, default: () => [] })

/* Show Times In The Player Time Zone, Never Raw UTC Text. */
const transactionRows = computed(() => (transactionList.value ?? []).map((transaction) => ({
  ...transaction,
  createdAt: new Date(transaction.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }),
  starAmount: `${transaction.starAmount} bintang`
})))
</script>

<template>
  <div>
    <!-- Transactions Heading. -->
    <div class="mb-6">
      <h1 class="font-display text-3xl font-semibold">
        Riwayat Transaksi
      </h1>
      <p class="mt-1 text-zinc-500 dark:text-zinc-400">
        Pembelian paket dan penukaran bintang yang sudah terjadi.
      </p>
    </div>

    <!-- Notice Shown Only While No Transaction Exists. -->
    <UAlert
      v-if="transactionRows.length === 0"
      color="neutral"
      variant="subtle"
      icon="i-lucide-receipt"
      title="Belum Ada Transaksi"
      description="Belum ada penukaran bintang yang tercatat. Pembayaran QRIS masih disiapkan, jadi pembelian paket belum bisa terjadi."
      class="mb-8"
    />

    <!-- Transaction Table, Header Visible With An Empty State Slot. -->
    <UCard class="arena-tactile-card">
      <UTable :data="transactionRows" :columns="transactionTableColumns">
        <template #empty>
          <div class="flex flex-col items-center gap-3 py-8 text-center">
            <UIcon name="i-lucide-receipt-text" class="size-10 text-zinc-300 dark:text-zinc-600" />
            <p class="font-medium">
              Belum ada transaksi
            </p>
            <p class="max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
              Transaksi toko akan tercatat di sini setelah pembelian paket atau penukaran bintang berhasil.
            </p>
            <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-shopping-cart" to="/shop">
              Buka Toko
            </UButton>
          </div>
        </template>
      </UTable>
    </UCard>
  </div>
</template>
