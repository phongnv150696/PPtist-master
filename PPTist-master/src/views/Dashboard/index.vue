<template>
  <div class="dashboard-container">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="logo" @click="setCategory('home')">
        <img src="/logo.png" alt="Logo" />
        <span>PPTarmy</span>
      </div>
      
      <nav class="nav-menu">
        <div class="menu-item" :class="{ active: dashboardCategory === 'home' }" @click="setCategory('home')">
          <i-icon-park-outline:home />
          <span>Trang chủ</span>
        </div>
        <div class="menu-item" :class="{ active: dashboardCategory === 'templates' }" @click="setCategory('templates')">
          <i-icon-park-outline:all-application />
          <span>Mẫu thiết kế</span>
        </div>
        <div class="menu-item" :class="{ active: dashboardCategory === 'projects' }" @click="setCategory('projects')">
          <i-icon-park-outline:folder-open />
          <span>Dự án của tôi</span>
        </div>
        <div class="menu-divider"></div>
        <div class="menu-item" :class="{ active: dashboardCategory === 'archive' }" @click="setCategory('archive')">
          <i-icon-park-outline:delete />
          <span>Thùng rác</span>
        </div>
      </nav>

      <div class="user-profile">
        <div class="avatar">G</div>
        <div class="info">
          <div class="name">Guest User</div>
          <div class="plan">Free Plan</div>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main-content">
      <header class="top-bar">
        <div class="search-box">
          <i-icon-park-outline:search />
          <input type="text" v-model="searchQuery" placeholder="Tìm kiếm bài giảng, mẫu thiết kế..." />
        </div>
        
        <div class="actions">
          <button class="btn-create-ai" @click="openAIPPT()">
            <i-icon-park-outline:magic />
            <span>Tạo bằng AI</span>
          </button>
          <button class="btn-new" @click="createNewProject()">
            <i-icon-park-outline:plus />
            <span>Dự án mới</span>
          </button>
        </div>
      </header>

      <div class="content-body">
        <!-- 🏠 TRANG CHỦ -->
        <div v-if="dashboardCategory === 'home'" class="category-view animate-fade">
          <section class="welcome-banner">
            <h1>Chào buổi sáng, Guest! ✨</h1>
            <p>Hôm nay bạn muốn kiến tạo bài thuyết trình nào?</p>
          </section>

          <section class="recent-projects">
            <div class="section-header">
              <h2>Dự án gần đây</h2>
              <button class="view-all" @click="setCategory('projects')">Xem tất cả</button>
            </div>
            <div class="project-grid">
              <div class="project-card add-card" @click="createNewProject()">
                <div class="add-icon"><i-icon-park-outline:plus /></div>
                <span>Dự án trống</span>
              </div>
              <div v-for="project in filteredProjects.slice(0, 3)" :key="project.id" class="project-card" @click="openProject(project)">
                <div class="card-preview">
                  <img :src="project.thumbnail" alt="Preview" />
                  <div class="card-overlay"><button class="btn-edit">Mở bài giảng</button></div>
                </div>
                <div class="card-info">
                  <div class="title">{{ project.title }}</div>
                  <div class="meta"><span class="time">Vừa cập nhật</span></div>
                </div>
              </div>
            </div>
          </section>

          <section class="featured-templates">
            <div class="section-header">
              <h2>Mẫu thiết kế nổi bật</h2>
              <button class="view-all" @click="setCategory('templates')">Xem kho mẫu</button>
            </div>
            <div class="template-grid">
              <div v-for="tpl in filteredTemplates.slice(0, 4)" :key="tpl.id" class="template-item" @click="applyTemplate(tpl)">
                <div class="tpl-cover">
                  <img :src="tpl.cover" alt="Cover" />
                  <div class="tpl-tag">PRO</div>
                </div>
                <div class="tpl-name">{{ tpl.id.replace('_', ' ').toUpperCase() }}</div>
              </div>
            </div>
          </section>
        </div>

        <!-- 🎨 KHO MẪU -->
        <div v-else-if="dashboardCategory === 'templates'" class="category-view animate-fade">
          <section class="full-section">
            <div class="section-header">
              <h2>Tất cả mẫu thiết kế</h2>
              <div class="filter-tabs">
                <span class="active">Tất cả</span>
                <span>Kinh doanh</span>
                <span>Giáo dục</span>
                <span>Công nghệ</span>
              </div>
            </div>
            <div class="template-grid">
              <div v-for="tpl in filteredTemplates" :key="tpl.id" class="template-item large" @click="applyTemplate(tpl)">
                <div class="tpl-cover">
                  <img :src="tpl.cover" alt="Cover" />
                  <div class="tpl-overlay">
                    <button class="btn-use">Sử dụng mẫu này</button>
                  </div>
                </div>
                <div class="tpl-info">
                  <div class="tpl-name">{{ tpl.id.replace('_', ' ').toUpperCase() }}</div>
                  <div class="tpl-meta">Professional Presentation • 20 Slides</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- 📂 DỰ ÁN CỦA TÔI -->
        <div v-else-if="dashboardCategory === 'projects'" class="category-view animate-fade">
          <section class="full-section">
            <div class="section-header">
              <h2>Tất cả dự án của tôi</h2>
              <div class="sort-options">
                <span>Gần đây nhất</span>
                <i-icon-park-outline:down-one />
              </div>
            </div>
            <div class="project-grid">
              <div v-for="project in filteredProjects" :key="project.id" class="project-card" @click="openProject(project)">
                <div class="card-preview">
                  <img :src="project.thumbnail" alt="Preview" />
                  <div class="card-overlay"><button class="btn-edit">Chỉnh sửa</button></div>
                </div>
                <div class="card-info">
                  <div class="title">{{ project.title }}</div>
                  <div class="meta">
                    <span class="time">Cập nhật 2 giờ trước</span>
                    <div class="more-btn"><i-icon-park-outline:more /></div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- 🗑️ THÙNG RÁC -->
        <div v-else-if="dashboardCategory === 'archive'" class="category-view animate-fade empty-state">
          <i-icon-park-outline:delete-three class="empty-icon" />
          <h3>Thùng rác trống</h3>
          <p>Các dự án bạn xóa sẽ xuất hiện ở đây.</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useMainStore, useSlidesStore, useSnapshotStore } from '@/store'
