<template>
  <header
    class="sticky top-0 z-40 border-b border-edge bg-bg-main/85 backdrop-blur-md"
  >
    <div class="mx-auto flex h-14 max-w-shell items-center gap-3 px-4">
      <NuxtLink to="/" class="flex min-h-11 items-center gap-2">
        <span
          class="ti-wordmark grid h-8 w-8 place-items-center rounded-md bg-gold text-sm text-bg-main"
          >Ti</span
        >
        <span class="text-base font-bold tracking-wide text-ink-main"
          ><span class="ti-wordmark text-lg">Ti</span> 百科</span
        >
      </NuxtLink>

      <nav aria-label="主导航" class="ml-auto hidden items-center gap-5 text-sm lg:flex">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="text-ink-muted transition-colors hover:text-gold"
          active-class="!text-gold"
          >{{ l.label }}</NuxtLink
        >
        <button
          type="button"
          class="inline-flex min-h-9 items-center gap-2 rounded-lg border border-edge bg-bg-card/80 px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-gold/60 hover:text-ink-main"
          aria-label="打开快速搜索"
          @click="openSearch"
        >
          <Icon name="search" :size="14" />
          <span>搜索</span>
          <kbd class="rounded border border-edge bg-bg-subtle px-1 py-0.5 font-mono text-[10px]">⌘K</kbd>
        </button>
      </nav>

      <div class="ml-auto flex items-center gap-1 lg:hidden">
        <button
          type="button"
          class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-gold"
          aria-label="打开快速搜索"
          @click="openSearch"
        >
          <Icon name="search" :size="19" />
        </button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
const { open: openSearch } = useCommandSearch()

const links = [
  { to: '/ti', label: '历届赛事' },
  { to: '/china', label: '中国战队' },
  { to: '/rankings', label: '榜单' },
  { to: '/teams', label: '战队' },
  { to: '/players', label: '选手' },
]
</script>
