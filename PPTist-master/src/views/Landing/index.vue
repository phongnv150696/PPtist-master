<template>
  <div class="landing-page">
    <!-- Navbar -->
    <nav class="navbar" :class="{ 'scrolled': isScrolled }">
      <div class="logo" @click="scrollToTop">
        <img src="/logo.png" alt="Logo" class="logo-img" />
        <span class="brand-name">PPTarmy</span>
      </div>
      <div class="nav-links">
        <button class="nav-link-item" @click="scrollToSection('features')">Tính năng</button>
        <button class="nav-link-item" @click="scrollToSection('elements')">Thành phần</button>
        <button v-if="isLoggedIn" class="nav-link-item" @click="handleStart()">Dashboard</button>
        <span class="nav-divider"></span>
        <button class="btn-ghost" @click="$emit('start', 'login')">Đăng nhập</button>
        <button class="btn-primary" @click="$emit('start', 'register')">Đăng ký miễn phí</button>
      </div>
    </nav>

    <!-- Hero -->
    <header class="hero">
      <div class="hero-content animate-in">
        <div class="badge">✨ Tích hợp AI thế hệ mới</div>
        <h1>Sáng tạo bài thuyết trình<br /><span class="text-gradient">chuyên nghiệp</span> với AI</h1>
        <p>PPTarmy cung cấp bộ công cụ soạn thảo slide mạnh mẽ ngay trên trình duyệt — biến ý tưởng thành trang trình chiếu ấn tượng chỉ với vài cú click.</p>
        <div class="hero-actions">
          <button class="btn-primary btn-lg" @click="$emit('start', 'register')">Bắt đầu miễn phí →</button>
          <button class="btn-outline btn-lg" @click="scrollToSection('features')">Xem tính năng</button>
        </div>
        <p class="hero-note">Miễn phí. Không cần thẻ tín dụng.</p>
      </div>
      <div class="hero-visual animate-in" style="animation-delay: 0.2s">
        <div class="preview-card">
          <img src="/dashboard-preview.png" alt="PPTarmy Dashboard" />
          <div class="preview-badge top-right">
            <i-icon-park-outline:magic />
            <span>AI Powered</span>
          </div>
          <div class="preview-badge bottom-left">
            <i-icon-park-outline:ppt />
            <span>Slide Ready</span>
          </div>
        </div>
      </div>
    </header>

    <!-- Features -->
    <section id="features" class="section features reveal">
      <div class="container">
        <div class="section-header">
          <div class="section-tag">Tính năng</div>
          <h2>Tất cả trong một công cụ</h2>
          <p>Mọi thứ bạn cần để tạo ra bài thuyết trình hoàn hảo</p>
        </div>
        <div class="feature-grid">
          <div class="feature-card">
            <div class="icon-wrap purple"><i-icon-park-outline:magic /></div>
            <h3>AI PPT Generation</h3>
            <p>Tự động tạo nội dung và bố cục slide từ dàn ý hoặc từ khóa. Tích hợp các LLM hàng đầu.</p>
          </div>
          <div class="feature-card">
            <div class="icon-wrap blue"><i-icon-park-outline:edit /></div>
            <h3>Chỉnh sửa chuyên nghiệp</h3>
            <p>Menu ngữ cảnh, phím tắt, căn chỉnh từ tính và quản lý lớp (layer) thông minh.</p>
          </div>
          <div class="feature-card">
            <div class="icon-wrap green"><i-icon-park-outline:download /></div>
            <h3>Xuất bản đa dạng</h3>
            <p>Hỗ trợ xuất PPTX, PDF, JSON hoặc ảnh chất lượng cao với độ tương thích tốt nhất.</p>
          </div>
          <div class="feature-card">
            <div class="icon-wrap orange"><i-icon-park-outline:ppt /></div>
            <h3>Trình chiếu hiện đại</h3>
            <p>Chế độ diễn giả, bảng đen, bút annotation và con trỏ laser ngay trên trình duyệt.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Elements Section -->
    <section id="elements" class="section elements-section reveal">
      <div class="container">
        <div class="elements-layout">
          <div class="elements-text">
            <div class="section-tag">Thành phần</div>
            <h2>Hỗ trợ đầy đủ các <span class="text-gradient">thành phần phong phú</span></h2>
            <ul class="check-list">
              <li><i-icon-park-outline:check-one class="check-icon" /> Văn bản phong phú (Rich Text) &amp; AI Rewrite</li>
              <li><i-icon-park-outline:check-one class="check-icon" /> Hình ảnh, Hình khối &amp; Đường nét linh hoạt</li>
              <li><i-icon-park-outline:check-one class="check-icon" /> Biểu đồ (Echarts) &amp; Bảng biểu chuyên nghiệp</li>
              <li><i-icon-park-outline:check-one class="check-icon" /> Video, Âm thanh &amp; Công thức LaTeX</li>
              <li><i-icon-park-outline:check-one class="check-icon" /> Hiệu ứng chuyển trang &amp; Hoạt ảnh phần tử</li>
            </ul>
          </div>
          <div class="elements-grid">
            <div class="mini-card"><i-icon-park-outline:chart-proportion /><span>Charts</span></div>
            <div class="mini-card"><i-icon-park-outline:formula /><span>LaTeX</span></div>
            <div class="mini-card"><i-icon-park-outline:video-two /><span>Video</span></div>
            <div class="mini-card"><i-icon-park-outline:insert-table /><span>Tables</span></div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="section cta-section reveal">
      <div class="container">
        <div class="cta-card">
          <h2>Sẵn sàng tạo bài thuyết trình ấn tượng?</h2>
          <p>Đăng ký miễn phí ngay hôm nay và trải nghiệm sức mạnh của AI trong thiết kế slide.</p>
          <div class="cta-actions">
            <button class="btn-primary btn-lg" @click="$emit('start', 'register')">Bắt đầu miễn phí →</button>
            <button class="btn-ghost-white btn-lg" @click="$emit('start', 'login')">Đã có tài khoản</button>
          </div>
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
      <div class="container">
        <div class="footer-inner">
          <div class="footer-brand">
            <span class="brand-name">PPTarmy</span>
            <p>Trình soạn thảo bài thuyết trình thế hệ mới.</p>
          </div>
          <div class="footer-links">
            <div>
              <h4>Sản phẩm</h4>
              <a href="#features">Tính năng</a>
              <a href="#elements">Thành phần</a>
            </div>
            <div>
              <h4>Cộng đồng</h4>
              <a href="https://github.com/pipipi-pikachu/PPTist" target="_blank">GitHub</a>
              <a href="#" @click.prevent="$emit('start', 'register')">Đăng ký</a>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <p>© 2026 PPTarmy Studio — AGPL-3.0</p>
        </div>
      </div>
    </footer>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '@/store'
