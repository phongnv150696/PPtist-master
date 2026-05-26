<template>
  <div class="aippt-dialog">
    <div class="header">
      <div class="settings-btn" @click="showSettings = !showSettings" title="Cấu hình nâng cao">
        <i-icon-park-outline:setting-two />
        <span class="btn-text">Cấu hình</span>
      </div>
      <span class="title">AI PPT</span>
      <span class="subtite">{{ $t('aippt.subTitle') }}</span>
    </div>

    <div class="content" v-if="step === 'input'">
      <!-- Chế độ 3 phần: Tabbed Input -->
      <div class="three-part-input" v-if="threePartMode">
        <div class="input-tabs">
          <div class="i-tab" :class="{ active: currentInputTab === 'intro' }" @click="currentInputTab = 'intro'">1. Mở đầu (Intro)</div>
          <div class="i-tab" :class="{ active: currentInputTab === 'body' }" @click="currentInputTab = 'body'">2. Nội dung (Body)</div>
          <div class="i-tab" :class="{ active: currentInputTab === 'end' }" @click="currentInputTab = 'end'">3. Kết thúc (End)</div>
        </div>
        <div class="textarea-wrapper" v-if="introContent || bodyContent || endContent">
          <TextArea 
            v-if="currentInputTab === 'intro'"
            v-model:value="introContent" 
            placeholder="Nội dung phần Mở đầu..." 
            :rows="4"
          />
          <TextArea 
            v-else-if="currentInputTab === 'body'"
            v-model:value="bodyContent" 
            placeholder="Nội dung phần Thân bài..." 
            :rows="4"
          />
          <TextArea 
            v-else
            v-model:value="endContent" 
            placeholder="Nội dung phần Kết thúc..." 
            :rows="4"
          />
          <div class="textarea-footer">
            <div class="submit word-upload" @click="clickWordUpload()" v-tooltip="'Tải thêm tài liệu cho phần này'">
              <i-icon-park-outline:plus class="icon" /> 
              <span>Tải file cho phần này</span>
            </div>
            <div class="submit" type="primary" @click="createOutline()"><i-icon-park-outline:send class="icon" /> Tiếp tục tạo Slide</div>
          </div>
        </div>
        <div class="upload-area" v-else @click="clickWordUpload()">
          <i-icon-park-outline:upload-two class="u-icon" />
          <div class="u-text">Tải tài liệu cho phần <b>{{ currentInputTab === 'intro' ? 'Mở đầu' : currentInputTab === 'body' ? 'Nội dung' : 'Kết thúc' }}</b></div>
          <div class="u-tip">Bạn có thể tải từng file riêng cho mỗi phần</div>
        </div>
      </div>

      <!-- Chế độ thường -->
      <div class="normal-input" v-else>
        <div class="doc-ready" v-if="wordContent">
          <div class="doc-info">
            <i-icon-park-outline:file-doc class="d-icon" />
            <div class="d-name">{{ wordFileName }}</div>
            <div class="d-tip">Tài liệu đã được nạp thành công!</div>
          </div>
          <div class="doc-btns">
            <Button @click="wordContent = ''; wordFileName = ''">Xóa</Button>
            <Button type="primary" @click="createOutline()">Tiếp tục tạo Slide</Button>
          </div>
        </div>
        <div class="upload-area" v-else @click="clickWordUpload()">
          <i-icon-park-outline:upload-two class="u-icon" />
          <div class="u-text">Bấm vào đây để tải tài liệu lên</div>
          <div class="u-tip">Hệ thống sẽ tự động chuyển tài liệu thành Slide</div>
        </div>
      </div>
      
      <input type="file" ref="fileInputRef" style="display: none;" accept=".pdf,.docx,.doc,.md,.txt" @change="onWordFileChange" />

      <div class="settings-panel" v-if="showSettings">
        <div class="s-header">
          <span class="s-title"><i-icon-park-outline:setting-config /> Cấu hình nâng cao</span>
        </div>
        <div class="s-content">
          <div class="s-item">
            <div class="s-label">Tự động chia mục (cho tài liệu dài)</div>
            <Switch v-model:value="splitBySections" />
          </div>
          
          <div class="s-item">
            <div class="s-label">Ghi đè nội dung hiện tại</div>
            <Switch v-model:value="overwrite" />
          </div>

          <div class="s-item">
            <div class="s-label" v-tooltip="'Giữ nguyên 100% bố cục của mẫu, AI chỉ thay đổi nội dung chữ và ảnh.'">Chế độ Giữ nguyên thiết kế (Strict)</div>
            <Switch v-model:value="strictMode" />
          </div>

          <div class="s-item">
            <div class="s-label" v-tooltip="'Sử dụng trực tiếp cấu trúc của tài liệu (Tiêu đề + 3 câu đầu) để làm Slide, bỏ qua bước AI tóm tắt lại.'">Sử dụng cấu trúc tài liệu (Direct)</div>
            <Switch v-model:value="useStructureDirectly" />
          </div>

          <div class="s-item">
            <div class="s-label" v-tooltip="'Quy trình 3 phần: Intro (9 slide mẫu) -> Nội dung (Động) -> Kết thúc. Tạo từng phần để đảm bảo chất lượng.'">Quy trình 3 phần (Intro/Body/End)</div>
            <Switch v-model:value="threePartMode" />
          </div>

          <div class="api-configs-wrapper">
            <div class="api-header" @click="showApiKeys = !showApiKeys">
              <span class="a-title"><i-icon-park-outline:key /> Cấu hình API Keys ({{ showApiKeys ? 'Đang hiện' : 'Đang ẩn' }})</span>
              <i-icon-park-outline:down v-if="!showApiKeys" />
              <i-icon-park-outline:up v-else />
            </div>
            
            <div class="api-list" v-if="showApiKeys">
              <div class="s-item api-item">
                <div class="s-label">DeepSeek API Key</div>
                <Input v-model:value="deepseekKey" placeholder="Nhập key DeepSeek" type="password" />
              </div>

              <div class="s-item api-item">
                <div class="s-label">FreeLLM Base URL</div>
                <Input v-model:value="freellmURL" placeholder="Ví dụ: http://localhost:3001/v1" />
              </div>

              <div class="s-item api-item">
                <div class="s-label">FreeLLM Key</div>
                <Input v-model:value="freellmKey" placeholder="Nhập key FreeLLM" type="password" />
              </div>
              
              <div class="api-actions">
                <Button size="small" type="primary" @click="showApiKeys = false">Hoàn tất & Ẩn API</Button>
              </div>
            </div>
          </div>

          <div class="s-item">
            <div class="s-label">Thư viện ảnh cá nhân ({{ libraryCount }} ảnh)</div>
            <div class="s-btns">
              <Button size="small" @click="handleImportImages">Tải ảnh</Button>
              <Button size="small" @click="handleImportLibrary">Nhập JSON</Button>
              <Button size="small" type="primary" danger @click="handleClearLibrary" v-if="libraryCount > 0">Xóa</Button>
            </div>
          </div>
        </div>
      </div>

      <div class="configs">
        <div class="config-item">
          <div class="label">{{ $t('aippt.config.language') }}</div>
          <Select class="config-content" v-model:value="language" :options="languageOptions" />
        </div>
        <div class="config-item">
          <div class="label">{{ $t('aippt.config.style') }}</div>
          <Select class="config-content" v-model:value="style" :options="styleOptions" />
        </div>
        <div class="config-item">
          <div class="label">{{ $t('aippt.config.model') }}</div>
          <Select class="config-content" v-model:value="model" :options="modelOptions" />
        </div>
        <div class="config-item">
          <div class="label">{{ $t('aippt.config.image') }}</div>
          <Select class="config-content" v-model:value="img" :options="imgOptions" />
        </div>
      </div>
    </div>

    <div class="preview" v-else-if="step === 'outline'">
      <div class="outline-header">
        <div class="outline-step-indicator">
          <div class="s-step" :class="{ active: outlineSubStep === 'raw' }" @click="outlineSubStep = 'raw'">
            <span class="s-num">1</span> BẢN TRÍCH XUẤT THÔ
          </div>
          <div class="s-arrow"><i-icon-park-outline:right /></div>
          <div class="s-step" :class="{ active: outlineSubStep === 'slides' }" @click="parsedSlides.length > 0 && (outlineSubStep = 'slides')">
            <span class="s-num">2</span> CHI TIẾT TỪNG SLIDE
          </div>
        </div>
      </div>
      
      <div class="comparison-container">
        <!-- GIAI ĐOẠN 1: SỬA VĂN BẢN THÔ (FULL WIDTH) -->
        <div v-if="outlineSubStep === 'raw'" class="comparison-panel raw-content full-width-panel">
          <div class="panel-label">
            <span>1. CHỈNH SỬA VĂN BẢN TRƯỚC KHI CHIA SLIDE</span>
          </div>
          <div class="panel-scroll">
            <TextArea 
              v-model:value="wordContent" 
              :rows="18"
              placeholder="Văn bản đã trích xuất..."
              class="raw-editor-full"
            />
            <div class="slide-count-preview" v-if="estimatedSlideCount > 0">
              <i-icon-park-outline:pie-five /> Dự kiến: <b>{{ estimatedSlideCount }}</b> slide
            </div>
            <Button type="primary" size="normal" class="action-btn-large" @click="triggerSlideDivision" :loading="outlineCreating">
              <i-icon-park-outline:pie-five class="icon" /> Phân chia Slide ngay >>
            </Button>
          </div>
        </div>

        <!-- GIAI ĐOẠN 2: SỬA DÀN Ý TỪNG SLIDE (FULL WIDTH) -->
        <div v-if="outlineSubStep === 'slides'" class="comparison-panel ai-outline full-width-panel" style="position: relative;">
          <div class="panel-label">
            <span>2. KIỂM TRA & SỬA NỘI DUNG TỪNG SLIDE ({{ parsedSlides.length }} slide)</span>
            <Button size="small" @click="outlineSubStep = 'raw'">Quay lại sửa văn bản thô</Button>
          </div>
          
          <!-- NÚT KHÔI PHỤC NỔI (CHỈ HIỆN KHI CÓ SLIDE ĐÃ XÓA) -->
          <div v-if="deletedSlidesStack.length > 0" class="floating-undo-btn" @click="restoreLastDeleted">
            <i-icon-park-outline:back /> Khôi phục slide vừa xóa (còn {{ deletedSlidesStack.length }})
          </div>

          <div class="panel-scroll slides-grid-full-max">
            <template v-if="parsedSlides.length > 0">
              <template v-for="(slide, index) in parsedSlides" :key="index">
                <!-- Nút chèn slide vào giữa -->
                <div class="insert-slide-line" @click="addSlideAt(index)">
                  <div class="line"></div>
                  <div class="plus-btn"><i-icon-park-outline:plus /> Chèn slide mới tại đây</div>
                  <div class="line"></div>
                </div>

                <div class="slide-card-pro">
                  <!-- Nút Xóa nổi ở góc -->
                  <div class="delete-slide-floating" @click="removeSlide(index)" title="Xóa slide này">
                    <i-icon-park-outline:delete />
                  </div>

                  <div style="padding: 10px 16px; background: #f8fafc; border-bottom: 1px solid #eee; display: flex; align-items: center; border-radius: 12px 12px 0 0;">
                    <b style="color: #a855f7; font-size: 13px; letter-spacing: 1px;">SLIDE {{ index + 1 }}</b>
                  </div>

                  <div style="padding: 24px; display: block !important; box-sizing: border-box;">
                    <div style="margin-bottom: 20px; width: 100%;">
                      <div style="font-size: 11px; font-weight: 800; color: #94a3b8; margin-bottom: 8px; text-transform: uppercase;">Tiêu đề chính:</div>
                      <textarea v-model="slide.title" rows="1"
                             style="width: 100%; padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 8px; font-weight: bold; font-size: 18px; color: #1e293b; background: #fff; outline: none; resize: none; box-sizing: border-box; display: block; border-left: 4px solid #a855f7;"></textarea>
                    </div>

                    <div v-if="slide.subtitle" style="margin-bottom: 20px; width: 100%;">
                      <div style="font-size: 11px; font-weight: 800; color: #94a3b8; margin-bottom: 8px; text-transform: uppercase;">Tiêu đề phụ:</div>
                      <textarea v-model="slide.subtitle" rows="1"
                             style="width: 100%; padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 8px; font-weight: 500; font-size: 15px; color: #475569; background: #fdfaff; outline: none; resize: none; box-sizing: border-box; display: block; border-left: 4px solid #d8b4fe;"></textarea>
                    </div>

                    <div style="width: 100%;">
                      <div style="font-size: 11px; font-weight: 800; color: #94a3b8; margin-bottom: 8px; text-transform: uppercase;">Nội dung hiển thị:</div>
                      <textarea v-model="slide.content" 
                                style="width: 100%; padding: 12px 16px; border: 1px solid #e2e8f0; border-radius: 8px; min-height: 150px; font-size: 15px; color: #475569; background: #fff; outline: none; line-height: 1.8; resize: vertical; box-sizing: border-box; display: block; border-left: 4px solid #cbd5e1;"></textarea>
                    </div>
                  </div>
                </div>
              </template>

              <!-- Nút thêm vào cuối -->
              <div class="add-slide-btn" @click="addSlide" style="margin-top: 30px; margin-bottom: 100px;">
                <i-icon-park-outline:plus /> Thêm slide mới vào cuối bài thuyết trình
              </div>
            </template>
            <template v-else>
              <div class="empty-agent-slides">
                <i-icon-park-outline:doc-fail style="font-size: 48px; color: #cbd5e1; margin-bottom: 16px;" />
                <div style="color: #64748b; font-size: 16px;">Agent không tìm thấy cấu trúc slide phù hợp trong văn bản này.</div>
                <div style="color: #94a3b8; font-size: 13px; margin-top: 8px;">Hãy thử điều chỉnh lại văn bản thô hoặc chọn model khác.</div>
                <Button @click="outlineSubStep = 'raw'" style="margin-top: 20px;">Quay lại sửa văn bản</Button>
              </div>
            </template>
          </div>
        </div>
      </div>

      <div class="btns">
        <Button class="btn" @click="step = 'input'" :disabled="outlineCreating">{{ $t('aippt.prevStep') }}</Button>
        <Button class="btn" type="primary" @click="finalStepToTemplate" :disabled="outlineCreating || parsedSlides.length === 0">Chọn mẫu thiết kế >></Button>
      </div>
    </div>

    <div class="select-template" v-else-if="step === 'template'">
      <div class="template-header">
        <div class="t-title">Chọn mẫu thiết kế</div>
        
        <!-- Tab chuyển đổi phase (Chỉ hiện khi dùng chế độ 3 phần) -->
        <div class="template-phase-tabs" v-if="threePartMode">
          <div class="t-tabs">
            <div class="t-tab" :class="{ active: templatePhase === 'intro' }" @click="templatePhase = 'intro'">1. Mở đầu</div>
            <div class="t-tab" :class="{ active: templatePhase === 'body' }" @click="templatePhase = 'body'">2. Nội dung</div>
            <div class="t-tab" :class="{ active: templatePhase === 'end' }" @click="templatePhase = 'end'">3. Kết thúc</div>
          </div>
        </div>
      </div>

      <!-- Tab chuyển đổi giữa mẫu hệ thống và mẫu người dùng -->
      <div class="template-source-tabs">
        <div class="ts-tab" :class="{ active: templateSource === 'system' }" @click="templateSource = 'system'">
          Mẫu hệ thống
        </div>
        <div class="ts-tab" :class="{ active: templateSource === 'user' }" @click="templateSource = 'user'">
          Mẫu của tôi
          <span class="ts-count" v-if="userTemplates.length > 0">({{ userTemplates.length }})</span>
        </div>
      </div>

      <div class="template-actions" v-if="templateSource === 'user'">
        <Button size="small" @click="handleUploadPptxTemplate">
          <i-icon-park-outline:plus style="margin-right: 4px;" /> Tải lên PPTX
        </Button>
        <Button size="small" @click="handleUploadJsonTemplate" style="margin-left: 10px;">
          <i-icon-park-outline:upload style="margin-right: 4px;" /> Nhập file JSON
        </Button>
      </div>

      <!-- Mẫu hệ thống -->
      <div class="templates" v-if="templateSource === 'system' && filteredSystemTemplates.length > 0">
        <div 
          class="template" 
          :class="{ 'selected': getCurrentPhaseTemplate() === item.key }" 
          v-for="item in filteredSystemTemplates" 
          :key="item.key"
          @click="setPhaseTemplate(item.key)"
        >
          <div class="template-img">
            <img :src="item.img" alt="">
            <div class="template-mask">
              <i-icon-park-outline:check-one class="check-icon" />
            </div>
          </div>
          <div class="template-name">{{ item.name }}</div>
        </div>
      </div>

      <!-- Mẫu người dùng đã tải lên -->
      <div class="templates" v-else-if="templateSource === 'user' && userTemplates.length > 0">
        <div 
          class="template" 
          :class="{ 'selected': getCurrentPhaseTemplate() === item.id }" 
          v-for="item in userTemplates" 
          :key="item.id"
          @click="setPhaseTemplate(item.id)"
        >
          <div class="template-img">
            <img :src="item.cover" v-if="item.cover" alt="" class="cover-img">
            <div class="no-img" v-else>
              <i-icon-park-outline:folder-open />
            </div>
            <div class="template-mask">
              <i-icon-park-outline:check-one class="check-icon" />
            </div>
          </div>
          <div class="template-name">{{ item.name || 'Bản mẫu không tên' }}</div>
        </div>
      </div>

      <div class="empty-tip" v-else>
        <template v-if="templateSource === 'user'">
           Bạn chưa có mẫu thiết kế nào. 
          <span class="local-link" @click="handleUploadPptxTemplate">Tải lên mẫu PPTX</span>,
          <span class="local-link" @click="handleUploadJsonTemplate">Nhập file JSON</span> hoặc chuyển sang "Mẫu hệ thống".
        </template>
        <template v-else>Không tìm thấy mẫu thiết kế nào cho phần này.</template>
      </div>

      <div class="btns">
        <Button class="btn" @click="prevTemplatePhase()">{{ $t('aippt.prevStep') }}</Button>
        <Button class="btn" type="primary" @click="nextTemplatePhase()">{{ threePartMode && templatePhase !== 'end' ? 'Tiếp tục chọn mẫu' : 'Bắt đầu tạo Slide' }}</Button>
      </div>
    </div>

    <div class="generating" v-else-if="step === 'generating'">
      <div class="gen-box">
        <div class="gen-icon">
          <div class="loader-circle"></div>
          <i-icon-park-outline:magic class="icon" />
        </div>
        <div class="gen-text">AI đang thiết kế bài giảng của bạn...</div>
        <div class="gen-sub">{{ generationPhase }}</div>
        
        <!-- Progress Bar Nâng cấp -->
        <div class="progress-container">
          <div class="progress-bar-wrapper">
            <div class="progress-fill" :style="{ width: `${generationProgress}%` }"></div>
          </div>
          <div class="progress-info">
            <span class="p-percent">{{ Math.round(generationProgress) }}%</span>
            <span class="p-count" v-if="isSectionMode">Mục {{ currentSectionIndex + 1 }}/{{ sections.length }}</span>
          </div>
        </div>

        <div class="gen-tips">Mẹo: Hệ thống đang tự động chọn bố cục tốt nhất cho từng nội dung.</div>
      </div>
    </div>

    <!-- Dialog xác nhận tạo tiếp mục tiếp theo -->
    <div class="section-confirm-overlay" v-if="showSectionConfirm">
      <div class="section-confirm-card">
        <div class="sc-header">
          <i-icon-park-outline:check-one class="sc-icon" />
          <div class="sc-title">Hoàn thành Mục {{ romanNumeral(currentSectionIndex) }}</div>
        </div>
        <div class="sc-summary">
          <div class="sc-stat">
            <span class="sc-num">{{ sectionSlideCounts[currentSectionIndex] || 0 }}</span>
            <span class="sc-label">slide đã tạo</span>
          </div>
          <div class="sc-stat">
            <span class="sc-num">{{ currentSectionIndex + 1 }}/{{ sections.length }}</span>
            <span class="sc-label">mục hoàn thành</span>
          </div>
          <div class="sc-stat">
            <span class="sc-num">{{ slidesStore.slides.length }}</span>
            <span class="sc-label">tổng slide</span>
          </div>
        </div>
        <div class="sc-next-preview" v-if="currentSectionIndex + 1 < sections.length">
          <div class="sc-next-label">Mục tiếp theo:</div>
          <div class="sc-next-title">{{ extractSectionTitle(sections[currentSectionIndex + 1]) }}</div>
        </div>
        <div class="sc-actions">
          <Button @click="stopSequential()">Dừng lại</Button>
          <Button type="primary" @click="continueNextSection()" v-if="currentSectionIndex + 1 < sections.length">
            Tiếp tục tạo Mục {{ romanNumeral(currentSectionIndex + 1) }} →
          </Button>
          <Button type="primary" @click="stopSequential()" v-else>
            Hoàn thành!
          </Button>
        </div>
      </div>
    </div>

    <FullscreenSpin :spinning="loading" :tip="t('aippt.generatingOutline')" v-if="step !== 'generating'" />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, watch, useTemplateRef } from 'vue'