import message from '@/utils/message'
import api from '@/services'

const mainStore = useMainStore()
const slidesStore = useSlidesStore()
const snapshotStore = useSnapshotStore()
const { projectList, dashboardCategory } = storeToRefs(mainStore)
const { templates } = storeToRefs(slidesStore)

const searchQuery = ref('')

onMounted(() => {
  mainStore.loadProjectList()
})

const setCategory = (cat: any) => {
  mainStore.setDashboardCategory(cat)
}

const filteredProjects = computed(() => {
  if (!searchQuery.value) return projectList.value
  return projectList.value.filter(p => p.title.toLowerCase().includes(searchQuery.value.toLowerCase()))
})

const filteredTemplates = computed(() => {
  if (!searchQuery.value) return templates.value
  return templates.value.filter(t => t.id.toLowerCase().includes(searchQuery.value.toLowerCase()))
})

const openAIPPT = () => {
  mainStore.setViewMode('editor')
  setTimeout(() => {
    mainStore.setAIPPTDialogState(true)
  }, 100)
}

const createNewProject = () => {
  slidesStore.setSlides([{ id: 'init-slide', elements: [] }])
  slidesStore.setTitle('Bài thuyết trình chưa đặt tên')
  mainStore.setViewMode('editor')
}

const openProject = (project: any) => {
  message.info(`Đang mở: ${project.title}`)
  mainStore.setViewMode('editor')
}

const applyTemplate = async (tpl: any) => {
  const loadMsg = message.loading('Đang áp dụng mẫu...', { duration: 0 })
  try {
    const templateData = await api.getMockData(tpl.id)
    if (templateData && templateData.slides) {
      slidesStore.setSlides(templateData.slides)
      if (templateData.theme) slidesStore.setTheme(templateData.theme)
      slidesStore.setTitle(`Bản sao của ${tpl.id.replace('_', ' ')}`)
      mainStore.setViewMode('editor')
      message.success('Áp dụng mẫu thành công!')
    }
  } catch (e) {
    message.error('Không thể tải dữ liệu mẫu.')
  } finally {
    loadMsg.close()
  }
}
</script>

<style lang="scss" scoped>
@import './Dashboard.scss';
</style>