import { storeToRefs } from 'pinia'

const authStore = useAuthStore()
const { isLoggedIn } = storeToRefs(authStore)

const emit = defineEmits<{
  start: [mode?: 'login' | 'register']
}>()

const isScrolled = ref(false)

const handleStart = () => {
  emit('start')
}

const scrollToTop = () => {
  console.log('[NAV] Scrolling to top')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const scrollToSection = (id: string) => {
  console.log('[NAV] Scrolling to section:', id)
  const el = document.getElementById(id)
  if (el) {
    const offset = 80 // Navbar height
    const bodyRect = document.body.getBoundingClientRect().top
    const elementRect = el.getBoundingClientRect().top
    const elementPosition = elementRect - bodyRect
    const offsetPosition = elementPosition - offset

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth'
    })
  }
}

const handleScroll = () => {
  isScrolled.value = window.scrollY > 50
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  
  // Scroll reveal
  const observer = new IntersectionObserver(
    entries => entries.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('active') 
    }),
    { threshold: 0.1 }
  )
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el))
})
</script>

<style lang="scss" scoped>
// ─── Design Tokens (from DESIGN.md) ───────────────────────────
.landing-page {
  --c-primary:    #6366f1;
  --c-secondary:  #a855f7;
  --c-accent:     #10b981;
  --c-neutral:    #f8fafc;
  --c-surface:    #ffffff;
  --c-dark:       #0f172a;
  --c-text:       #1e293b;
  --c-muted:      #64748b;
  --c-border:     #e2e8f0;

  --r-sm: 8px;
  --r-md: 14px;
  --r-lg: 24px;
  --r-xl: 32px;

  --shadow-sm: 0 2px 8px rgba(0,0,0,.06);
  --shadow-md: 0 8px 24px rgba(0,0,0,.08);
  --shadow-lg: 0 20px 60px rgba(0,0,0,.10);

  // Base
  width: 100%;
  min-height: 100vh;
  background: var(--c-neutral);
  color: var(--c-text);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  overflow-x: hidden;
  line-height: 1.6;
}