import { usePPTAgentOrchestrator } from '@/agent/orchestrator/PPTAgentOrchestrator'
import Button from '@/components/Button.vue'
import Input from '@/components/Input.vue'
import Select from '@/components/Select.vue'
import Switch from '@/components/Switch.vue'
import TextArea from '@/components/TextArea.vue'
import axios from 'axios'
import message from '@/utils/message'
import { useI18n } from 'vue-i18n'
import { nanoid } from 'nanoid'
import 'md-editor-v3/lib/preview.css'

import { useMainStore, useSlidesStore } from '@/store'
import { AI_SYSTEM_TEMPLATES, TEMPLATE_KEY_TO_FILE } from '@/configs/aiTemplates'
import { markdownToSlides } from '@/utils/markdownToSlides'
import useAIPPT from '@/hooks/useAIPPT'
import api from '@/services'
import { 
  getDeepSeekAPIKey, setDeepSeekAPIKey,
  getFreeLLMAPIKey, setFreeLLMAPIKey,
  getFreeLLMBaseURL, setFreeLLMBaseURL,
} from '@/utils/storage'
import { 
  DEEPSEEK_MODELS, FREELLM_MODELS 
} from '@/configs/ai'
import NovitaService from '@/services/novita'
import * as imageLibrary from '@/services/imageLibrary'

const { t } = useI18n()
const mainStore = useMainStore()
const slidesStore = useSlidesStore()
const { presetImgPool, AIPPT: renderAIPPT, resetAIPPTSession } = useAIPPT()

const step = ref<'input' | 'outline' | 'template' | 'generating'>('input')
const showSettings = ref(false)
const showApiKeys = ref(false)
const keyword = ref('')
const loading = ref(false)
const outline = ref('')
const outlineCreating = ref(false)
const overwrite = ref(true)
const strictMode = ref(localStorage.getItem('aippt_strict_mode') === 'true')
const useStructureDirectly = ref(localStorage.getItem('aippt_direct_mode') === 'true')
const threePartMode = ref(localStorage.getItem('aippt_three_part_mode') === 'true')
const currentInputTab = ref<'intro' | 'body' | 'end'>('intro')
const introContent = ref('')
const bodyContent = ref('')
const endContent = ref('')
const generationStep = ref(0)
const generationPhase = ref('')

const selectedTemplate = ref('1')
const introTemplate = ref('')
const bodyTemplate = ref('')
const endTemplate = ref('')
const templatePhase = ref<'intro' | 'body' | 'end'>('intro')

const language = ref('Tiếng Việt')
const languageOptions = [
  { value: 'Tiếng Việt', label: 'Tiếng Việt' },
  { value: 'English', label: 'English' },
  { value: '中文', label: '中文' },
]

const style = ref(t('aippt.styleGeneral'))
const styleOptions = [
  { value: t('aippt.styleGeneral'), label: t('aippt.styleGeneral') },
  { value: t('aippt.styleAcademic'), label: t('aippt.styleAcademic') },
  { value: t('aippt.styleBusiness'), label: t('aippt.styleBusiness') },
  { value: t('aippt.styleCreative'), label: t('aippt.styleCreative') },
]

const model = ref(localStorage.getItem('pptist_ai_model') || 'freellm/auto')
const modelOptions = [
  ...DEEPSEEK_MODELS,
  ...FREELLM_MODELS
]

const img = ref('ai-create')
const imgOptions = [
  { value: 'ai-create', label: 'AI tự vẽ hình (Lazy Load)' },
  { value: 'user-library', label: 'Dùng thư viện ảnh của bạn' },
  { value: 'test', label: 'Ảnh ngẫu nhiên (Test)' },
  { value: 'none', label: 'Không dùng hình ảnh' },
]

const systemTemplates = AI_SYSTEM_TEMPLATES

const filteredSystemTemplates = computed(() => {
  console.log('--- DEBUG TEMPLATES ---', {
    source: templateSource.value,
    threePart: threePartMode.value,
    phase: templatePhase.value,
    allCount: systemTemplates.length,
    registeredKeys: systemTemplates.map(t => t.key)
  })
  if (!threePartMode.value) return systemTemplates
  return systemTemplates.filter(t => t.categories.includes(templatePhase.value))
})

const generationStatus = computed(() => {
  if (generationStep.value === 1) return 'Đang khởi tạo bản vẽ...'
  if (generationStep.value === 2) {
    const phaseText = generationPhase.value ? `[${generationPhase.value}] ` : ''
    return `${phaseText}Đang tạo nội dung slide (${mainStore.aipptProgressCount})...`
  }
  if (generationStep.value === 3) return 'Đã xong! Đang mở trình chỉnh sửa...'
  return ''
})

