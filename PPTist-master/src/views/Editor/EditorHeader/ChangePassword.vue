<template>
  <Modal :visible="visible" @update:visible="val => $emit('update:visible', val)" :width="400">
    <div class="change-password">
      <div class="header">
        <div class="title">Đổi mật khẩu</div>
      </div>

      <div class="content">
        <div class="form-item">
          <div class="label">Mật khẩu hiện tại</div>
          <Input v-model:value="oldPassword" type="password" placeholder="Nhập mật khẩu cũ..." />
        </div>
        <div class="form-item">
          <div class="label">Mật khẩu mới</div>
          <Input v-model:value="newPassword" type="password" placeholder="Nhập mật khẩu mới..." />
        </div>
        <div class="form-item">
          <div class="label">Xác nhận mật khẩu mới</div>
          <Input v-model:value="confirmPassword" type="password" placeholder="Nhập lại mật khẩu mới..." />
        </div>
      </div>

      <div class="footer">
        <Button @click="$emit('update:visible', false)">Hủy bỏ</Button>
        <Button type="primary" @click="submit" :loading="loading">Xác nhận đổi</Button>
      </div>
    </div>
  </Modal>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import Modal from '@/components/Modal.vue'
import Input from '@/components/Input.vue'
import Button from '@/components/Button.vue'
import message from '@/utils/message'
import axios from '@/services/axios'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (event: 'update:visible', visible: boolean): void
}>()

const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const loading = ref(false)

const submit = async () => {
  if (!oldPassword.value) return message.error('Vui lòng nhập mật khẩu cũ')
  if (newPassword.value.length < 6) return message.error('Mật khẩu mới phải từ 6 ký tự')
  if (newPassword.value !== confirmPassword.value) return message.error('Mật khẩu xác nhận không khớp')

  loading.value = true
  try {
    const res: any = await axios.post('/api/auth/change-password', {
      oldPassword: oldPassword.value,
      newPassword: newPassword.value
    })
    if (res.success || res.status === 200) {
      message.success('Đổi mật khẩu thành công')
      emit('update:visible', false)
      oldPassword.value = ''
      newPassword.value = ''
      confirmPassword.value = ''
    }
    else {
      message.error(res.message || 'Đổi mật khẩu thất bại')
    }
  }
  catch (err: any) {
    message.error(err.response?.data?.message || 'Có lỗi xảy ra khi đổi mật khẩu')
  }
  finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.change-password {
  padding: 20px;
}
.header {
  margin-bottom: 20px;
  .title {
    font-size: 18px;
    font-weight: bold;
  }
}
.form-item {
  margin-bottom: 15px;
  .label {
    font-size: 14px;
    margin-bottom: 8px;
  }
}
.footer {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
