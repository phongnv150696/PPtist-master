<template>
  <div class="comparison-panel ai-outline full-width-panel" style="position: relative;">
    <div class="panel-label">
      <span>2. KIỂM TRA & SỬA NỘI DUNG TỪNG SLIDE ({{ slides.length }} slide)</span>
      <Button size="small" @click="$emit('back')">Quay lại sửa văn bản thô</Button>
    </div>
    
    <div v-if="hasDeleted" class="floating-undo-btn" @click="$emit('undo')">
      <i-icon-park-outline:back /> Khôi phục slide vừa xóa
    </div>

    <div class="panel-scroll slides-grid-full-max">
      <template v-if="slides.length > 0">
        <template v-for="(slide, index) in slides" :key="index">
          <div class="insert-slide-line" @click="$emit('insert', index)">
            <div class="line"></div>
            <div class="plus-btn"><i-icon-park-outline:plus /> Chèn slide mới tại đây</div>
            <div class="line"></div>
          </div>

          <div class="slide-card-pro">
            <div class="delete-slide-floating" @click="$emit('remove', index)" title="Xóa slide này">
              <i-icon-park-outline:delete />
            </div>

            <div class="card-header">
              <b>SLIDE {{ index + 1 }}</b>
              <span v-if="slide.badge" class="slide-badge">{{ slide.badge }}</span>
            </div>

            <div class="card-body">
              <div class="input-group">
                <div class="input-label">Tiêu đề chính:</div>
                <textarea v-model="slide.title" rows="1" class="title-input"></textarea>
              </div>

              <div v-if="slide.subtitle" class="input-group">
                <div class="input-label">Tiêu đề phụ:</div>
                <textarea v-model="slide.subtitle" rows="1" class="subtitle-input"></textarea>
              </div>

              <div class="input-group">
                <div class="input-label">Nội dung hiển thị:</div>
                <textarea v-model="slide.content" class="content-input"></textarea>
              </div>
            </div>
          </div>
        </template>
        <div class="add-slide-btn-bottom" @click="$emit('add')">
          <i-icon-park-outline:plus /> Thêm slide mới vào cuối bài
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts" setup>
import Button from '@/components/Button.vue'
defineProps<{
  slides: any[]
  hasDeleted: boolean
}>()
defineEmits(['back', 'undo', 'insert', 'remove', 'add'])
</script>

<style scoped>
.slide-card-pro {
  margin-bottom: 24px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  position: relative;
}
.card-header {
  padding: 10px 16px;
  background: #f8fafc;
  border-bottom: 1px solid #eee;
  display: flex;
  align-items: center;
  border-radius: 12px 12px 0 0;
  color: #a855f7;
  font-size: 13px;
}
.card-body {
  padding: 24px;
}
.input-group {
  margin-bottom: 20px;
}
.input-label {
  font-size: 11px;
  font-weight: 800;
  color: #94a3b8;
  margin-bottom: 8px;
  text-transform: uppercase;
}
.title-input {
  width: 100%; padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 8px;
  font-weight: bold; font-size: 18px; color: #1e293b; outline: none; resize: none;
  border-left: 4px solid #a855f7;
}
.content-input {
  width: 100%; padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 8px;
  min-height: 120px; font-size: 15px; color: #475569; outline: none; line-height: 1.6;
  border-left: 4px solid #cbd5e1;
}
.delete-slide-floating {
  position: absolute; right: 12px; top: 12px; z-index: 10; cursor: pointer;
  color: #ef4444; opacity: 0.6; transition: 0.2s;
}
.delete-slide-floating:hover { opacity: 1; }
.add-slide-btn-bottom {
  padding: 20px; border: 2px dashed #e2e8f0; border-radius: 12px; text-align: center;
  color: #64748b; cursor: pointer; transition: 0.3s; margin-bottom: 100px;
}
.add-slide-btn-bottom:hover { background: #f8fafc; border-color: #a855f7; color: #a855f7; }
.slide-badge {
  margin-left: 8px; padding: 2px 8px; background: #fff7ed; color: #f97316;
  border: 1px solid #ffedd5; border-radius: 4px; font-size: 10px; font-weight: bold;
}
</style>