const generationProgress = computed(() => {
  if (step.value !== 'generating') return 0
  
  if (!isSectionMode.value) {
    if (generationStep.value === 1) return 20
    if (generationStep.value === 2) return Math.min(30 + mainStore.aipptProgressCount * 8, 95)
    return 100
  }

  // Chế độ tạo theo mục (Sequential)
  const total = sections.value.length
  if (total === 0) return 0
  
  const basePerSection = 100 / total
  const completedSectionsProgress = currentSectionIndex.value * basePerSection
  
  let currentStepProgress = 0
  if (generationStep.value === 1) currentStepProgress = basePerSection * 0.2 // Đang chuẩn bị
  else if (generationStep.value === 2) currentStepProgress = basePerSection * 0.8 // Đang vẽ
  else if (generationStep.value === 3) currentStepProgress = basePerSection // Xong mục này
  
  return Math.min(99.9, completedSectionsProgress + currentStepProgress)
})

const deepseekKey = ref(getDeepSeekAPIKey())
const freellmKey = ref(getFreeLLMAPIKey())
const freellmURL = ref(getFreeLLMBaseURL())
const splitBySections = ref(false)
const sections = ref<string[]>([])
const currentSectionIndex = ref(0)
const isSectionMode = ref(false)
const showSectionConfirm = ref(false)
const sectionSlideCounts = ref<number[]>([])
const MAX_SLIDES_PER_SECTION = 8 // ⚡ GIẢM từ 15 xuống 8 để khống chế tổng số slide không quá 40

// Helper: Số La Mã từ index (0-based)
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV']
const romanNumeral = (idx: number) => ROMAN[idx] || `${idx + 1}`

// Helper: Trích tiêu đề mục từ nội dung
const extractSectionTitle = (content: string) => {
  if (!content) return ''
  const firstLine = content.split('\n').find(l => l.trim().length > 0) || ''
  return firstLine.replace(/^[#\s*]+/, '').slice(0, 60)
}

const libraryCount = ref(0)
const updateLibraryCount = () => {
  libraryCount.value = imageLibrary.getImageLibrary().length
}
updateLibraryCount()

const handleImportImages = async () => {
  try {
    const imgs = await imageLibrary.importFromImageFiles()
    if (imgs.length > 0) {
      imageLibrary.addImagesToLibrary(imgs)
      updateLibraryCount()
      message.success(`Đã thêm ${imgs.length} ảnh vào thư viện!`)
    }
  }
  catch (err) {
    message.error('Lỗi khi tải ảnh')
  }
}

const handleImportLibrary = async () => {
  try {
    const imgs = await imageLibrary.importFromJsonFile()
    if (imgs.length > 0) {
      imageLibrary.addImagesToLibrary(imgs)
      updateLibraryCount()
      message.success(`Đã nhập thành công ${imgs.length} ảnh từ JSON!`)
    }
  }
  catch (err) {
    message.error('Lỗi khi đọc file JSON')
  }
}

const handleClearLibrary = () => {
  imageLibrary.clearImageLibrary()
  updateLibraryCount()
  message.success('Đã xóa sạch thư viện ảnh')
}

// Cache đã bị xóa hoàn toàn theo yêu cầu

const userTemplates = ref<any[]>([])
const templateSource = ref<'system' | 'user'>('system')

const fetchUserTemplates = async () => {
  try {
    userTemplates.value = await api.getTemplates()
  }
  catch (err) { /* ignore */ }
}

watch(deepseekKey, (newVal) => {
  setDeepSeekAPIKey(newVal)
})

watch(freellmKey, (newVal) => {
  setFreeLLMAPIKey(newVal)
})

watch(freellmURL, (newVal) => {
  setFreeLLMBaseURL(newVal)
})

watch(strictMode, (newVal) => {
  localStorage.setItem('aippt_strict_mode', newVal ? 'true' : 'false')
})

watch(useStructureDirectly, (newVal) => {
  localStorage.setItem('aippt_direct_mode', newVal ? 'true' : 'false')
})

watch(threePartMode, (newVal) => {
  localStorage.setItem('aippt_three_part_mode', newVal ? 'true' : 'false')
})

watch(model, (newVal) => {
  localStorage.setItem('pptist_ai_model', newVal)
})

watch(step, (newVal) => {
  if (newVal === 'template') fetchUserTemplates()
})

// Đồng bộ generationStep với trạng thái generating từ store
watch(() => mainStore.isAIPPTGenerating, (generating) => {
  if (generating && generationStep.value === 1) {
    generationStep.value = 2
  }
})

// Watch aipptProgressCount để tự động chuyển generationStep lên 2 nếu có progress
watch(() => mainStore.aipptProgressCount, (count) => {
  if (count > 0 && generationStep.value === 1) {
    generationStep.value = 2
  }
})

const outlineRef = useTemplateRef<HTMLElement>('outlineRef')
const inputRef = useTemplateRef<any>('inputRef')
const fileInputRef = useTemplateRef<HTMLInputElement>('fileInputRef')
const wordFileName = ref('')
const wordContent = ref('')

onMounted(() => {
  setTimeout(() => {
    inputRef.value?.focus()
  }, 500)
})

const smartProcessContent = (text: string) => {
  const lines = text.split('\n')
  return lines.map(line => {
    let trimmed = line.trim()
    if (!trimmed) return ''

    // 0. Làm sạch triệt để: Xóa các dấu bullet (-), số thứ tự lặp và CẢ các dấu Markdown cũ (#, ##, ###)
    // Điều này giúp nút "Tối ưu cấu trúc" có thể định dạng lại từ đầu
    // Xóa các ký tự dạng (00.05) - số trong ngoặc đơn từ tài liệu word
    trimmed = trimmed.replace(/^\([\d.]+\)\s*/, '')
    trimmed = trimmed.replace(/^([-*+•]|\d+\.\d+|\d+\.|\w\)|#+)\s+/, '')
    
    // Nếu sau khi xóa vẫn còn dấu # (trường hợp dính liền), xóa tiếp
    trimmed = trimmed.replace(/^#+\s*/, '')

    // 1. Nhận diện Tiêu đề Slide (Header)
    // Cấp 1 (#): Phần một, Phần hai, Phần ba... (từ khóa "Phần" + chữ)
    const isPartHeader = /^Phần\s+(một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|nhất|nhì|thứ\s+\w+)/i.test(trimmed)
    
    // Cấp 2 (##): I. II., Chương, Mục (không phải Mục tiêu)
    // ⚡ CHÚ Ý: Không dùng cờ /i cho Roman Numerals để tránh chữ "m" trong Mục tiêu
    const isRoman = /^[IVXLCDM]+\.?(\s+|$)/.test(trimmed)
    const isBigKeyword = /^(?:Chương|Mục|Bài|LỜI\s+MỞ\s+ĐẦU|TỔNG\s+KẾT)(\s+|$)/i.test(trimmed) && !/^Mục\s*tiêu/i.test(trimmed)
    const isBigHeader = isRoman || isBigKeyword
    
    // Cấp 3 (###): 1. 2. 3.
    const isSubHeader = /^\d+\.?(\s+|$)/.test(trimmed)
    
    // Cấp 4 (####): a) b) c.
    const isSmallHeader = /^[a-z][.)](\s+|$)/i.test(trimmed) && !/^[IVX]\.?(\s+|$)/i.test(trimmed)
    
    // Cấp 5 (#####): * hoặc kết thúc bằng :
    const isTinyHeader = (/^\*/.test(trimmed) || trimmed.endsWith(':')) && trimmed.length < 100

    if (line.startsWith('#')) return line

    if (isPartHeader) return '# ' + trimmed
    if (isBigHeader) return '## ' + trimmed
    if (isSubHeader) return '### ' + trimmed
    if (isSmallHeader) return '#### ' + trimmed
    if (isTinyHeader) return '##### ' + trimmed

    // 3. Nội dung chi tiết: Đảm bảo có gạch đầu dòng
    if (trimmed.startsWith('|')) return trimmed
    if (trimmed.startsWith('-') || trimmed.startsWith('+')) return trimmed
    
    return '- ' + trimmed
  }).filter(l => l !== '').join('\n')
}

const reformatWordContent = () => {
  if (!wordContent.value) return
  wordContent.value = smartProcessContent(wordContent.value)
  message.success('Đã tối ưu lại cấu trúc văn bản!')
}

const clickWordUpload = () => {
  fileInputRef.value?.click()
}

const onWordFileChange = async (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return

  wordFileName.value = file.name
  const ext = file.name.split('.').pop()?.toLowerCase()
  
  loading.value = true
  const loadMsg = message.loading('Đang phân tích cấu trúc tài liệu...', { duration: 0 })

  try {
    const sanitizeMD = (text: string) => {
      const clean = text
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]+/g, ' ')
        // Hỗ trợ đầy đủ Unicode Tiếng Việt (U+00C0 đến U+1EF9)
        .replace(/[^\x20-\x7E\xA0-\u1EF9\n\r\t]/g, '')
        // Loại bỏ số trong ngoặc đơn kiểu (00.05) theo yêu cầu người dùng
        .replace(/\(\d+([.:,]\d+)*\)/g, '')
        .trim()
      
      // ⚡ CHÚ Ý: Nếu văn bản đã có cấu trúc Markdown (#), ta giữ nguyên
      if (clean.includes('## ') || clean.includes('### ')) return clean
      
      return smartProcessContent(clean)
    }

    if (ext === 'pdf' || ext === 'docx' || ext === 'doc') {
      const res = await api.parseDocument(file)
      wordContent.value = sanitizeMD(res.content)
      keyword.value = file.name.replace(/\.[^.]+$/, '')
    }
    else {
      const reader = new FileReader()
      const text = await new Promise<string>((resolve) => {
        reader.onload = (event) => resolve(new TextDecoder('utf-8').decode(event.target?.result as ArrayBuffer))
        reader.readAsArrayBuffer(file)
      })
      wordContent.value = sanitizeMD(text)
      keyword.value = file.name.replace(/\.[^.]+$/, '')
    }

    // === PARSER NÂNG CẤP: Nhận diện Mục La Mã + Markdown heading ===
    const splitIntoSections = (content: string): string[] => {
      // Regex tìm dòng bắt đầu bằng số La Mã hoặc heading Markdown
      const sectionHeaderRegex = /^(?:#{1,2}\s+\S|(?:I{1,3}V?|V?I{0,3}|IX|IV|XI{0,3}|X{0,2}(?:IX|IV|V?I{0,3}))(?:\.\s+|\s*[:\-]\s+|\s+)\S)/im
      const lines = content.split('\n')
      const sectionStarts: number[] = []

      lines.forEach((line, idx) => {
        if (sectionHeaderRegex.test(line.trim()) && line.trim().length > 2) {
          sectionStarts.push(idx)
        }
      })

      if (sectionStarts.length <= 1) return [content] // Không tìm thấy cấu trúc mục rõ ràng

      const parts: string[] = []
      for (let i = 0; i < sectionStarts.length; i++) {
        const start = sectionStarts[i]
        const end = sectionStarts[i + 1] ?? lines.length
        parts.push(lines.slice(start, end).join('\n').trim())
      }
      return parts.filter(p => p.length > 50)
    }

    const mergeSmallSections = (parts: string[]): string[] => {
      if (parts.length <= 15) return parts
      const merged: string[] = []
      let buffer = ''
      
      parts.forEach((p, idx) => {
        buffer += (buffer ? '\n\n' : '') + p
        // Nếu buffer đã đủ dài (> 4000 ký tự) hoặc đây là phần cuối, đẩy vào merged
        // Hoặc nếu đã có quá nhiều mục (> 15), bắt đầu gộp mạnh tay hơn
        if (buffer.length > 4000 || idx === parts.length - 1 || (merged.length >= 12 && buffer.length > 2000)) {
          merged.push(buffer)
          buffer = ''
        }
      })
      api.remoteLog(`[SECTION] Đã gộp từ ${parts.length} mục xuống còn ${merged.length} mục để tối ưu số lượng slide.`, 'info')
      return merged
    }

    const detectedSections = mergeSmallSections(splitIntoSections(wordContent.value))
    
    if (detectedSections.length > 1 && !threePartMode.value) {
      sections.value = detectedSections
      splitBySections.value = true
      isSectionMode.value = true
      message.success(`Đã phát hiện ${detectedSections.length} mục trong tài liệu. Sử dụng chế độ tạo tuần tự!`)
    }
    else {
      sections.value = []
      splitBySections.value = false
      isSectionMode.value = false
      if (threePartMode.value) {
        if (currentInputTab.value === 'intro') introContent.value = wordContent.value
        else if (currentInputTab.value === 'body') bodyContent.value = wordContent.value
        else endContent.value = wordContent.value
        message.success(`Đã nạp tài liệu vào phần ${currentInputTab.value === 'intro' ? 'Mở đầu' : currentInputTab.value === 'body' ? 'Nội dung' : 'Kết thúc'}`)
      }
      else {
        message.success(t('aippt.wordUploadSuccess'))
      }
    }
  }
  catch (err) {
    message.error('Lỗi khi phân tích tài liệu. Hãy thử lại hoặc dùng văn bản thuần.')
  }
  finally {
    loading.value = false
    loadMsg.close()
  }
}

const createOutline = async () => {
  if (!keyword.value) return message.error(t('aippt.inputThemeFirst'))

  // NẾU CÓ WORD CONTENT (BẢN TRÍCH XUẤT CỦA FRONTEND), SỬ DỤNG LUÔN KHÔNG CẦN AI
  if (wordContent.value) {
    loading.value = false
    outlineCreating.value = false
    outline.value = wordContent.value
    step.value = 'outline'
    message.success('Đã nạp văn bản nguyên văn từ tài liệu. Hệ thống sẽ giữ độ chính xác tuyệt đối của nội dung!')
    return
  }

  loading.value = true
  outlineCreating.value = true
  outline.value = ''

  try {
    const stream = await api.AIPPT_Outline({
      content: wordContent.value || keyword.value,
      language: language.value,
      model: model.value,
    })
    
    if (typeof stream === 'object' && stream.state === -1) {
      loading.value = false
      outlineCreating.value = false
      return message.error(stream.message || t('toolbar.aiModelBusy'))
    }

    if (!stream || !stream.body) {
      loading.value = false
      outlineCreating.value = false
      return message.error('Invalid response from API')
    }

    loading.value = false
    step.value = 'outline'

    const reader: ReadableStreamDefaultReader = stream.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let timeoutId: ReturnType<typeof setTimeout>
    
    const resetTimeout = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        reader.cancel()
        outline.value = getMdContent(outline.value)
        outline.value = outline.value.replace(/<!--[\s\S]*?-->/g, '')
        outlineCreating.value = false
        message.warning('Stream timeout - outline generation incomplete')
      }, 300000) 
    }
    
    const readStream = () => {
      resetTimeout()
      
      reader.read().then(({ done, value }) => {
        if (done) {
          clearTimeout(timeoutId)
          outline.value = getMdContent(outline.value)
          outline.value = outline.value.replace(/<!--[\s\S]*?-->/g, '')
          api.remoteLog(`[OUTLINE-FINAL] Outline generated:\n${outline.value.slice(0, 500)}...`, 'info')
          outlineCreating.value = false
          return
        }
    
        try {
          const chunk = decoder.decode(value, { stream: true })
          outline.value += chunk

          if (outlineRef.value) {
            outlineRef.value.scrollTop = outlineRef.value.scrollHeight + 20
          }
        }
        catch (decodeErr) {
          clearTimeout(timeoutId)
          api.remoteLog(`Outline Decode Error: ${decodeErr}`, 'error')
          message.error('Failed to decode stream response')
          outlineCreating.value = false
          return
        }

        readStream()
      }).catch(err => {
        clearTimeout(timeoutId)
        api.remoteLog(`Outline Stream Read Error: ${err}`, 'error')
        outlineCreating.value = false
        if (outline.value.length > 0) {
          outline.value = getMdContent(outline.value).replace(/<!--[\s\S]*?-->/g, '')
          message.warning('Stream interrupted - showing partial outline')
        }
        else {
          message.error('Failed to generate outline')
        }
      })
    }
    
    readStream()
  }
  catch (err) {
    loading.value = false
    outlineCreating.value = false
    api.remoteLog(`Outline Creation Error: ${err}`, 'error')
    message.error(t('aippt.outlineError') || 'Failed to create outline')
  }
}


