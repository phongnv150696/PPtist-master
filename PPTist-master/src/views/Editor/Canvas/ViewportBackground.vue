<template>
  <div 
    class="viewport-background"
    :style="backgroundStyle"
  >
    <GridLines v-if="gridLineSize" />
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useMainStore, useSlidesStore } from '@/store'
import type { SlideBackground } from '@/types/slides'
import GridLines from './GridLines.vue'
import useSlideBackgroundStyle from '@/hooks/useSlideBackgroundStyle'

const { gridLineSize } = storeToRefs(useMainStore())
const { currentSlide } = storeToRefs(useSlidesStore())
const background = computed<SlideBackground | undefined>(() => currentSlide.value?.background)

const { backgroundStyle } = useSlideBackgroundStyle(background)
</script>

<style lang="scss" scoped>
.viewport-background {
  width: 100%;
  height: 100%;
  background-position: center;
  position: absolute;
  image-rendering: -webkit-optimize-contrast;
  background-size: cover;
  -webkit-backface-visibility: hidden;
  backface-visibility: hidden;
  transform: translateZ(0);
  filter: saturate(1.1) contrast(1.05) blur(0.2px); /* Làm mượt nhẹ để khử lốm đốm */
}
.viewport-background::after {
  content: '';
  @include absolute-0();
  background: rgba(255, 255, 255, 0.03); /* Lớp phủ cực mỏng để làm dịu các vùng vỡ hạt */
  pointer-events: none;
}
</style>
