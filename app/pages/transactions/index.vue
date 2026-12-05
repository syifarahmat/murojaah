<script setup lang="ts">
useHead({ title: 'Riwayat Transaksi ~ Murojaah' })

/* Transaction Table Column Shape For The Nuxt UI Table. */
interface TransactionTableColumn {
  accessorKey: string
  header: string
}

/* Transaction Table Columns, Header Stays Visible When The List Is Empty. */
const transactionTableColumns: TransactionTableColumn[] = [
  { accessorKey: 'date', header: 'Tanggal' },
  { accessorKey: 'description', header: 'Keterangan' },
  { accessorKey: 'type', header: 'Jenis' },
  { accessorKey: 'amount', header: 'Jumlah' },
  { accessorKey: 'status', header: 'Status' }
]

/* Honest Empty Transaction List, No Purchase Or Exchange Has Happened Yet. */
const transactionRows: Record<string, string>[] = []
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

    <!-- Honest Notice That No Transaction Exists Yet. -->
    <UAlert
      color="neutral"
      variant="subtle"
      icon="i-lucide-receipt"
      title="Belum Ada Transaksi"
      description="Belum ada pembelian atau penukaran bintang yang tercatat. Pembayaran QRIS masih disiapkan, jadi belum ada transaksi yang bisa terjadi."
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