const getTemplateData = async (tid: string) => {
  if (!tid) return null
  let tData: any = null
  if (templateSource.value === 'system') {
    // Validate: nếu tid là UUID (dài > 20 ký tự, có dấu -) thì không phải template key hợp lệ
    const isUUID = tid.length > 20 && tid.includes('-')
    if (isUUID) {
      api.remoteLog(`[getTemplateData] Phát hiện UUID "${tid}" thay vì template key. Fallback về template mặc định.`, 'warn')
      // Fallback về template_1 (Thanh lịch)
      tid = '1'
    }
    
    const mappedFile = TEMPLATE_KEY_TO_FILE[tid] || tid
    try {
      // Thêm timeout 10s để tránh treo
      const response = await Promise.race([
        api.getMockData(mappedFile),
        new Promise((_, reject) => setTimeout(() => reject(new Error(`Timeout loading template ${mappedFile}`)), 10000))
      ])
      api.remoteLog(`[getTemplateData] Response type: ${typeof response} ${response ? Object.keys(response).join(',') : 'null'}`, 'info')
      // axios interceptor đã extract .data, nếu response là string thì parse JSON
      if (typeof response === 'string') {
        try {
          tData = JSON.parse(response)
        }
        catch {
          tData = null
        }
      }
      else {
        tData = response
      }
      api.remoteLog(`[getTemplateData] tData type: ${typeof tData} ${tData ? `keys: ${Object.keys(tData).join(',')}` : 'null/undefined'}`, 'info')
      api.remoteLog(`[getTemplateData] tData.slides: ${tData?.slides?.length || 0} slides`, 'info')
      
      // VALIDATE: Nếu tData không có slides hoặc slides rỗng, fallback về template_1
      if (!tData || !tData.slides || !Array.isArray(tData.slides) || tData.slides.length === 0) {
        api.remoteLog(`[getTemplateData] Template "${tid}" (file: ${mappedFile}) không có slides hợp lệ! Fallback về template_1`, 'warn')
        const fallbackResponse = await api.getMockData('template_1')
        if (typeof fallbackResponse === 'string') {
          try {
            tData = JSON.parse(fallbackResponse)
          }
          catch {
            tData = null
          }
        }
        else {
          tData = fallbackResponse
        }
        if (!tData || !tData.slides || !Array.isArray(tData.slides) || tData.slides.length === 0) {
          api.remoteLog(`[getTemplateData] Template_1 cũng không có slides hợp lệ!`, 'error')
          return null
        }
        api.remoteLog(`[getTemplateData] ✅ Fallback thành công: template_1 có ${tData.slides.length} slides`, 'info')
      }
    }
    catch (err) {
      api.remoteLog(`[getTemplateData] Lỗi khi tải template "${tid}" (file: ${mappedFile}): ${err}`, 'error')
      // Fallback: thử tải template_1
      try {
        api.remoteLog(`[getTemplateData] Thử fallback về template_1...`, 'warn')
        const fallbackResponse = await api.getMockData('template_1')
        if (typeof fallbackResponse === 'string') {
          try {
            tData = JSON.parse(fallbackResponse)
          }
          catch {
            tData = null
          }
        }
        else {
          tData = fallbackResponse
        }
        if (tData && tData.slides && Array.isArray(tData.slides) && tData.slides.length > 0) {
          api.remoteLog(`[getTemplateData] ✅ Fallback template_1 thành công: ${tData.slides.length} slides`, 'info')
        }
        else {
          return null
        }
      }
      catch {
        return null
      }
    }
  }
  else {
    // Luôn ưu tiên tìm trong cache trước
    tData = (userTemplates.value || []).find(t => t.id === tid)
    
    // Nếu không thấy (có thể do mới lưu từ menu khác), hãy fetch lại từ API
    if (!tData) {
      api.remoteLog(`[getTemplateData] Không tìm thấy template "${tid}" trong cache, đang fetch lại từ API...`, 'info')
      await fetchUserTemplates()
      tData = (userTemplates.value || []).find(t => t.id === tid)
    }
  }
  return tData
}

const nextTemplatePhase = () => {
  api.remoteLog('nextTemplatePhase called', 'info', { 
    currentPhase: templatePhase.value, 
    threePartMode: threePartMode.value,
    selectedTemplate: selectedTemplate.value 
  })
  
  if (!threePartMode.value) return createPPT()
  
  if (templatePhase.value === 'intro') {
    introTemplate.value = selectedTemplate.value
    templatePhase.value = 'body'
    const defaultTid = (userTemplates.value && userTemplates.value.length) ? userTemplates.value[0].id : '1'
    selectedTemplate.value = bodyTemplate.value || defaultTid
  }
  else if (templatePhase.value === 'body') {
    bodyTemplate.value = selectedTemplate.value
    templatePhase.value = 'end'
    const defaultTid = (userTemplates.value && userTemplates.value.length) ? userTemplates.value[0].id : '1'
    selectedTemplate.value = endTemplate.value || defaultTid
  }
  else {
    endTemplate.value = selectedTemplate.value
    if (isSectionMode.value) startSequentialGeneration()
    else createPPT()
  }
}

const getCurrentPhaseTemplate = () => {
  if (templatePhase.value === 'intro') return introTemplate.value || '1'
  if (templatePhase.value === 'body') return bodyTemplate.value || '1'
  return endTemplate.value || '1'
}

const setPhaseTemplate = (tid: string) => {
  selectedTemplate.value = tid
  if (templatePhase.value === 'intro') introTemplate.value = tid
  else if (templatePhase.value === 'body') bodyTemplate.value = tid
  else endTemplate.value = tid
}

const prevTemplatePhase = () => {
  if (!threePartMode.value) {
    step.value = 'outline'
    return
  }

  if (templatePhase.value === 'end') {
    templatePhase.value = 'body'
    selectedTemplate.value = bodyTemplate.value
  }
  else if (templatePhase.value === 'body') {
    templatePhase.value = 'intro'
    selectedTemplate.value = introTemplate.value
  }
  else {
    step.value = 'outline'
  }
}


const outlineSubStep = ref<'raw' | 'slides'>('raw')

// --- LOGIC CHO SLIDE CARDS ---
// ⚡ Đồng bộ với SlideDraft từ markdownToSlides.ts (có type và isFixedMarker)
interface SlideDraft {
  title: string
  subtitle?: string
  content: string
  type?: 'cover' | 'contents' | 'content' | 'end' | 'transition'
  isFixedMarker?: boolean
}
const parsedSlides = ref<SlideDraft[]>([])

// Ước tính số lượng slide từ văn bản thô (hiển thị trước khi chia)
const estimatedSlideCount = computed(() => {
  if (!wordContent.value) return 0
  try {
    const slides = markdownToSlides(wordContent.value)
    return slides.length
  } catch {
    return 0
  }
})

// ─── Agent Orchestrator ──────────────────────────────────────────
const { state: agentState, run: runAgent } = usePPTAgentOrchestrator()

/**
 * ⚡ TỰ ĐỘNG THÊM SLIDE MỤC LỤC NẾU CHƯA CÓ (Đúng chuẩn 8 bước)
 * Ưu tiên lấy các slide transition (Phần/Chương) làm mục lục.
 */
const ensureTOCSlide = () => {
  const hasTOC = parsedSlides.value.some(s => {
    if (s.type === 'contents') return true
    const title = (s.title || '').toLowerCase()
    return (title.includes('mục lục') || title.includes('contents')) && !/^[ivx\d]+\./i.test(title)
  })

  api.remoteLog(`[TOC-CHECK] hasTOC=${hasTOC}, total=${parsedSlides.value.length}`, 'info')

  if (!hasTOC && parsedSlides.value.length >= 3) {
    // Ưu tiên lấy các slide transition (chương/mục) làm mục lục
    const sections = parsedSlides.value.filter(s => s.type === 'transition')
    
    // Nếu không có slide transition, lấy các slide nội dung (loại bỏ cover/end)
    const targets = sections.length > 0 ? sections : parsedSlides.value.filter(s => s.type !== 'cover' && s.type !== 'end')
    
    const tocItems = targets
      .slice(0, 6) // Lấy tối đa 6 mục chính để slide trông thoáng và chuyên nghiệp
      .map(s => {
        let t = s.title || ''
        t = t.replace(/<[^>]+>/g, '') // Loại bỏ HTML tags
        t = t.replace(/^(?:mục|phần|bài|chương|lesson|chapter|section|part)\s*(?:[ivxlcdm]+|\d+|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)\b(?![a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])[:\s\-.]*/i, '') // Loại bỏ từ khóa chương/mục kèm số
        t = t.replace(/^[ivxlcdm]+(?![a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ])[:\s\-.]*/i, '') // Loại bỏ số La Mã đứng đầu
        t = t.replace(/^[\d\.\:\s\-]+/i, '') // Loại bỏ số thường đứng đầu
        return t.trim()
      })
      .filter(t => t.length > 2)

    if (tocItems.length >= 2) {
      api.remoteLog(`[TOC-CHECK] Inserting TOC slide with ${tocItems.length} items.`, 'info')
      const tocSlide: SlideDraft = {
        title: 'MỤC LỤC',
        subtitle: 'Tổng quan các nội dung chính',
        content: tocItems.map((item, idx) => `${idx + 1}. ${item}`).join('\n'),
        items: tocItems,
        type: 'contents',
        badge: 'Mục lục'
      }
      parsedSlides.value.splice(1, 0, tocSlide)
    }
  }
}

