<template>
  <ClientOnly>
    <Teleport to="body">
      <Transition name="cmd">
        <div
          v-if="isOpen"
          class="fixed inset-0 z-[80] flex items-start justify-center bg-bg-main/80 px-3 pt-[10vh] backdrop-blur-sm sm:px-4"
          role="dialog"
          aria-modal="true"
          aria-label="快速搜索 Ti 百科"
          @click.self="close"
        >
          <div class="cmd-panel w-full max-w-xl overflow-hidden rounded-xl border border-edge bg-bg-card">
            <div class="flex items-center gap-2.5 border-b border-edge px-3.5 py-3">
              <Icon name="search" :size="17" class="shrink-0 text-gold" />
              <input
                ref="inputEl"
                v-model="q"
                type="text"
                role="searchbox"
                inputmode="search"
                autocomplete="off"
                spellcheck="false"
                placeholder="搜届次、战队、选手或中文外号（如 Ti6、老干爹、萧瑟、雪碧）…"
                class="min-w-0 flex-1 bg-transparent text-sm text-ink-main placeholder:text-ink-muted/70 focus:outline-none"
                @keydown.down.prevent="move(1)"
                @keydown.up.prevent="move(-1)"
                @keydown.enter.prevent="selectActive"
                @keydown.esc.prevent="close"
              >
              <button
                type="button"
                class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-bg-subtle hover:text-ink-main"
                aria-label="关闭搜索"
                @click="close"
              >
                <Icon name="close" :size="16" />
              </button>
            </div>

            <div class="max-h-[60vh] overflow-y-auto p-2">
              <template v-if="!q.trim()">
                <p class="px-2.5 py-1.5 text-[11px] font-medium text-ink-muted">热门直达</p>
                <ul class="space-y-0.5">
                  <li v-for="(item, idx) in shortcuts" :key="item.href">
                    <button
                      type="button"
                      class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors"
                      :class="activeIdx === idx ? 'bg-bg-subtle text-gold' : 'text-ink-main hover:bg-bg-subtle/70'"
                      @mouseenter="activeIdx = idx"
                      @click="go(item.href)"
                    >
                      <div class="min-w-0">
                        <p class="truncate text-sm font-bold">{{ item.label }}</p>
                        <p class="truncate text-xs text-ink-muted">{{ item.desc }}</p>
                      </div>
                      <span class="chip shrink-0">{{ item.badge }}</span>
                    </button>
                  </li>
                </ul>
              </template>

              <div v-else-if="loading && !index.length" class="px-4 py-8 text-center text-sm text-ink-muted">
                正在载入本地索引…
              </div>

              <div v-else-if="!results.length" class="px-4 py-8 text-center text-sm text-ink-muted">
                未找到「{{ q }}」的匹配条目。
              </div>

              <ul v-else class="space-y-0.5">
                <li v-for="(entry, idx) in results" :key="entry.id">
                  <button
                    type="button"
                    class="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors"
                    :class="activeIdx === idx ? 'bg-bg-subtle' : 'hover:bg-bg-subtle/70'"
                    @mouseenter="activeIdx = idx"
                    @click="go(entry.href)"
                  >
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2">
                        <span class="chip text-[10px]">{{ kindLabel[entry.kind] }}</span>
                        <span class="truncate text-sm font-bold" :class="activeIdx === idx ? 'text-gold' : 'text-ink-main'">{{ entry.label }}</span>
                      </div>
                      <p class="mt-0.5 truncate text-xs text-ink-muted">{{ entry.description }}</p>
                    </div>
                    <span v-if="entry.badge" class="chip shrink-0 text-[10px]" :class="entry.isChina ? 'chip-red' : ''">{{ entry.badge }}</span>
                  </button>
                </li>
              </ul>
            </div>

            <div class="flex items-center justify-between border-t border-edge bg-bg-main/50 px-3.5 py-2 text-[11px] text-ink-muted">
              <div class="hidden items-center gap-3 sm:flex">
                <span><kbd class="rounded border border-edge px-1 font-mono">↑↓</kbd> 选择</span>
                <span><kbd class="rounded border border-edge px-1 font-mono">Enter</kbd> 打开</span>
                <span><kbd class="rounded border border-edge px-1 font-mono">Esc</kbd> 关闭</span>
              </div>
              <NuxtLink
                :to="q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search'"
                class="ml-auto text-xs font-medium text-gold hover:underline"
                @click="close"
              >
                打开完整搜索页 →
              </NuxtLink>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </ClientOnly>
</template>

<script setup lang="ts">
import { rankSearchResults, useCommandSearch } from '~/composables/useCommandSearch'

const router = useRouter()
const { isOpen, index, loading, open, close, toggle } = useCommandSearch()

const q = ref('')
const activeIdx = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)

const kindLabel = { tournament: '赛事', team: '战队', player: '选手' } as const

const shortcuts = [
  { label: 'Ti15 · 第十五届国际邀请赛', desc: '2026 上海 · Team Spirit 三冠加冕', href: '/ti/15', badge: '最新' },
  { label: 'Ti6 · 第六届国际邀请赛', desc: '2016 西雅图 · Wings Gaming 护国神翼', href: '/ti/6', badge: '🇨🇳 冠军' },
  { label: 'Team Spirit', desc: '三届 Ti 冠军王朝（Ti10 / Ti12 / Ti15）', href: '/teams/team-spirit', badge: '3 冠战队' },
  { label: 'PSG.LGD', desc: 'Ti8 亚军 · Ti9 季军 · Ti10 亚军', href: '/teams/psglgd', badge: '🇨🇳 中国战队' },
  { label: 'Ame', desc: '中国核心一号位 · 参赛 8 届 Ti', href: '/players/ame', badge: '🇨🇳 选手' },
  { label: '中国战队专题', desc: '历届中国战队 Ti 完整战绩与夺冠历程', href: '/china', badge: '专题' },
]

const results = computed(() => rankSearchResults(index.value, q.value, 12))
const itemCount = computed(() => (q.value.trim() ? results.value.length : shortcuts.length))

watch(q, () => {
  activeIdx.value = 0
})

watch(isOpen, async (opened) => {
  if (opened) {
    q.value = ''
    activeIdx.value = 0
    await nextTick()
    inputEl.value?.focus()
  }
})

function move(delta: number) {
  if (!itemCount.value) return
  activeIdx.value = (activeIdx.value + delta + itemCount.value) % itemCount.value
}

function go(href: string) {
  close()
  router.push(href)
}

function selectActive() {
  if (!q.value.trim()) {
    const target = shortcuts[activeIdx.value]
    if (target) go(target.href)
    return
  }
  const target = results.value[activeIdx.value]
  if (target) go(target.href)
}

function onGlobalKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    toggle()
    return
  }
  if (e.key === 'Escape' && isOpen.value) {
    e.preventDefault()
    close()
    return
  }
  // Open on `/` when not typing inside an input/textarea/select or on pages with their own `/` search input.
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isOpen.value) {
    const el = e.target as HTMLElement | null
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return
    if (router.currentRoute.value.path === '/ti' || router.currentRoute.value.path === '/search') return
    e.preventDefault()
    open()
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown))
</script>

<style scoped>
.cmd-panel {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
}
.cmd-enter-active,
.cmd-leave-active {
  transition: opacity 150ms var(--ease-out-quart);
}
.cmd-enter-from,
.cmd-leave-to {
  opacity: 0;
}
</style>
