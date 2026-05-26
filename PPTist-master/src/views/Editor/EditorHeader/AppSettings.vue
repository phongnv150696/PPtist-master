<template>
  <Modal :visible="visible" @update:visible="val => $emit('update:visible', val)" :width="500">
    <div class="app-settings">
      <div class="header">
        <div class="title">Cài đặt ứng dụng</div>
      </div>

      <div class="content">
        <Tabs 
          v-model:value="activeTab" 
          :tabs="[
            { key: 'ai', label: 'Cấu hình AI' },
            { key: 'ui', label: 'Giao diện' }
          ]" 
        />
        
        <div class="settings-list" v-if="activeTab === 'ai'">
          <div class="setting-item">
            <div class="label">API Model</div>
            <Select v-model:value="aiModel" :options="modelOptions" style="width: 100%;" />
            <div class="tip">Chọn mô hình AI bạn muốn sử dụng cho việc tạo PPT và viết văn bản.</div>
          </div>

          <div class="setting-item">
            <div class="label">Base URL (OpenAI Compatible)</div>
            <Input v-model:value="aiBaseURL" placeholder="http://localhost:3001/v1" />
            <div class="tip">Địa chỉ API của dịch vụ AI (ví dụ: DeepSeek, OpenRouter, hoặc Local LLM).</div>
          </div>

          <div class="setting-item">
            <div class="label">API Key</div>
            <Input v-model:value="aiApiKey" type="password" placeholder="Nhập API Key của bạn..." />
            <div class="tip">Khóa bí mật để xác thực với dịch vụ AI.</div>
          </div>
        </div>

        <div class="settings-list" v-if="activeTab === 'ui'">
          <div class="setting-item">
            <div class="label">Ngôn ngữ hiển thị</div>
            <Select v-model:value="language" :options="langOptions" style="width: 100%;" />
          </div>
          <div class="setting-item">
            <div class="label">Phím tắt</div>
            <Button @click="showHotkeys">Xem danh sách phím tắt</Button>
          </div>
        </div>
      </div>

      <div class="footer">
        <Button @click="$emit('update:visible', false)">Hủy bỏ</Button>
        <Button type="primary" @click="saveSettings">Lưu cài đặt</Button>
      </div>
    </div>
  </Modal>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { useMainStore } from '@/store'
import { storeToRefs } from 'pinia'
import Modal from '@/components/Modal.vue'
import Tabs from '@/components/Tabs.vue'
import Input from '@/components/Input.vue'
import Select from '@/components/Select.vue'
import Button from '@/components/Button.vue'
import message from '@/utils/message'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (event: 'update:visible', visible: boolean): void
  (event: 'showHotkeys'): void
}>()

const mainStore = useMainStore()
const { language } = storeToRefs(mainStore)

const activeTab = ref('ai')

const aiModel = ref(localStorage.getItem('pptist_ai_model') || 'freellm/auto')
const aiBaseURL = ref(localStorage.getItem('freellm_base_url') || 'http://localhost:3001/v1')
const aiApiKey = ref(localStorage.getItem('freellm_api_key') || '')

const modelOptions = [
  { label: 'FreeLLM Auto (Mặc định)', value: 'freellm/auto' },
  { label: 'DeepSeek Chat', value: 'deepseek/deepseek-chat' },
  { label: 'DeepSeek Reasoner (R1)', value: 'deepseek/deepseek-reasoner' },
  { label: 'GPT-4o (OpenAI)', value: 'openai/gpt-4o' },
  { label: 'Claude 3.5 Sonnet', value: 'claude/claude-3-5-sonnet' },
]

const langOptions = [
  { label: 'Tiếng Việt', value: 'vi-VN' },
  { label: 'English', value: 'en-US' },
]

const saveSettings = () => {
  localStorage.setItem('pptist_ai_model', aiModel.value)
  localStorage.setItem('freellm_base_url', aiBaseURL.value)
  localStorage.setItem('freellm_api_key', aiApiKey.value)
  
  if (language.value !== mainStore.language) {
    mainStore.setLanguage(language.value)
  }
  
  message.success('Đã lưu cài đặt ứng dụng')
  emit('update:visible', false)
}

const showHotkeys = () => {
  emit('showHotkeys')
  emit('update:visible', false)
}

watch(() => props.visible, (val) => {
  if (val) {
    aiModel.value = localStorage.getItem('pptist_ai_model') || 'freellm/auto'
    aiBaseURL.value = localStorage.getItem('freellm_base_url') || 'http://localhost:3001/v1'
    aiApiKey.value = localStorage.getItem('freellm_api_key') || ''
  }
})
</script>

<style lang="scss" scoped>
.app-settings {
  padding: 20px;
}
.header {
  margin-bottom: 20px;
  .title {
    font-size: 18px;
    font-weight: bold;
  }
}
.content {
  min-height: 300px;
}
.settings-list {
  padding: 10px 0;
}
.setting-item {
  margin-bottom: 15px;
  .label {
    font-size: 14px;
    font-weight: 500;
    margin-bottom: 8px;
  }
  .tip {
    font-size: 12px;
    color: #999;
    margin-top: 4px;
  }
}
.footer {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