const triggerSlideDivision = async () => {
  if (!wordContent.value) return message.warning('Vui lòng nhập hoặc sửa nội dung trước!')
  
  // Reset kết quả cũ để tránh bị gộp slide
  parsedSlides.value = []
  
  // ⚡ TỐI ƯU: Parse Markdown trực tiếp ở client - cực nhanh (0ms - 5ms)
  // Không gọi AI, không gọi API, không streaming
  // markdownToSlides() dùng regex thuần túy, xử lý ngay trên trình duyệt
  const slides = markdownToSlides(wordContent.value)
  api.remoteLog(`[DIVISION] Chạy logic phân chia mới. Nhận được ${slides.length} slides gốc.`, 'info')
  
  // ⚡ LỌC SLIDE TRANSITION RỖNG (UI level)
  // Loại bỏ các slide có type=transition nhưng không có nội dung thực chất
  const filterEmptyTransitions = (rawSlides: SlideDraft[]) => {
    return rawSlides.filter(s => {
      const contentLen = (s.content || '').trim().length
      const itemCount = Array.isArray(s.items) ? s.items.length : 0
      const isEmptyTransition = s.type === 'transition' && contentLen < 20 && itemCount < 2
      if (isEmptyTransition) {
        api.remoteLog(`[DIVISION] Bỏ slide transition rỗng: "${s.title}"`, 'warn')
      }
      return !isEmptyTransition
    })
  }

  if (slides.length === 0) {
    // thử fallbackByParagraph ngay tại client thay vì gọi AI
    const { fallbackByParagraph } = await import('@/utils/markdownToSlides')
    const fallbackSlides = fallbackByParagraph(wordContent.value)
    
    if (fallbackSlides.length > 0) {
      parsedSlides.value = filterEmptyTransitions(fallbackSlides)
      
      // ⚡ TỰ ĐỘNG THÊM SLIDE MỤC LỤC NẾU CHƯA CÓ
      ensureTOCSlide()

      outlineSubStep.value = 'slides'
      message.success(`Đã phân chia thành ${parsedSlides.value.length} slide (chế độ fallback)!`)
      return
    }
    
    message.warning('Không tìm thấy cấu trúc slide. Hãy đảm bảo văn bản có các dòng bắt đầu bằng ##')
    return
  }
  
  const originalCount = slides.length
  const filteredSlides = filterEmptyTransitions(slides)
  const removedCount = originalCount - filteredSlides.length

  parsedSlides.value = filteredSlides
  
  // ⚡ TỰ ĐỘNG THÊM SLIDE MỤC LỤC NẾU CHƯA CÓ
  ensureTOCSlide()

  outlineSubStep.value = 'slides'
  if (removedCount > 0) {
    message.success(`Đã phân chia thành ${parsedSlides.value.length} slide! (Đã loại bỏ ${removedCount} slide tiêu đề không có nội dung)`)
  } else {
    message.success(`Đã phân chia thành ${parsedSlides.value.length} slide!`)
  }
  
  // Tự động lưu tệp debug để đánh giá
  saveDebugFile()
}


const saveDebugFile = async () => {
  if (parsedSlides.value.length === 0) return
  
  let md = '# BẢN KIỂM TRA PHÂN CHIA SLIDE (AI PPT)\n'
  md += `Thời gian tạo: ${new Date().toLocaleString()}\n`
  md += `Tổng số slide: ${parsedSlides.value.length}\n`
  md += '================================================\n\n'
  
  parsedSlides.value.forEach((s, i) => {
    md += `--- [SLIDE ${i + 1}] (${(s.type || 'content').toUpperCase()}) ---\n`
    md += `TIÊU ĐỀ: ${s.title}\n`
    if (s.subtitle) md += `TIÊU ĐỀ PHỤ: ${s.subtitle}\n`
    md += `NỘI DUNG:\n${s.content}\n`
    md += `------------------------------------------------\n\n`
  })
  
  try {
    await axios.post('http://localhost:5005/api/save-debug', {
      filename: 'aippt_debug.md',
      content: md
    })
    console.log('[DEBUG] Đã cập nhật src/aippt_debug.md')
  } catch (err) {
    console.error('[DEBUG] Không thể lưu tệp debug')
  }
}

const deletedSlidesStack = ref<{ slide: SlideDraft, index: number }[]>([])

const addSlide = () => {
  parsedSlides.value.push({ title: 'Tiêu đề Slide mới', subtitle: '', content: '- Nội dung mới' })
}

const addSlideAt = (idx: number) => {
  parsedSlides.value.splice(idx, 0, { title: 'Tiêu đề Slide mới', subtitle: '', content: '- Nội dung mới' })
}

const removeSlide = (idx: number) => {
  // Lưu vào stack thay vì chỉ 1 biến duy nhất
  deletedSlidesStack.value.push({ slide: { ...parsedSlides.value[idx] }, index: idx })
  parsedSlides.value.splice(idx, 1)
  message.info('Đã xóa slide. Bạn có thể khôi phục từ nút nổi ở góc.')
}

const restoreLastDeleted = () => {
  const last = deletedSlidesStack.value.pop()
  if (last) {
    parsedSlides.value.splice(last.index, 0, last.slide)
    message.success('Đã khôi phục slide!')
  }
}

const finalStepToTemplate = () => {
  if (parsedSlides.value.length === 0) return message.error('Vui lòng tạo ít nhất 1 slide!')
  
  // NẾU ĐÃ SỬA SLIDE CARDS, CHÚNG TA SẼ TẮT CHẾ ĐỘ CHIA MỤC (SECTION MODE)
  // Vì người dùng đã chủ động phân chia 12 slide rồi, không cần AI chia mục 159 lần nữa.
  isSectionMode.value = false
  
  // Chuyển ngược lại Markdown để render
  // ⚡ Giữ nguyên type và isFixedMarker từ detectSlideTypes()
  let md = ''
  parsedSlides.value.forEach((s, i) => {
    // ⚡ Logic phân cấp dấu thăng chuẩn khi chuyển sang Template
    if (s.type === 'cover' || i === 0) md += `# ${s.title}\n`
    else if (s.type === 'contents' || s.type === 'transition') md += `## ${s.title}\n`
    else md += `### ${s.title}\n`

    if (s.subtitle) md += `#### ${s.subtitle}\n` // Subtitle dùng #### cho logic
    md += `${s.content}\n\n`
  })
  wordContent.value = md
  saveDebugFile() // Lưu lại bản cuối sau khi user đã sửa
  step.value = 'template'
}

const startSequentialGeneration = async () => {
  currentSectionIndex.value = 0
  sectionSlideCounts.value = []
  showSectionConfirm.value = false
  await generateCurrentSection()
}

const generateCurrentSection = async () => {
  const idx = currentSectionIndex.value
  const sectionContent = sections.value[idx]
  const sectionTitle = extractSectionTitle(sectionContent)

  step.value = 'generating'
  generationStep.value = 1
  generationPhase.value = `[Mục ${idx + 1}/${sections.value.length}] Đang chuẩn bị: ${sectionTitle}`

  try {
    // 1. Tạo outline cho mục này (giới hạn 15 slide)
    const sectionOutline = await buildSectionOutline(sectionContent)
    
    // 2. Render slide (Dùng renderAIPPT từ hook useAIPPT)
    // Nếu là mục đầu tiên thì cho phép overwrite nếu user chọn, các mục sau luôn là append
    const isFirst = idx === 0
    const shouldOverwrite = isFirst && overwrite.value
    
    const prevSlideCount = slidesStore.slides.length
    
    // Giả lập template data cho renderAIPPT
    const tData = await getTemplateData(selectedTemplate.value)
    if (!tData) throw new Error('Không thể tải mẫu thiết kế')

    // Parse outline từ Markdown sang mảng AIPPTSlide[]
    let aiSlides = await api.AIPPT_Parse(sectionOutline)
    
    // ⚡ HẬU XỬ LÝ: Thu gọn tóm tắt, tiêu đề và LOẠI BỎ slide rác/trống
    aiSlides = aiSlides.filter(s => {
      const hasTitle = !!s.data?.title
      const hasItems = s.data?.items && s.data.items.length > 0
      const hasText = !!s.data?.text
      
      // 1. Loại bỏ các slide hoàn toàn không có nội dung thực tế (chỉ có title hoặc trắng trơn)
      if (!hasItems && !hasText) {
        api.remoteLog(`[POST-FILTER] Bỏ slide trống nội dung: ${s.data?.title || 'Không tiêu đề'}`, 'warn')
        return false
      }

      // 2. Làm gọn tiêu đề slide nếu quá dài để tránh tràn khung (> 100 ký tự)
      if (hasTitle && s.data.title.length > 100) {
        s.data.title = s.data.title.slice(0, 97) + '...'
      }

      // 3. Với slide Transition (Tóm tắt chương): Thu gọn danh sách nếu quá dài
      if (s.type === 'transition' && hasText) {
        const lines = s.data.text.split('\n').filter(l => l.trim().length > 0)
        if (lines.length > 6) {
          api.remoteLog(`[TOC-POST] Thu gọn tóm tắt từ ${lines.length} xuống 6 mục cho slide: ${s.data.title}`, 'info')
          s.data.text = lines.slice(0, 6).join('\n')
        }
      }
      return true
    })
    
    // Đảm bảo không bao giờ vượt quá giới hạn 15 slide mỗi mục
    const limitedSlides = aiSlides.slice(0, MAX_SLIDES_PER_SECTION)
    
    generationStep.value = 2
    generationPhase.value = `[Mục ${idx + 1}] Đang vẽ slide...`
    
    resetAIPPTSession()
    await renderAIPPT(tData.slides, limitedSlides, undefined, undefined, strictMode.value, shouldOverwrite)
    
    const currentSlideCount = slidesStore.slides.length
    sectionSlideCounts.value[idx] = isFirst && shouldOverwrite ? currentSlideCount : (currentSlideCount - prevSlideCount)

    // 3. Xong mục này, hiện dialog xác nhận
    generationStep.value = 3
    setTimeout(() => {
      showSectionConfirm.value = true
    }, 500)
  }
  catch (err: any) {
    message.error(`Lỗi tại mục ${idx + 1}: ` + err.message)
    step.value = 'input'
  }
}

const continueNextSection = () => {
  showSectionConfirm.value = false
  currentSectionIndex.value++
  if (currentSectionIndex.value < sections.value.length) {
    generateCurrentSection()
  }
  else {
    stopSequential()
  }
}

const stopSequential = () => {
  showSectionConfirm.value = false
  generationStep.value = 0
  mainStore.setAIPPTDialogState(false)
  message.success('Hoàn thành toàn bộ quá trình tạo slide!')
}

// ─── Cấu hình tối ưu cho Section Outline ──────
const SECTION_CHUNK_SIZE = 2000 // ⚡ GIẢM từ 3000 xuống 2000 ký tự mỗi chunk → AI phản hồi nhanh hơn

const buildSectionOutline = async (content: string) => {
  // Nếu người dùng bật "Sử dụng cấu trúc tài liệu (Direct)", bỏ qua AI hoàn toàn
  if (useStructureDirectly.value) {
    api.remoteLog('[DIRECT MODE] Bỏ qua AI, sử dụng nguyên văn từ Frontend.', 'info')
    return content
  }

  // Nếu nội dung ngắn, gọi AI trực tiếp
  if (content.length <= SECTION_CHUNK_SIZE) {
    return callAIForSectionOutline(content)
  }

  // Nội dung dài: chunk + parallel
  api.remoteLog(`[SECTION] Chunking section content: ${content.length} chars`, 'info')
  const chunks = splitSectionContent(content)
  const results = await Promise.all(
    chunks.map(chunk => callAIForSectionOutline(chunk))
  )

  // Làm sạch từng chunk trước khi gộp để tránh lỗi getMdContent chỉ lấy khối đầu tiên
  const cleanedResults = results.map(res => {
    const md = getMdContent(res)
    return md.replace(/<!--[\s\S]*?-->/g, '')
  })
  
  // Merge kết quả
  return cleanedResults.join('\n\n')
}

/**
 * Chia nội dung section thành các chunk nhỏ hơn
 */
const splitSectionContent = (content: string): string[] => {
  const chunks: string[] = []
  const lines = content.split('\n')
  let currentChunk = ''
  
  for (const line of lines) {
    // Nếu dòng là heading và chunk hiện tại đã đủ lớn, cắt
    const isHeading = /^#{1,3}\s/.test(line)
    if (isHeading && currentChunk.length > SECTION_CHUNK_SIZE) {
      chunks.push(currentChunk.trim())
      currentChunk = line + '\n'
    }
    else {
      currentChunk += line + '\n'
    }
  }
  
  if (currentChunk.trim().length > 50) {
    chunks.push(currentChunk.trim())
  }
  
  return chunks
}

/**
 * Gọi AI cho 1 chunk section outline
 */
