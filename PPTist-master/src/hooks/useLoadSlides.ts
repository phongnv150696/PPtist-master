import { ref, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useSlidesStore } from '@/store'

export default () => {
  const { slides } = storeToRefs(useSlidesStore())

  const timer = ref<number | null>(null)
  const slidesLoadLimit = ref(50)

  // Tối ưu hóa: Sử dụng cơ chế "Sliding Window" để chỉ render các slide gần slide hiện tại
  // Điều này giúp xử lý hàng trăm slide mà không bị lag
  const { slideIndex } = storeToRefs(useSlidesStore())
  
  const isSlideVisible = (index: number) => {
    // Luôn load 50 slide đầu tiên để đảm bảo trải nghiệm ban đầu
    if (index < 50) return true
    
    // Load các slide xung quanh slide đang chọn (trong khoảng +/- 20 slide)
    const windowSize = 20
    if (Math.abs(index - slideIndex.value) <= windowSize) return true
    
    // Các slide đã được load trước đó (trong giới hạn slidesLoadLimit)
    if (index < slidesLoadLimit.value) return true
    
    return false
  }

  const loadSlide = () => {
    if (slides.value.length > slidesLoadLimit.value) {
      timer.value = setTimeout(() => {
        // Tăng dần giới hạn load nhưng chậm lại để tránh treo UI
        slidesLoadLimit.value = slidesLoadLimit.value + 15
        loadSlide()
      }, 800)
    }
  }

  onMounted(loadSlide)

  onUnmounted(() => {
    if (timer.value) clearTimeout(timer.value)
  })

  return {
    slidesLoadLimit,
    isSlideVisible,
  }
}