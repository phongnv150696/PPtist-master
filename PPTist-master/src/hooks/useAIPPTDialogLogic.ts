import { ref, computed, onMounted } from 'vue'
import { useMainStore, useSlidesStore } from '@/store'
import { useI18n } from 'vue-i18n'
import message from '@/utils/message'
import api from '@/services'
import useAIPPT from '@/hooks/useAIPPT'

export const useAIPPTDialogLogic = () => {
  const { t } = useI18n()
  const mainStore = useMainStore()
  const slidesStore = useSlidesStore()
  const { presetImgPool, AIPPT: renderAIPPT, resetAIPPTSession } = useAIPPT()

  const step = ref<'input' | 'outline' | 'template' | 'generating'>('input')
  const loading = ref(false)
  const generationProgress = ref(0)
  const generationStatus = ref('')
  
  // Các trạng thái cấu hình
  const showSettings = ref(false)
  const showApiKeys = ref(false)
  const style = ref('thanh_lich')
  const img = ref('high_quality')
  
  const handleImportImages = () => { /* Logic tải ảnh */ }
  const handleClearLibrary = () => { /* Logic xóa thư viện */ }

  const createOutline = async () => {
    // Logic tạo dàn ý từ văn bản
    step.value = 'outline'
  }

  const finalStepToTemplate = () => {
    step.value = 'template'
  }

  return {
    step,
    loading,
    generationProgress,
    generationStatus,
    showSettings,
    showApiKeys,
    style,
    img,
    handleImportImages,
    handleClearLibrary,
    createOutline,
    finalStepToTemplate
  }
}