const callAIForSectionOutline = async (content: string): Promise<string> => {
  const systemPrompt = `BẠN LÀ CHUYÊN GIA THIẾT KẾ THÔNG TIN & TRỰC QUAN HÓA DỮ LIỆU. 
NHIỆM VỤ: PHÂN TÍCH VĂN BẢN VÀ CHIA THÀNH CÁC SLIDE CÓ CẤU TRÚC CHUYÊN NGHIỆP CAO.

NGUYÊN TẮC THIẾT KẾ (MANDATORY):
1. GIÀU THÔNG TIN (INFO-RICH): Tuyệt đối không để slide quá ngắn hoặc quá sơ sài. Mỗi slide phải có ít nhất 3-4 ý chính. Mỗi ý chính phải đi kèm phần giải thích chi tiết, chuyên sâu (ít nhất 2-3 câu dài).
2. QUY TẮC PHÂN CẤP (HIERARCHY): Tiêu đề slide phải ngắn gọn, súc tích (3-7 từ).
3. KHÔNG ĐỂ VĂN BẢN THÔ (NO PLAIN TEXT): Mọi slide PHẢI bắt đầu bằng "## ". Mọi dòng nội dung PHẢI bắt đầu bằng "- ".
4. TƯ DUY BỐ CỤC (LAYOUT THINKING): Ưu tiên cấu trúc logic, so sánh, đối chiếu hoặc quy trình rõ ràng.
5. CĂN LỀ & KHOẢNG TRẮNG: Mỗi slide không quá 6 gạch đầu dòng để đảm bảo tính thẩm mỹ, nhưng mỗi gạch đầu dòng phải chất lượng và đầy đủ thông tin.
6. NGÔN NGỮ: ${language.value}.

ĐỊNH DẠNG MẪU:
## [Tiêu đề Slide sắc sảo]
- [Ý chính 1]: [Giải thích chi tiết 1: Cung cấp đầy đủ thông tin, dẫn chứng hoặc giải trình chuyên nghiệp để slide trông đầy đặn]
- [Ý chính 2]: [Giải thích chi tiết 2: Tiếp tục triển khai nội dung sâu sắc, không viết hời hợt]

HÃY BIẾN VĂN BẢN SAU THÀNH CÁC SLIDE ĐẲNG CẤP (TỐI ĐA 3-5 SLIDE CHO PHẦN NÀY):`

  const stream = await api.AIPPT_Outline({
    content: content,
    language: language.value,
    model: model.value,
    prompt: systemPrompt
  })

  // Đọc stream và trả về text
  if (!stream || !stream.body) throw new Error('API không phản hồi')
  
  const reader = stream.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let result = ''
  let isDone = false
  while (!isDone) {
    const { done, value } = await reader.read()
    if (done) {
      isDone = true
      break
    }
    result += decoder.decode(value)
  }
  return result
}
const createPPT = async () => {
  // 0. Reset session để bắt đầu lượt tạo mới sạch sẽ
  resetAIPPTSession()
  // Setup image generator
  let aiImageGenerator: ((prompt: string, text?: string) => Promise<string | null>) | undefined = undefined

  if (img.value === 'ai-create') {
    aiImageGenerator = async (prompt: string, text?: string) => {
      let enrichedPrompt = prompt
      if (text && text.trim()) {
        const cleanText = text.replace(/[-*+•\d.]+\s*/g, ' ').replace(/\s+/g, ' ').trim()
        const textSnippet = cleanText.substring(0, 150)
        if (textSnippet) {
          enrichedPrompt = `${prompt}, ${textSnippet}`
        }
      }
      return await NovitaService.generateImage(enrichedPrompt)
    }
  }
  else if (img.value === 'user-library') {
    const library = imageLibrary.getImageLibrary()
    const usedIds = new Set<string>()
    aiImageGenerator = async (title: string, text?: string) => {
      const matched = await imageLibrary.matchImageToSlide(title, text || '', library, usedIds)
      if (matched) {
        usedIds.add(matched.id)
        return matched.url
      }
      return null
    }
  }

  // Thu thập kho ảnh từ library để dự phòng (fallback)
  const getCollectedImgs = async () => {
    if (img.value === 'user-library') {
      return imageLibrary.getImageLibrary().map(item => ({
        id: item.id,
        src: item.url,
        width: 100,
        height: 100
      }))
    }
    if (img.value === 'test') return await api.getMockData('imgs')
    return undefined
  }
  const collectedImgs = await getCollectedImgs()
  console.log('[AIPPTDialog] 📸 Kho ảnh đã sẵn sàng:', collectedImgs?.length || 0)

  // --- DIRECT RENDERING PIPELINE (Fidelity First) ---
  // Sử dụng trực tiếp 12 slide đã sửa, không cho AI tự ý sinh thêm outline mới
  if (!threePartMode.value) {
    step.value = 'generating'
    generationStep.value = 1
    generationPhase.value = 'Đang chuẩn bị vẽ slide từ dàn ý của bạn...'
    
    try {
      // 0. Reset session trước khi bắt đầu
      resetAIPPTSession()

      // 1. Tải Template Gốc
      console.log('[AIPPTDialog] 📂 Đang tải dữ liệu mẫu cho ID:', selectedTemplate.value)
      const tData = await getTemplateData(selectedTemplate.value)
      console.log('[AIPPTDialog] ✅ Dữ liệu mẫu tải xong:', tData ? `${tData.slides?.length} slides` : 'NULL')
      if (!tData) throw new Error('Không thể tải mẫu thiết kế')

      // 2. ⚡ Chuyển đổi slide sang định dạng AIPPTSlide[]
      // Sử dụng type và isFixedMarker đã được detectSlideTypes() phát hiện tự động
      const aiSlides = parsedSlides.value.map((s, i) => {
        let type = s.type || 'content'
        if (!s.type) {
          if (i === 0) type = 'cover'
          else if (i === parsedSlides.value.length - 1) type = 'end'
        }
        
        const content = s.content || ''
        const title = s.title || 'Tiêu đề trống'
        
        // ⚡ PHÂN TÁCH ITEM THÔNG MINH
        // Hỗ trợ: -, *, +, •, 1., 2.
        const itemLines = content.split('\n').filter(l => {
          const t = l.trim()
          return t.startsWith('-') || t.startsWith('*') || t.startsWith('+') || t.startsWith('•') || /^\d+\.\s/.test(t)
        })

        const items = itemLines.map(l => {
          // Xóa ký tự bullet ở đầu
          let clean = l.trim().replace(/^([-*+•]|\d+\.)\s*/, '').trim()
          
          // Nhận diện cấu trúc **Title**: Text hoặc Title: Text
          const match = clean.match(/^(\*\*|)(.+?)(\*\*|)\s*:\s*(.+)$/)
          if (match) {
            return {
              title: match[2].trim(),
              text: match[4].trim()
            }
          }
          return { title: '', text: clean }
        })

        const data: any = {
          title: title,
          subtitle: s.subtitle || '',
          text: content,
          items: items,
          offset: i, // Lưu lại vị trí để đánh số slide
        }
        
        if (s.isFixedMarker) {
          data._fixedMarker = true
          data._originalTitle = title
        }
        
        return { type, data, layoutHint: (s as any).layoutHint || 'content' }
      })

      generationStep.value = 2
      generationPhase.value = `Đang vẽ 1 / ${aiSlides.length} slide...`

      // 3. Gọi trực tiếp hàm Render (Bypass generateAIPPT service)
      console.log('[AIPPTDialog] 🚀 CHUẨN BỊ GỌI renderAIPPT...')
      resetAIPPTSession()
      await renderAIPPT(tData.slides, aiSlides as any, aiImageGenerator, collectedImgs, strictMode.value, overwrite.value)
      console.log('[AIPPTDialog] ✅ renderAIPPT HOÀN TẤT.')
      
      generationStep.value = 3
      message.success(`Đã hoàn thành vẽ ${aiSlides.length} slide!`)
      
      setTimeout(() => {
        generationStep.value = 0
        mainStore.setAIPPTDialogState(false)
      }, 1500)
    }
    catch (err: any) {
      message.error('Lỗi khi vẽ slide: ' + err.message)
      step.value = 'input'
    }
    return
  }

  // --- LEGACY MODES ---
  step.value = 'generating'
  generationStep.value = 1
  generationPhase.value = 'Đang kết nối AI...'

  api.remoteLog('createPPT started (Legacy)', 'info', { 
    threePartMode: threePartMode.value,
    selectedT: selectedTemplate.value
  })

  try {
    if (threePartMode.value) {
      const phases = [
        { name: 'MỞ ĐẦU (Intro)', template: introTemplate.value, prompt: 'Generate 9 Intro slides: Cover, Agenda, Intro, Team, Vision, Mission, Problem, Solution, Opportunity. Use content from the outline for these topics.' },
        { name: 'NỘI DUNG (Body)', template: bodyTemplate.value, prompt: 'Generate content slides for the main sections of the outline. Focus on detailed analysis and data.' },
        { name: 'KẾT THÚC (Ending)', template: endTemplate.value, prompt: 'Generate 3 Ending slides: Summary, Q&A, Contact/Thanks.' }
      ]

      for (let phaseIdx = 0; phaseIdx < phases.length; phaseIdx++) {
        const phase = phases[phaseIdx]
        generationPhase.value = phase.name
        generationStep.value = 2
        
        const phaseTemplateKey = getCurrentPhaseTemplate()
        const phaseTData = await getTemplateData(phaseTemplateKey)
        if (!phaseTData) {
          message.error(`Không thể tải dữ liệu mẫu cho phần ${phase.name}`)
          generationStep.value = 0
          step.value = 'template'
          return
        }

        const capturedTemplateSlides = phaseTData.slides || []
        const capturedTemplateTheme = phaseTData.theme
        
        await mainStore.generatePPT({
          outline: `PHASE: ${phase.name}\nINSTRUCTION: ${phase.prompt}\n\nFULL OUTLINE: ${outline.value}`,
          language: language.value,
          style: style.value,
          model: model.value,
          templateSlides: capturedTemplateSlides,
          templateTheme: capturedTemplateTheme,
          overwrite: phaseIdx === 0 && overwrite.value,
          presetImgPool,
          imgs: img.value === 'test' ? await api.getMockData('imgs') : undefined,
          aiImageGenerator,
          strict: strictMode.value,
          renderSlides: async (slides: any[]) => {
            // Không reset ở đây vì đây là callback từ stream, ta đã reset ở đầu hàm generatePPT
            await renderAIPPT(capturedTemplateSlides, slides, aiImageGenerator, collectedImgs, strictMode.value, phaseIdx === 0 && overwrite.value)
          }
        })
        
        if (phaseIdx < phases.length - 1) {
          generationStep.value = 0
          // eslint-disable-next-line no-alert
          const confirmed = window.confirm(`✅ Đã xong phần ${phase.name}!\n\nTiếp tục phần tiếp theo?`)
          if (!confirmed) break
          generationStep.value = 1
        }
      }
    }
    else {
      const templateData = await getTemplateData(selectedTemplate.value)
      if (!templateData) {
        message.error('Không thể tải mẫu thiết kế.')
        step.value = 'template'
        return
      }
      const capturedTemplateSlides = templateData.slides || []
      const capturedTemplateTheme = templateData.theme
      
      generationStep.value = 2
      await mainStore.generatePPT({
        outline: outline.value,
        language: language.value,
        style: style.value,
        model: model.value,
        templateSlides: capturedTemplateSlides,
        templateTheme: capturedTemplateTheme,
        overwrite: overwrite.value,
        presetImgPool,
        imgs: img.value === 'test' ? await api.getMockData('imgs') : undefined,
        aiImageGenerator,
        strict: strictMode.value,
        renderSlides: async (slides: any[]) => {
          // Không reset ở đây vì đây là callback từ stream
          await renderAIPPT(capturedTemplateSlides, slides, aiImageGenerator, collectedImgs, strictMode.value, overwrite.value)
        }
      })
    }
    
    generationStep.value = 3
    setTimeout(() => {
      generationStep.value = 0
      mainStore.setAIPPTDialogState(false)
    }, 1000)
  }
  catch (err: any) {
    generationStep.value = 0
    step.value = 'input'
    message.error('Lỗi: ' + err.message)
  }
}

