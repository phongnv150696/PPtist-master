<template>
  <div class="settings-panel">
    <div class="s-header">
      <span class="s-title"><i-icon-park-outline:setting-config /> Cấu hình nâng cao</span>
    </div>
    <div class="s-content">
      <div class="s-item">
        <div class="s-label">Tự động chia mục (cho tài liệu dài)</div>
        <Switch :value="config.splitBySections" @update:value="val => $emit('update', 'splitBySections', val)" />
      </div>
      
      <div class="s-item">
        <div class="s-label">Ghi đè nội dung hiện tại</div>
        <Switch :value="config.overwrite" @update:value="val => $emit('update', 'overwrite', val)" />
      </div>

      <div class="s-item">
        <div class="s-label">Chế độ Giữ nguyên thiết kế (Strict)</div>
        <Switch :value="config.strictMode" @update:value="val => $emit('update', 'strictMode', val)" />
      </div>

      <div class="s-item">
        <div class="s-label">Sử dụng trực tiếp cấu trúc tài liệu (Direct)</div>
        <Switch :value="config.useStructureDirectly" @update:value="val => $emit('update', 'useStructureDirectly', val)" />
      </div>

      <div class="api-configs-wrapper">
        <div class="api-header" @click="showApiKeys = !showApiKeys">
          <span class="a-title"><i-icon-park-outline:key /> Cấu hình API Keys</span>
          <i-icon-park-outline:down v-if="!showApiKeys" />
          <i-icon-park-outline:up v-else />
        </div>
        
        <div class="api-list" v-if="showApiKeys">
          <div class="s-item api-item">
            <div class="s-label">DeepSeek API Key</div>
            <Input :value="config.deepseekKey" @update:value="val => $emit('update', 'deepseekKey', val)" placeholder="Key DeepSeek" type="password" />
          </div>
          <div class="s-item api-item">
            <div class="s-label">FreeLLM Base URL</div>
            <Input :value="config.freellmURL" @update:value="val => $emit('update', 'freellmURL', val)" />
          </div>
          <div class="s-item api-item">
            <div class="s-label">FreeLLM Key</div>
            <Input :value="config.freellmKey" @update:value="val => $emit('update', 'freellmKey', val)" type="password" />
          </div>
        </div>
      </div>

      <div class="s-item">
        <div class="s-label">Thư viện ảnh cá nhân ({{ libraryCount }} ảnh)</div>
        <div class="s-btns">
          <Button size="small" @click="$emit('importImages')">Tải ảnh</Button>
          <Button size="small" @click="$emit('clearLibrary')" type="primary" danger v-if="libraryCount > 0">Xóa</Button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import Button from '@/components/Button.vue'
import Input from '@/components/Input.vue'
import Switch from '@/components/Switch.vue'

const props = defineProps<{
  config: any
  libraryCount: number
}>()
defineEmits(['importImages', 'importLibrary', 'clearLibrary', 'update'])

const showApiKeys = ref(false)
</script>

<style scoped>
.settings-panel {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
}
.s-header { margin-bottom: 12px; font-weight: bold; color: #1e293b; }
.s-item {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #edf2f7;
}
.s-label { font-size: 13px; color: #475569; }
.api-configs-wrapper {
  background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 12px;
}
.api-header {
  padding: 10px 12px; cursor: pointer; display: flex; justify-content: space-between; align-items: center;
}
.api-list { padding: 12px; border-top: 1px solid #f1f5f9; }
.api-item { flex-direction: column; align-items: flex-start; border-bottom: none; }
</style>
