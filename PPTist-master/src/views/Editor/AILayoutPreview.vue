<template>
  <svg
    class="layout-preview-svg"
    viewBox="0 0 160 90"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    :class="{ 'active': active }"
  >
    <!-- Background of mini slide -->
    <rect width="160" height="90" rx="6" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />

    <!-- CLASSIC LAYOUT -->
    <g v-if="type === 'classic'">
      <!-- Mini Title -->
      <rect x="12" y="12" width="100" height="8" rx="2" fill="#CBD5E1" />
      <rect x="12" y="24" width="60" height="5" rx="1.5" fill="#E2E8F0" />
      <!-- Mini Content lines -->
      <rect x="12" y="38" width="136" height="6" rx="2" fill="#E2E8F0" />
      <rect x="12" y="48" width="136" height="6" rx="2" fill="#E2E8F0" />
      <rect x="12" y="58" width="100" height="6" rx="2" fill="#E2E8F0" />
    </g>

    <!-- SPLIT LAYOUT (2 Columns) -->
    <g v-else-if="type === 'split'">
      <!-- Mini Title -->
      <rect x="12" y="12" width="80" height="8" rx="2" fill="#CBD5E1" />
      <!-- Column 1 -->
      <rect x="12" y="28" width="64" height="48" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="20" y="36" width="48" height="5" rx="1.5" fill="#6366F1" fill-opacity="0.75" />
      <rect x="20" y="47" width="40" height="4" rx="1" fill="#E2E8F0" />
      <rect x="20" y="55" width="48" height="4" rx="1" fill="#E2E8F0" />
      <rect x="20" y="63" width="30" height="4" rx="1" fill="#E2E8F0" />
      <!-- Column 2 -->
      <rect x="84" y="28" width="64" height="48" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="92" y="36" width="48" height="5" rx="1.5" fill="#6366F1" fill-opacity="0.75" />
      <rect x="92" y="47" width="48" height="4" rx="1" fill="#E2E8F0" />
      <rect x="92" y="55" width="40" height="4" rx="1" fill="#E2E8F0" />
      <rect x="92" y="63" width="44" height="4" rx="1" fill="#E2E8F0" />
    </g>

    <!-- GRID 3 LAYOUT -->
    <g v-else-if="type === 'grid3'">
      <!-- Mini Title -->
      <rect x="12" y="10" width="70" height="6" rx="1.5" fill="#CBD5E1" />
      <!-- Card 1 -->
      <rect x="12" y="24" width="41" height="54" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="18" y="30" width="29" height="4" rx="1" fill="#6366F1" fill-opacity="0.8" />
      <rect x="18" y="40" width="24" height="3" rx="0.8" fill="#E2E8F0" />
      <rect x="18" y="47" width="29" height="3" rx="0.8" fill="#E2E8F0" />
      <rect x="18" y="54" width="20" height="3" rx="0.8" fill="#E2E8F0" />
      <!-- Card 2 -->
      <rect x="59.5" y="24" width="41" height="54" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="65.5" y="30" width="29" height="4" rx="1" fill="#6366F1" fill-opacity="0.8" />
      <rect x="65.5" y="40" width="29" height="3" rx="0.8" fill="#E2E8F0" />
      <rect x="65.5" y="47" width="20" height="3" rx="0.8" fill="#E2E8F0" />
      <rect x="65.5" y="54" width="25" height="3" rx="0.8" fill="#E2E8F0" />
      <!-- Card 3 -->
      <rect x="107" y="24" width="41" height="54" rx="4" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="113" y="30" width="29" height="4" rx="1" fill="#6366F1" fill-opacity="0.8" />
      <rect x="113" y="40" width="20" height="3" rx="0.8" fill="#E2E8F0" />
      <rect x="113" y="47" width="29" height="3" rx="0.8" fill="#E2E8F0" />
      <rect x="113" y="54" width="24" height="3" rx="0.8" fill="#E2E8F0" />
    </g>

    <!-- GRID 4 LAYOUT (2x2 Grid) -->
    <g v-else-if="type === 'grid4'">
      <!-- Mini Title -->
      <rect x="12" y="8" width="60" height="5" rx="1.5" fill="#CBD5E1" />
      <!-- Card 1 -->
      <rect x="12" y="20" width="64" height="28" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="18" y="26" width="30" height="3" rx="0.8" fill="#6366F1" fill-opacity="0.8" />
      <rect x="18" y="33" width="48" height="2" rx="0.5" fill="#E2E8F0" />
      <rect x="18" y="38" width="40" height="2" rx="0.5" fill="#E2E8F0" />
      <!-- Card 2 -->
      <rect x="84" y="20" width="64" height="28" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="90" y="26" width="30" height="3" rx="0.8" fill="#6366F1" fill-opacity="0.8" />
      <rect x="90" y="33" width="40" height="2" rx="0.5" fill="#E2E8F0" />
      <rect x="90" y="38" width="48" height="2" rx="0.5" fill="#E2E8F0" />
      <!-- Card 3 -->
      <rect x="12" y="54" width="64" height="28" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="18" y="60" width="30" height="3" rx="0.8" fill="#6366F1" fill-opacity="0.8" />
      <rect x="18" y="67" width="44" height="2" rx="0.5" fill="#E2E8F0" />
      <rect x="18" y="72" width="36" height="2" rx="0.5" fill="#E2E8F0" />
      <!-- Card 4 -->
      <rect x="84" y="54" width="64" height="28" rx="3" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1" />
      <rect x="90" y="60" width="30" height="3" rx="0.8" fill="#6366F1" fill-opacity="0.8" />
      <rect x="90" y="67" width="36" height="2" rx="0.5" fill="#E2E8F0" />
      <rect x="90" y="72" width="44" height="2" rx="0.5" fill="#E2E8F0" />
    </g>

    <!-- QUOTE LAYOUT -->
    <g v-else-if="type === 'quote'">
      <!-- Large quote mark -->
      <path d="M24 38C24 30.5 28.5 26 34 26C35.5 26 36.5 27 36.5 28.5C36.5 30 35 30.5 34 30.5C30.5 30.5 29 33 29 36C29 37.5 30 38 31.5 38C33.5 38 35 39.5 35 41.5C35 44 33 46 30 46C26 46 24 42.5 24 38ZM40 38C40 30.5 44.5 26 50 26C51.5 26 52.5 27 52.5 28.5C52.5 30 51 30.5 50 30.5C46.5 30.5 45 33 45 36C45 37.5 46 38 47.5 38C49.5 38 51 39.5 51 41.5C51 44 49 46 46 46C42 46 40 42.5 40 38Z" fill="#818CF8" fill-opacity="0.3" />
      <!-- Central big text lines -->
      <rect x="28" y="44" width="104" height="6" rx="2" fill="#6366F1" />
      <rect x="36" y="55" width="88" height="5" rx="1.5" fill="#CBD5E1" />
      <!-- Source line -->
      <rect x="68" y="70" width="24" height="4" rx="1" fill="#94A3B8" />
    </g>

    <!-- TIMELINE LAYOUT -->
    <g v-else-if="type === 'timeline'">
      <!-- Mini Title -->
      <rect x="12" y="8" width="60" height="5" rx="1.5" fill="#CBD5E1" />
      <!-- Horizontal Connecting Line -->
      <line x1="28" y1="42" x2="132" y2="42" stroke="#E2E8F0" stroke-width="2" stroke-dasharray="3 3" />
      
      <!-- Step 1 -->
      <circle cx="28" cy="42" r="5" fill="#6366F1" />
      <circle cx="28" cy="42" r="2" fill="#FFFFFF" />
      <rect x="14" y="52" width="28" height="4" rx="1.5" fill="#475569" />
      <rect x="16" y="60" width="24" height="3" rx="1" fill="#94A3B8" />

      <!-- Step 2 -->
      <circle cx="63" cy="42" r="5" fill="#6366F1" />
      <circle cx="63" cy="42" r="2" fill="#FFFFFF" />
      <rect x="49" y="52" width="28" height="4" rx="1.5" fill="#475569" />
      <rect x="51" y="60" width="24" height="3" rx="1" fill="#94A3B8" />

      <!-- Step 3 -->
      <circle cx="98" cy="42" r="5" fill="#6366F1" />
      <circle cx="98" cy="42" r="2" fill="#FFFFFF" />
      <rect x="84" y="52" width="28" height="4" rx="1.5" fill="#475569" />
      <rect x="86" y="60" width="24" height="3" rx="1" fill="#94A3B8" />

      <!-- Step 4 -->
      <circle cx="132" cy="42" r="5" fill="#6366F1" />
      <circle cx="132" cy="42" r="2" fill="#FFFFFF" />
      <rect x="118" y="52" width="28" height="4" rx="1.5" fill="#475569" />
      <rect x="120" y="60" width="24" height="3" rx="1" fill="#94A3B8" />
    </g>

    <!-- HERO LAYOUT -->
    <g v-else-if="type === 'hero'">
      <!-- Large Centered Title -->
      <rect x="24" y="26" width="112" height="12" rx="3" fill="#6366F1" />
      <rect x="40" y="44" width="80" height="8" rx="2" fill="#818CF8" />
      <!-- Subtitle -->
      <rect x="50" y="62" width="60" height="4" rx="1.5" fill="#CBD5E1" />
    </g>
  </svg>
</template>

<script lang="ts" setup>
import type { LayoutType } from '@/hooks/useAILayout'

defineProps<{
  type: LayoutType
  active: boolean
}>()
</script>

<style scoped>
.layout-preview-svg {
  width: 100%;
  height: 100%;
  transition: all 0.25s ease;
  display: block;
}

.layout-preview-svg.active rect:first-child {
  fill: #EEF2F6;
  stroke: #6366F1;
  stroke-width: 1.5px;
}
</style>