// HÀM LÀM SẠCH CƯỠNG BỨC
const sanitizeElements = (elements: any[]) => {
  if (!elements || !Array.isArray(elements)) return []
  return elements.map(el => {
    const newEl = { ...el }
    
    // Đảm bảo có ID để tránh lỗi toLowerCase và các lỗi quản lý phần tử khác
    if (!newEl.id) newEl.id = nanoid(10)
    
    if (newEl.left !== undefined) newEl.left = Math.round(parseFloat(String(newEl.left)))
    if (newEl.top !== undefined) newEl.top = Math.round(parseFloat(String(newEl.top)))
    if (newEl.width !== undefined) newEl.width = Math.round(parseFloat(String(newEl.width)))
    if (newEl.height !== undefined) newEl.height = Math.round(parseFloat(String(newEl.height)))
    
    if (newEl.type === 'text') {
      if (newEl.content && (newEl.content.includes('Nhấp để thêm') || newEl.content.includes('Click to add'))) {
        newEl.content = ''
      }
      // KHÔNG ghi đè textType - giữ nguyên từ parser Python
      // Chỉ fallback nếu parser không gán
      if (!newEl.textType) {
        const textElements = elements.filter(e => e.type === 'text')
        const sortedByTop = [...textElements].sort((a, b) => (parseFloat(String(a.top)) || 0) - (parseFloat(String(b.top)) || 0))
        const pos = sortedByTop.findIndex(e => e.id === newEl.id)
        if (pos === 0) newEl.textType = 'title'
        else if (pos === 1) newEl.textType = 'content'
        else newEl.textType = 'item'
      }
    }
    return newEl
  })
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const handleUploadPptxTemplate = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.pptx'
  input.click()
  input.addEventListener('change', async e => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (file) {
      loading.value = true
      const loadMsg = message.loading('Đang chuyển đổi PPTX sang JSON...', { duration: 0 })
      try {
        const response = await api.parsePptx(file)
        const res = response.data || response 
        
        const templateData = {
          name: file.name.replace('.pptx', ''),
          slides: (res.slides || []).map((s: any, idx: number) => {
            const newSlide = { ...s }
            if (!newSlide.type) {
              if (idx === 0) newSlide.type = 'cover'
              else if (idx === res.slides.length - 1 && res.slides.length > 1) newSlide.type = 'end'
              else newSlide.type = 'content'
            }
            newSlide.elements = sanitizeElements(newSlide.elements)
            return newSlide
          }),
          theme: res.theme || { backgroundColor: '#ffffff' }
        }
        // eslint-disable-next-line no-console
        console.log('--- PPTIST DEBUG: DỮ LIỆU THÔ TỪ PPTX ---', res)
        // eslint-disable-next-line no-console
        console.log('--- PPTIST DEBUG: DỮ LIỆU ĐÃ LÀM SẠCH ---', templateData)
        const firstElementTop = templateData.slides?.[0]?.elements?.[0]?.top
        message.info(`KIỂM TRA: Slide 1, El 1 Top = ${firstElementTop}`, { duration: 10 })
        const saved = await api.saveTemplate(templateData)
        await fetchUserTemplates()
        templateSource.value = 'user'
        setPhaseTemplate(saved.id)
        message.success('Đã nhập và lưu mẫu thiết kế từ PPTX thành công!')
      }
      catch (err: any) {
        message.error('Lỗi khi xử lý PPTX: ' + err.message)
      }
      finally {
        loading.value = false
        loadMsg.close()
      }
    }
  })
}


const handleUploadJsonTemplate = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.click()
  input.addEventListener('change', async e => {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (file) {
      loading.value = true
      const reader = new FileReader()
      reader.onload = async event => {
        try {
          const content = event.target?.result as string
          const templateData = JSON.parse(content)
          
          if (!templateData.slides || !Array.isArray(templateData.slides)) {
            throw new Error('Định dạng file JSON không hợp lệ (thiếu trường slides)')
          }

          // LÀM SẠCH DỮ LIỆU JSON KHI NHẬP
          templateData.slides = templateData.slides.map((s: any) => {
            const newSlide = { ...s }
            newSlide.elements = sanitizeElements(newSlide.elements)
            return newSlide
          })

          const saved = await api.saveTemplate(templateData)
          await fetchUserTemplates()
          templateSource.value = 'user'
          setPhaseTemplate(saved.id)
          message.success('Đã nhập mẫu thiết kế từ JSON thành công!')
        }
        catch (err: any) {
          message.error('Lỗi khi xử lý JSON: ' + err.message)
        }
        finally {
          loading.value = false
        }
      }
      reader.readAsText(file)
    }
  })
}