// ─── Typography ───────────────────────────────────────────────
.brand-name {
  font-size: 20px;
  font-weight: 800;
  background: linear-gradient(135deg, var(--c-primary), var(--c-secondary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.text-gradient {
  background: linear-gradient(135deg, var(--c-primary), var(--c-secondary));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

// ─── Layout ───────────────────────────────────────────────────
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

.section { padding: 100px 0; }

// ─── Buttons ──────────────────────────────────────────────────
.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 22px;
  background: var(--c-primary);
  color: #fff;
  border: none;
  border-radius: var(--r-md);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  white-space: nowrap;

  &:hover {
    background: #4f46e5;
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(99,102,241,.35);
  }
  &:active { transform: translateY(0); }

  &.btn-lg {
    padding: 14px 32px;
    font-size: 16px;
    border-radius: var(--r-lg);
  }
}

.btn-outline {
  display: inline-flex;
  align-items: center;
  padding: 10px 22px;
  background: transparent;
  color: var(--c-text);
  border: 1.5px solid var(--c-border);
  border-radius: var(--r-md);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
  white-space: nowrap;

  &:hover { border-color: var(--c-primary); color: var(--c-primary); background: #eef2ff; }

  &.btn-lg {
    padding: 14px 32px;
    font-size: 16px;
    border-radius: var(--r-lg);
  }
}

.btn-ghost {
  background: none;
  border: none;
  color: var(--c-muted);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  padding: 8px 14px;
  border-radius: var(--r-sm);
  transition: all 0.2s;
  &:hover { color: var(--c-primary); background: #eef2ff; }
}

.btn-ghost-white {
  background: rgba(255,255,255,.15);
  border: 1.5px solid rgba(255,255,255,.4);
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  padding: 14px 32px;
  border-radius: var(--r-lg);
  transition: all 0.25s;
  &:hover { background: rgba(255,255,255,.25); }
}

// ─── Navbar ───────────────────────────────────────────────────
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 60px;
  background: transparent;
  backdrop-filter: none;
  border-bottom: 1px solid transparent;
  z-index: 1000;
  transition: all 0.4s ease;

  &.scrolled {
    background: rgba(248, 250, 252, 0.85);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid rgba(0, 0, 0, 0.06);
    padding: 10px 60px;
    box-shadow: var(--shadow-sm);
  }
  .logo {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    transition: opacity 0.2s;
    &:hover { opacity: 0.8; }
    .logo-img { height: 30px; }
  }

  .nav-links {
    display: flex;
    align-items: center;
    gap: 8px;

    a, .nav-link-item {
      color: var(--c-muted);
      text-decoration: none;
      background: none;
      border: none;
      font-size: 15px;
      font-weight: 500;
      padding: 6px 12px;
      border-radius: var(--r-sm);
      transition: all 0.2s;
      cursor: pointer;
      &:hover { color: var(--c-primary); background: #eef2ff; }
    }

    .nav-divider {
      width: 1px;
      height: 22px;
      background: var(--c-border);
      margin: 0 8px;
    }
  }
}

// ─── Hero ─────────────────────────────────────────────────────
.hero {
  min-height: 100vh;
  display: flex;
  align-items: center;
  gap: 60px;
  max-width: 1200px;
  margin: 0 auto;
  padding: 120px 24px 80px;

  .hero-content {
    flex: 1.1;

    .badge {
      display: inline-block;
      padding: 6px 16px;
      background: #eef2ff;
      color: var(--c-primary);
      border-radius: 50px;
      font-size: 14px;
      font-weight: 600;
      margin-bottom: 24px;
    }

    h1 {
      font-size: clamp(2.4rem, 5vw, 3.5rem);
      font-weight: 800;
      line-height: 1.15;
      color: var(--c-dark);
      margin-bottom: 20px;
    }

    > p {
      font-size: 18px;
      color: var(--c-muted);
      margin-bottom: 36px;
      max-width: 520px;
    }

    .hero-actions {
      display: flex;
      gap: 14px;
      flex-wrap: wrap;
    }

    .hero-note {
      margin-top: 16px;
      font-size: 13px;
      color: var(--c-muted);
    }
  }

  .hero-visual {
    flex: 1;
    .preview-card {
      position: relative;
      border-radius: var(--r-xl);
      overflow: visible;
      transform: perspective(1200px) rotateY(-6deg) rotateX(4deg);
      transition: transform 0.5s ease;
      &:hover { transform: perspective(1200px) rotateY(-2deg) rotateX(1deg); }

      img {
        width: 100%;
        border-radius: var(--r-xl);
        box-shadow: var(--shadow-lg);
        display: block;
      }

      .preview-badge {
        position: absolute;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 18px;
        background: rgba(255,255,255,.85);
        backdrop-filter: blur(16px);
        border: 1px solid rgba(255,255,255,.9);
        border-radius: var(--r-md);
        font-size: 13px;
        font-weight: 700;
        box-shadow: var(--shadow-md);

        &.top-right { top: -16px; right: -16px; color: var(--c-secondary); }
        &.bottom-left { bottom: 20px; left: -20px; color: var(--c-primary); }
      }
    }
  }
}

// ─── Section Header ───────────────────────────────────────────
.section-header {
  text-align: center;
  margin-bottom: 64px;

  .section-tag {
    display: inline-block;
    padding: 5px 14px;
    background: #eef2ff;
    color: var(--c-primary);
    border-radius: 50px;
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 16px;
    letter-spacing: 0.05em;
    text-transform: uppercase;
  }

  h2 {
    font-size: clamp(1.8rem, 3.5vw, 2.5rem);
    font-weight: 800;
    color: var(--c-dark);
    margin-bottom: 14px;
  }

  p { font-size: 18px; color: var(--c-muted); }
}

// ─── Features ─────────────────────────────────────────────────
.features { background: var(--c-surface); }

.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
}

.feature-card {
  padding: 32px;
  border-radius: var(--r-lg);
  background: var(--c-neutral);
  border: 1px solid var(--c-border);
  transition: all 0.3s ease;

  &:hover {
    background: var(--c-surface);
    border-color: #c7d2fe;
    transform: translateY(-8px);
    box-shadow: 0 16px 40px rgba(99,102,241,.1);
  }

  .icon-wrap {
    width: 52px;
    height: 52px;
    border-radius: var(--r-md);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 20px;
    font-size: 24px;

    &.purple { background: #f5f3ff; color: #7c3aed; }
    &.blue   { background: #eff6ff; color: #2563eb; }
    &.green  { background: #f0fdf4; color: #059669; }
    &.orange { background: #fff7ed; color: #d97706; }
  }

  h3 { font-size: 18px; font-weight: 700; color: var(--c-dark); margin-bottom: 10px; }
  p  { font-size: 14px; color: var(--c-muted); line-height: 1.65; }
}

// ─── Elements ─────────────────────────────────────────────────
.elements-section { background: var(--c-neutral); }

.elements-layout {
  display: flex;
  align-items: center;
  gap: 80px;
  padding: 40px 0;
}

.elements-text {
  flex: 1;
  h2 { font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; color: var(--c-dark); margin-bottom: 28px; }
}

.section-tag {
  display: inline-block;
  padding: 5px 14px;
  background: #eef2ff;
  color: var(--c-primary);
  border-radius: 50px;
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 16px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.check-list {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 16px;
    color: var(--c-text);
  }

  .check-icon { color: var(--c-accent); font-size: 20px; flex-shrink: 0; }
}

.elements-grid {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.mini-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 32px 20px;
  background: var(--c-surface);
  border: 1px solid var(--c-border);
  border-radius: var(--r-lg);
  font-size: 15px;
  font-weight: 700;
  color: var(--c-primary);
  transition: all 0.3s ease;
  cursor: default;

  svg { font-size: 32px; }

  &:hover {
    transform: translateY(-6px);
    box-shadow: 0 12px 28px rgba(99,102,241,.12);
    border-color: #c7d2fe;
  }
}

// ─── CTA ──────────────────────────────────────────────────────
.cta-section { background: var(--c-surface); }

.cta-card {
  background: linear-gradient(135deg, var(--c-primary), var(--c-secondary));
  border-radius: var(--r-xl);
  padding: 80px 60px;
  text-align: center;
  color: #fff;

  h2 {
    font-size: clamp(1.8rem, 3.5vw, 2.5rem);
    font-weight: 800;
    margin-bottom: 16px;
  }

  p { font-size: 18px; opacity: 0.85; margin-bottom: 40px; }

  .cta-actions {
    display: flex;
    gap: 16px;
    justify-content: center;
    flex-wrap: wrap;
  }
}

// ─── Footer ───────────────────────────────────────────────────
.footer {
  background: var(--c-dark);
  color: #94a3b8;
  padding: 64px 0 32px;

  .footer-inner {
    display: flex;
    justify-content: space-between;
    margin-bottom: 48px;
    gap: 40px;
    flex-wrap: wrap;
  }

  .footer-brand {
    .brand-name { display: block; font-size: 20px; font-weight: 800; color: #fff; margin-bottom: 10px; }
    p { font-size: 14px; max-width: 240px; }
  }

  .footer-links {
    display: flex;
    gap: 60px;

    div {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    h4 { color: #fff; font-size: 14px; font-weight: 700; margin-bottom: 4px; }
    a {
      color: #94a3b8;
      text-decoration: none;
      font-size: 14px;
      transition: color 0.2s;
      &:hover { color: #fff; }
    }
  }

  .footer-bottom {
    border-top: 1px solid rgba(255,255,255,.07);
    padding-top: 24px;
    text-align: center;
    font-size: 13px;
  }
}

// ─── Animations ───────────────────────────────────────────────
@keyframes floatY {
  0%, 100% { transform: perspective(1200px) rotateY(-6deg) rotateX(4deg) translateY(0); }
  50%       { transform: perspective(1200px) rotateY(-4deg) rotateX(2deg) translateY(-14px); }
}

.hero-visual .preview-card { animation: floatY 7s ease-in-out infinite; }

@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(28px); }
  to   { opacity: 1; transform: translateY(0); }
}

.animate-in {
  animation: fadeSlideUp 0.7s ease both;
}

.reveal {
  opacity: 0;
  transform: translateY(28px);
  transition: opacity 0.7s ease, transform 0.7s ease;

  &.active {
    opacity: 1;
    transform: translateY(0);
  }
}

// ─── Responsive ───────────────────────────────────────────────
@media (max-width: 1024px) {
  .navbar { padding: 14px 24px; }
  .nav-links a { display: none; }
  .nav-divider { display: none; }

  .hero {
    flex-direction: column;
    padding-top: 100px;
    text-align: center;
    .hero-actions { justify-content: center; }
    .hero-note { text-align: center; }
    .hero-visual { width: 100%; }
  }

  .elements-layout { flex-direction: column; gap: 48px; }
  .check-list li { justify-content: flex-start; }
  .cta-card { padding: 60px 32px; }
}

@media (max-width: 640px) {
  .feature-grid { grid-template-columns: 1fr; }
  .elements-grid { grid-template-columns: 1fr 1fr; }
  .hero h1 { font-size: 2rem; }
}
</style>