const getMdContent = (content: string) => {
  const regex = /```markdown([^```]*)```/
  const match = content.match(regex)
  if (match && match[1]) return match[1].trim()
  return content
}
</script>

<style lang="scss" scoped>
.aippt-dialog {
  margin: -20px;
  padding: 30px;
  max-height: 90vh;
  overflow-y: auto;
  overflow-x: hidden;
}
.header {
  margin-bottom: 12px;
  display: flex;
  align-items: center;

  .title {
    font-weight: 700;
    font-size: 20px;
    margin-right: 8px;
    background: linear-gradient(270deg, #d897fd, #33bcfc);
    background-clip: text;
    color: transparent;
    vertical-align: text-bottom;
    line-height: 1.1;
  }
  .subtite {
    color: #888;
    font-size: 12px;

    .local {
      color: $themeColor;
      text-decoration: underline;
      cursor: pointer;
    }
  }
}
.three-part-input {
  .input-tabs {
    display: flex;
    gap: 5px;
    margin-bottom: 10px;
    .i-tab {
      flex: 1;
      padding: 8px;
      text-align: center;
      font-size: 12px;
      background: #f5f5f5;
      border-radius: 4px;
      cursor: pointer;
      border: 1px solid #eee;
      &.active {
        background: $themeColor;
        color: #fff;
        border-color: $themeColor;
      }
    }
  }
}
.upload-area {
  height: 180px;
  border: 2px dashed #ddd;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  background-color: #fafafa;
  transition: all 0.3s;

  &:hover {
    border-color: $themeColor;
    background-color: #f0f7ff;
    .u-icon { color: $themeColor; }
  }

  .u-icon {
    font-size: 48px;
    color: #bbb;
    margin-bottom: 12px;
    transition: color 0.3s;
  }
  .u-text {
    font-size: 16px;
    font-weight: bold;
    color: #444;
  }
  .u-tip {
    font-size: 12px;
    color: #888;
    margin-top: 5px;
  }
}
.doc-ready {
  padding: 30px;
  text-align: center;
  border: 1px solid #e1e4e8;
  border-radius: 8px;
  background: #fff;
  
  .doc-info {
    margin-bottom: 20px;
    .d-icon {
      font-size: 56px;
      color: #2b579a;
      margin-bottom: 10px;
    }
    .d-name {
      font-weight: bold;
      font-size: 15px;
      color: #333;
    }
    .d-tip {
      font-size: 12px;
      color: #00cc66;
      margin-top: 4px;
    }
  }
  .doc-btns {
    display: flex;
    justify-content: center;
    gap: 10px;
  }
}
.preview {
  .outline-tip {
    font-size: 13px;
    color: #f59e0b;
    margin-bottom: 10px;
    font-weight: bold;
    display: flex;
    align-items: center;
    gap: 5px;
    &::before { content: "💡"; }
  }
  .outline-view {
    max-height: 500px;
    padding: 0;
    margin-bottom: 15px;
    background-color: #fff;
    border: 1px solid #ddd;
    border-radius: 4px;
    overflow: hidden;

    .outline-editor {
      width: 100%;
      border: none;
      font-family: monospace;
      font-size: 14px;
      line-height: 1.6;
      resize: none;
      padding: 15px;
      &:focus { outline: none; }
    }
  }
  .btns {
    display: flex;
    justify-content: center;
    align-items: center;

    .btn {
      width: 120px;
      margin: 0 5px;
    }
  }
}
.template-tabs {
  display: flex;
  margin-bottom: 15px;
  border-bottom: 1px solid #eee;
  padding-bottom: 10px;

  .t-tab {
    padding: 6px 16px;
    margin-right: 12px;
    cursor: pointer;
    font-size: 14px;
    color: #666;
    border-radius: 4px;
    transition: all 0.3s;

    &:hover {
      color: $themeColor;
      background-color: #f0f7ff;
    }

    &.active {
      background-color: $themeColor;
      color: #fff;
      font-weight: bold;
    }
  }
}
.select-template {
  .template-source-tabs {
    display: flex;
    gap: 0;
    margin-bottom: 15px;
    border: 1px solid #ddd;
    border-radius: 6px;
    overflow: hidden;

    .ts-tab {
      flex: 1;
      padding: 8px 16px;
      text-align: center;
      font-size: 13px;
      cursor: pointer;
      background: #f5f5f5;
      color: #666;
      transition: all 0.3s;
      border-right: 1px solid #ddd;

      &:last-child { border-right: none; }

      &:hover {
        background: #e8f0fe;
        color: $themeColor;
      }

      &.active {
        background: $themeColor;
        color: #fff;
        font-weight: bold;
      }

      .ts-count {
        font-size: 11px;
        opacity: 0.8;
      }
    }
  }

  .template-actions {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 15px;
  }

  .templates {
    max-height: 560px;
    overflow-y: auto;
    display: flex;
    margin-bottom: 15px;
    @include flex-grid-layout();
  
    .template {
      position: relative;
      border: 2px solid $borderColor;
      border-radius: $borderRadius;
      overflow: hidden;
      @include flex-grid-layout-children(4, 23.5%);
      transition: all 0.3s;
      cursor: pointer;

      &.selected {
        border-color: $themeColor;
        box-shadow: 0 0 12px rgba($themeColor, 0.2);

        .template-mask {
          opacity: 1;
        }
      }

      &:hover:not(.selected) {
        border-color: rgba($themeColor, 0.5);
        transform: translateY(-2px);
      }
  
      .template-img {
        width: 100%;
        height: 140px;
        position: relative;
        background-color: #f5f5f5;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .no-img {
          height: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          color: #ccc;
          font-size: 48px;
        }

        .template-mask {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-color: rgba($themeColor, 0.3);
          display: flex;
          justify-content: center;
          align-items: center;
          opacity: 0;
          transition: opacity 0.3s;

          .check-icon {
            font-size: 40px;
            color: #fff;
          }
        }
      }

      .template-name {
        padding: 8px 10px;
        font-size: 13px;
        color: #444;
        background-color: #fff;
        text-align: center;
        border-top: 1px solid #f0f0f0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }
  .empty-tip {
    width: 100%;
    text-align: center;
    padding: 60px 0;
    color: #999;
    font-style: italic;

    .local-link {
      color: $themeColor;
      text-decoration: underline;
      cursor: pointer;
      font-weight: bold;

      &:hover {
        color: $themeHoverColor;
      }
    }
  }
  .btns {
    display: flex;
    justify-content: center;
    align-items: center;

    .btn {
      width: 120px;
      margin: 0 5px;
    }
  }
}
.recommends {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;

  .recommend {
    font-size: 11px;
    color: #555;
    background-color: #f0f2f5;
    padding: 6px 12px;
    border-radius: 20px;
    cursor: pointer;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    border: 1px solid transparent;

    &:hover {
      background-color: rgba($themeColor, 0.1);
      color: $themeColor;
      border-color: rgba($themeColor, 0.2);
      transform: translateY(-1px);
    }
  }
}
.configs {
  margin-top: 20px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  background-color: #f8f9fa;
  padding: 15px;
  border-radius: $borderRadius;
  border: 1px solid #eee;

  .config-item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;

    .label {
      font-size: 12px;
      color: #666;
      margin-bottom: 6px;
      font-weight: 500;
    }

    .config-content {
      width: 100% !important;
    }
  }
}
.count {
  font-size: 12px;
  color: #999;
  margin-right: 10px;
}
.submit {
  height: 20px;
  font-size: 12px;
  background-color: $themeColor;
  color: #fff;
  display: flex;
  align-items: center;
  padding: 0 8px 0 6px;
  border-radius: $borderRadius;
  cursor: pointer;

  &:hover {
    background-color: $themeHoverColor;
  }

  .icon {
    font-size: 15px;
    margin-right: 3px;
  }
}
.textarea-wrapper {
  position: relative;
  margin-bottom: 15px;

  .textarea-footer {
    position: absolute;
    bottom: 10px;
    right: 10px;
    display: flex;
    align-items: center;
    background: transparent;
  }
}

.word-upload {
  background-color: #2b579a !important;
  margin-right: 8px;
  max-width: 150px;
  overflow: hidden;

  .filename {
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
  }

  &:hover {
    background-color: #1e3e6d !important;
  }
}

.settings-btn {
  margin-right: 15px;
  cursor: pointer;
  font-size: 14px;
  color: #666;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 4px;
  background-color: #f5f5f5;

  &:hover {
    color: $themeColor;
    background-color: #eef2ff;
  }
  
  .btn-text {
    font-size: 12px;
    font-weight: 500;
  }
}
.settings-panel {
  margin-top: 15px;
  padding: 16px;
  background: linear-gradient(135deg, #ffffff 0%, #fff9f0 100%);
  border-radius: $borderRadius;
  border: 1px solid #ffe4bc;
  box-shadow: 0 4px 12px rgba(255, 152, 0, 0.1);
  max-height: 350px;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background-color: #ffe4bc;
    border-radius: 3px;
  }

  .s-header {
    margin-bottom: 12px;
    .s-title {
      font-weight: bold;
      color: #ff9800;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
  }

  .s-content {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;

    .s-item {
      .s-label {
        font-size: 12px;
        color: #666;
        margin-bottom: 6px;
      }
      .s-btns {
        display: flex;
        gap: 8px;
      }
    }
  }
  .api-configs-wrapper {
    grid-column: span 2;
    margin-top: 10px;
    border: 1px dashed #ffd8a8;
    border-radius: 8px;
    background-color: rgba(255, 255, 255, 0.5);
    overflow: hidden;

    .api-header {
      padding: 10px 15px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
      background-color: #fffaf0;
      transition: background-color 0.3s;

      &:hover {
        background-color: #fff3e0;
      }

      .a-title {
        font-size: 13px;
        font-weight: bold;
        color: #e67e22;
        display: flex;
        align-items: center;
        gap: 6px;
      }
    }

    .api-list {
      padding: 15px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      border-top: 1px dashed #ffd8a8;

      .api-item {
        .s-label {
          font-weight: 500;
          color: #888;
        }
      }

      .api-actions {
        grid-column: span 2;
        display: flex;
        justify-content: center;
        padding-top: 10px;
      }
    }
  }
}

@media screen and (width <= 800px) {
  .configs {
    margin-top: 15px;
    display: flex;
    flex-direction: column;

    .config-item {
      margin-top: 8px;

      .label {
        flex-shrink: 0;
      }

      .config-content {
        width: 100% !important;
      }
    }
  }
  .select-template {
    .templates {
      padding-right: 0;
  
      .template {
        img {
          min-height: 60px;
        }
      }
    }
  }
  .settings-panel {
    .s-content {
      grid-template-columns: 1fr;
    }
  }
}

.generating {
  padding: 40px;
  text-align: center;

  .loading-box {
    .progress-bar {
      width: 100%;
      height: 8px;
      background-color: #eee;
      border-radius: 4px;
      overflow: hidden;
      margin-bottom: 15px;

      .progress-inner {
        height: 100%;
        background: linear-gradient(90deg, #d897fd, #33bcfc);
        transition: width 0.3s ease;
      }
    }
    .status-text {
      font-size: 14px;
      color: #666;
    }
    .section-progress {
      margin-top: 10px;
      font-size: 12px;
      color: $themeColor;
      font-weight: bold;
    }
  }
}

.section-confirm-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  backdrop-filter: blur(4px);

  .section-confirm-card {
    background: #fff;
    border-radius: 16px;
    padding: 32px;
    width: 400px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.3);

    .sc-header {
      text-align: center;
      margin-bottom: 24px;
      .sc-icon { font-size: 48px; color: #52c41a; }
      .sc-title { font-size: 20px; font-weight: 700; margin-top: 8px; color: #333; }
    }

    .sc-summary {
      display: flex;
      justify-content: space-around;
      gap: 15px;
      margin-bottom: 20px;
      padding: 16px;
      background: #f8f9fa;
      border-radius: 10px;
      
      .sc-stat {
        text-align: center;
        .sc-num { font-size: 28px; font-weight: 800; color: $themeColor; display: block; }
        .sc-label { font-size: 11px; color: #999; text-transform: uppercase; letter-spacing: 0.5px; }
      }
    }

    .sc-next-preview {
      background: #e6f4ff;
      border-radius: 8px;
      padding: 12px 16px;
      margin-bottom: 24px;
      border-left: 4px solid #1677ff;
      .sc-next-label { font-size: 11px; color: #1677ff; font-weight: 600; }
      .sc-next-title { font-size: 14px; color: #333; margin-top: 4px; font-weight: 500; }
    }

    .sc-actions {
      display: flex;
      gap: 12px;
      justify-content: center;
      
      .btn {
        flex: 1;
      }
    }
  }
}
.preview {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.outline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.outline-tip {
  font-weight: bold;
  color: #666;
  font-size: 14px;
}
.outline-legend {
  display: flex;
  gap: 15px;
  font-size: 11px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.dot.raw { background-color: #6366f1; }
.dot.ai { background-color: #a855f7; }

.comparison-container {
  display: flex;
  gap: 20px;
  flex: 1;
  min-height: 500px;
  max-height: 85vh;
  margin-bottom: 15px;
  overflow: hidden;
}
.comparison-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #eef2f6;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);

  &.raw-content {
    border-top: 4px solid #6366f1;
  }
  &.ai-outline {
    border-top: 4px solid #a855f7;
  }
}
.panel-label {
  font-size: 10px;
  font-weight: 800;
  padding: 10px 14px;
  background: #f1f5f9;
  color: #475569;
  letter-spacing: 0.1em;
  border-bottom: 1px solid #e2e8f0;
}
.panel-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
  background: #fafafa;
}
.raw-editor {
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  padding: 0 !important;
  font-size: 13px;
  line-height: 1.7;
}

.panel-footer {
  padding: 12px;
  background: #fff;
  border-top: 1px solid #eee;
}

.slides-grid {
  display: flex;
  flex-direction: column;
  gap: 15px;
  background: #f1f5f9 !important;
}

.slide-card {
  background: #fff;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  transition: transform 0.2s, box-shadow 0.2s;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 15px rgba(0,0,0,0.1);
  }
}

.slide-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;

  .slide-num {
    font-size: 11px;
    font-weight: 700;
    color: #64748b;
    text-transform: uppercase;
  }
}

.slide-card-body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  .slide-title-input {
    font-weight: 700;
    border: none;
    border-bottom: 1px dashed #e2e8f0;
    border-radius: 0;
    padding: 4px 0;
    &:focus { border-bottom-color: #3b82f6; box-shadow: none; }
  }

  .slide-content-input {
    border: none;
    padding: 4px 0;
    font-size: 13px;
    &:focus { box-shadow: none; }
  }
}

.add-slide-btn {
  padding: 15px;
  text-align: center;
  border: 2px dashed #cbd5e1;
  border-radius: 10px;
  color: #64748b;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;
  &:hover { background: #e2e8f0; color: #334155; border-color: #94a3b8; }
}

.slides-loading, .empty-slides {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 60px 0;
  color: #94a3b8;
  font-size: 14px;
  text-align: center;
  i { font-size: 40px; margin-bottom: 15px; }
}

.aippt-dialog {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  position: relative;
}

.comparison-container {
  display: flex;
  gap: 24px;
  flex: 1;
  min-height: 0; /* Quan trọng để flex scroll hoạt động */
  margin-bottom: 20px;
}

.comparison-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
  border-radius: 16px;
  border: 1px solid #e2e8f0;
  overflow: hidden;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);

  &.raw-content { border-top: 4px solid #6366f1; }
  &.ai-outline { border-top: 4px solid #a855f7; }
}

.panel-label {
  font-size: 11px;
  font-weight: 800;
  padding: 12px 16px;
  background: #fff;
  color: #475569;
  letter-spacing: 0.1em;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.panel-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  
  &.slides-grid {
    background: #f1f5f9;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
}

.raw-editor {
  border: none !important;
  box-shadow: none !important;
  background: transparent !important;
  padding: 0 !important;
  font-size: 14px;
  line-height: 1.8;
  color: #1e293b;
}

.slide-card {
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
  display: flex;
  flex-direction: column;

  &:hover {
    border-color: #a855f7;
    box-shadow: 0 8px 20px rgba(168, 85, 247, 0.15);
  }
}

.slide-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  background: #fafafa;
  border-bottom: 1px solid #f1f5f9;

  .slide-num {
    font-size: 12px;
    font-weight: 800;
    color: #a855f7;
  }
}

.slide-card-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;

  .input-group {
    display: flex;
    flex-direction: column;
    gap: 4px;

    label {
      font-size: 10px;
      font-weight: 800;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
  }

  .slide-title-field {
    width: 100%;
    font-size: 15px;
    font-weight: 700;
    color: #1e293b;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 8px 12px;
    background: #f8fafc;
    outline: none;
    transition: all 0.2s;
    &:focus { border-color: #a855f7; background: #fff; box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1); }
  }

  .slide-content-field {
    width: 100%;
    font-size: 14px;
    color: #475569;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 8px 12px;
    background: #f8fafc;
    outline: none;
    resize: vertical;
    min-height: 80px;
    transition: all 0.2s;
    &:focus { border-color: #a855f7; background: #fff; box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.1); }
  }
}

.add-slide-btn {
  padding: 24px;
  text-align: center;
  background: rgba(168, 85, 247, 0.05);
  border: 2px dashed #a855f7;
  border-radius: 12px;
  color: #a855f7;
  cursor: pointer;
  font-weight: 700;
  transition: all 0.2s;
  &:hover { background: rgba(168, 85, 247, 0.1); transform: scale(1.01); }
}

.panel-footer {
  padding: 16px;
  background: #fff;
  border-top: 1px solid #e2e8f0;
}

.outline-step-indicator {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 30px;
  width: 100%;
  padding: 10px 0;
  
  .s-step {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 16px;
    background: #fff;
    border: 1px solid #e2e8f0;
    border-radius: 20px;
    color: #94a3b8;
    font-weight: 700;
    font-size: 12px;
    cursor: pointer;
    transition: all 0.3s;

    .s-num {
      width: 24px;
      height: 24px;
      background: #f1f5f9;
      color: #94a3b8;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
    }

    &.active {
      background: #a855f7;
      border-color: #a855f7;
      color: #fff;
      box-shadow: 0 4px 12px rgba(168, 85, 247, 0.3);
      
      .s-num { background: rgba(255, 255, 255, 0.2); color: #fff; }
    }
  }

  .s-arrow {
    color: #cbd5e1;
    font-size: 20px;
  }
}

.full-width-panel {
  width: 100% !important;
  flex: 1;
}

.raw-editor-full {
  border: none !important;
  box-shadow: none !important;
  background: #fff !important;
  padding: 15px !important;
  font-size: 14px !important;
  line-height: 1.6 !important;
  color: #1e293b;
  border-radius: 12px;
}

.panel-footer-center {
  padding: 24px;
  display: flex;
  justify-content: center;
  background: #fff;
  border-top: 1px solid #e2e8f0;
}

.action-btn-large {
  min-width: 240px;
  height: 40px !important;
  border-radius: 20px !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  box-shadow: 0 4px 10px rgba(99, 102, 241, 0.15) !important;
}

.slides-grid-full-max {
  padding: 15px 10px !important; 
  background: #f1f5f9 !important;
  flex: 1;
  overflow-y: auto;
}

.slide-card-pro {
  position: relative;
  background: white; 
  border: 1px solid #e2e8f0; 
  border-radius: 12px; 
  margin-bottom: 20px; 
  box-shadow: 0 4px 10px rgba(0,0,0,0.03); 
  display: block !important; 
  width: 100%;
  transition: all 0.3s;

  &:hover {
    box-shadow: 0 10px 25px rgba(0,0,0,0.08);
    .delete-slide-floating { opacity: 1; }
  }
}

.delete-slide-floating {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 32px;
  height: 32px;
  background: rgba(255, 77, 79, 0.1);
  color: #ff4d4f;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 5;
  opacity: 0;
  transition: all 0.2s;

  &:hover {
    background: #ff4d4f;
    color: #fff;
    transform: scale(1.1);
  }
}

.floating-undo-btn {
  position: absolute;
  bottom: 85px;
  right: 40px;
  padding: 12px 24px;
  background: #1e293b;
  color: #fff;
  border-radius: 30px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.3);
  z-index: 100;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  font-size: 14px;
  animation: popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);

  &:hover {
    background: #334155;
    transform: translateY(-5px);
  }
}

@keyframes popIn {
  from { transform: scale(0.5); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}


.insert-slide-line {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  height: 24px;
  margin: 10px 0;
  cursor: pointer;
  opacity: 0.1;
  transition: all 0.3s;

  .line { flex: 1; height: 1px; background: #cbd5e1; }
  .plus-btn {
    font-size: 11px;
    font-weight: 800;
    color: #64748b;
    display: flex;
    align-items: center;
    gap: 5px;
    background: #f1f5f9;
    padding: 6px 16px;
    border-radius: 20px;
    border: 1px solid #e2e8f0;
  }

  &:hover {
    opacity: 1;
    height: 48px;
    .line { background: #a855f7; height: 2px; }
    .plus-btn { background: #a855f7; color: #fff; border-color: #a855f7; box-shadow: 0 4px 12px rgba(168, 85, 247, 0.2); }
  }
}

.btns {
  display: flex;
  justify-content: center;
  gap: 20px;
  padding: 10px 0;
  background: #fff;
  border-top: 1px solid #f1f5f9;
  z-index: 10;
  
  .btn {
    min-width: 140px;
    height: 36px;
    border-radius: 18px;
    font-size: 13px;
    font-weight: 700;
  }
}

.agent-status-bar {
  width: 400px;
  background: #fdfaff;
  border: 1px solid #e9d5ff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 4px 15px rgba(168, 85, 247, 0.05);

  .status-msg {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: #6b21a8;
    margin-bottom: 12px;

    .loading-icon {
      font-size: 18px;
      animation: rotate 2s linear infinite;
    }
  }

  .progress-bg {
    width: 100%;
    height: 6px;
    background: #f3e8ff;
    border-radius: 10px;
    overflow: hidden;

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #a855f7, #d946ef);
      border-radius: 10px;
      transition: width 0.5s cubic-bezier(0.4, 0, 0.2, 1);
    }
  }
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.empty-agent-slides {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100px 0;
  text-align: center;
  width: 100%;
}
</style>
