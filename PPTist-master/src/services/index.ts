import axiosInstance from './axios'
import axios from 'axios'
import GeminiService from './gemini'
import OpenRouter from './openrouter'
import Groq from './groq'
import HuggingFace from './huggingface'
import NVIDIA from './nvidia'
import Mistral from './mistral'
import FreeLLM from './freellm'
import Novita from './novita'
import FCC from './fcc'
import DeepSeek from './deepseek'

import { SERVER_URL, GOOGLE_API_KEY, GOOGLE_CX, PIXABAY_API_KEY, BING_API_KEY } from '@/configs/server'

export {
  GeminiService,
  OpenRouter,
  Groq,
  HuggingFace,
  NVIDIA,
  Mistral,
  FreeLLM,
  Novita,
  FCC,
  DeepSeek,
  SERVER_URL,
}

interface ImageSearchPayload {
  query: string;
  orientation?: 'landscape' | 'portrait' | 'square' | 'all';
  page?: number;
  per_page?: number;
}

interface AIPPTOutlinePayload {
  content: string
  language: string
  model: string
  prompt?: string
}

interface AIPPTPayload {
  content: string
  language: string
  style: string
  model: string
}

interface AIWritingPayload {
  content: string
  command: string
}

export default {
  // --- AUTH API ---
  login(email: string, password: string): Promise<any> {
    return axiosInstance.post(`/api/auth/login`, { email, password })
  },
  register(email: string, password: string): Promise<any> {
    return axiosInstance.post(`/api/auth/register`, { email, password })
  },
  verifyEmail(email: string, code: string): Promise<any> {
    return axiosInstance.post(`/api/auth/verify`, { email, code })
  },

  getMockData(filename: string): Promise<any> {
    return axiosInstance.get(`./mocks/${filename}.json`)
  },

  async searchImage({ query, orientation, page = 1, per_page = 10 }: ImageSearchPayload): Promise<any> {
    // 0. Nếu chạy trong Electron, thử giả lập trình duyệt (Không cần Key)
    const isElectron = window.navigator.userAgent.toLowerCase().includes('electron')
    if (isElectron) {
      try {
        // @ts-ignore
        const electron = window.require ? window.require('electron') : (window.process?.versions?.electron ? require('electron') : null)
        if (electron && electron.ipcRenderer) {
          const result = await electron.ipcRenderer.invoke('google-search', query, { orientation })
          if (result.success && result.items && result.items.length > 0) {
            return {
              items: result.items,
              searchInformation: { totalResults: String(result.items.length) }
            }
          }
          else if (result.error) throw new Error(result.error)
        }
      }
      catch (e) {
        console.warn('Electron browser search failed:', e)
      }
    }

    // 1. Ưu tiên Bing nếu có Key
    if (BING_API_KEY) {
      const offset = (page - 1) * per_page
      return axios.get(`https://api.bing.microsoft.com/v7.0/images/search?q=${encodeURIComponent(query)}&count=${per_page}&offset=${offset}`, {
        headers: { 'Ocp-Apim-Subscription-Key': BING_API_KEY }
      }).then((res: any) => {
        const data = res.data || res
        const value = data.value || []
        return {
          items: value.map((item: any) => ({
            link: item.contentUrl,
            image: {
              thumbnailLink: item.thumbnailUrl,
              thumbnailWidth: 300,
              thumbnailHeight: 200,
            }
          })),
          searchInformation: { totalResults: String(data.totalEstimatedMatches || 0) }
        }
      })
    }

    // 2. Fallback sang Pixabay nếu có Key (Hỗ trợ tiếng Việt)
    if (PIXABAY_API_KEY) {
      const params = new URLSearchParams({
        key: PIXABAY_API_KEY,
        q: query,
        image_type: 'photo',
        lang: 'vi',
        per_page: String(per_page),
        page: String(page),
      })
      if (orientation && orientation !== 'all') {
        params.set('orientation', orientation === 'landscape' ? 'horizontal' : 'vertical')
      }
      return axios.get(`https://pixabay.com/api/?${params}`).then((res: any) => {
        const data = res.data || res
        const hits = data.hits || []
        return {
          items: hits.map((item: any) => ({
            link: item.largeImageURL,
            image: {
              thumbnailLink: item.previewURL,
              thumbnailWidth: item.previewWidth,
              thumbnailHeight: item.previewHeight,
            }
          })),
          searchInformation: { totalResults: String(data.totalHits || 0) }
        }
      })
    }

    // 3. Fallback sang Server Scraper (nếu có) hoặc Google API
    const start = (page - 1) * per_page + 1
    const params = new URLSearchParams({
      q: query,
      start: String(start),
      num: String(Math.min(per_page, 10)),
    })

    // Nếu có API Key thì dùng Google API trực tiếp, nếu không thì gọi Server
    if (GOOGLE_API_KEY && GOOGLE_CX) {
      params.append('key', GOOGLE_API_KEY)
      params.append('cx', GOOGLE_CX)
      params.append('searchType', 'image')
      return axios.get(`https://www.googleapis.com/customsearch/v1?${params}`)
    }

    return axios.get(`${SERVER_URL}/tools/google_image_search?${params}`)
  },

  AIPPT_Outline({
    content,
    language,
    model,
    prompt,
  }: AIPPTOutlinePayload): Promise<any> {
    if (model.startsWith('freellm/')) return FreeLLM.AIPPT_Outline(content, language, model, prompt)
    if (model.startsWith('deepseek/')) return DeepSeek.AIPPT_Outline(content, language, model, prompt)

    // Fallback logic for legacy models — ALL now pass prompt through
    if (model.startsWith('groq/')) return Groq.AIPPT_Outline(content, language, model, prompt)
    if (model.startsWith('nvidia/') || model.startsWith('qwen/') || model.startsWith('meta/')) return NVIDIA.AIPPT_Outline(content, language, model, prompt)
    if (model.includes('gemini')) return GeminiService.AIPPT_Outline(content, language, model, prompt)

    return FreeLLM.AIPPT_Outline(content, language, model, prompt)
  },

  AIPPT({
    content,
    language,
    style,
    model,
  }: AIPPTPayload): Promise<any> {
    if (model.startsWith('freellm/')) return FreeLLM.AIPPT(content, language, model)
    if (model.startsWith('deepseek/')) return DeepSeek.AIPPT(content, language, model)

    // Fallback logic
    if (model.startsWith('groq/')) return Groq.AIPPT(content, language, model)
    if (model.startsWith('nvidia/') || model.startsWith('qwen/') || model.startsWith('meta/')) return NVIDIA.AIPPT(content, language, model)
    if (model.includes('gemini')) return GeminiService.AIPPT(content, language, model)

    return FreeLLM.AIPPT(content, language, model)
  },

  AIPPT_Parse(content: string): Promise<any> {
    // Chúng ta dùng chung logic parse của FreeLLM/DeepSeek 
    // vì chúng đều trả về JSONL có thể parse được
    const model = localStorage.getItem('pptist_ai_model') || 'freellm/auto'
    const language = 'Tiếng Việt'

    if (model.startsWith('freellm/')) return FreeLLM.AIPPT(content, language, model)
    if (model.startsWith('deepseek/')) return DeepSeek.AIPPT(content, language, model)
    return FreeLLM.AIPPT(content, language, model)
  },

  streamChat(model: string, messages: any[]): Promise<any> {
    if (model.startsWith('freellm/')) return FreeLLM.streamChat(model, messages)
    if (model.startsWith('deepseek/')) return DeepSeek.streamChat(model, messages)
    return FreeLLM.streamChat(model, messages)
  },

  AI_Writing({
    content,
    command,
  }: AIWritingPayload): Promise<any> {
    const model = 'freellm/auto'
    return FreeLLM.AI_Writing(content, command, model)
  },

  // Project Management (MongoDB)
  saveProject(data: any): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.post(`${BACKEND_URL}/projects`, data)
  },

  updateProject(id: string, data: any): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.put(`${BACKEND_URL}/projects/${id}`, data)
  },

  getProjects(): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.get(`${BACKEND_URL}/projects`)
  },

  getProjectDetail(id: string): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.get(`${BACKEND_URL}/projects/${id}`)
  },

  deleteProject(id: string): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.delete(`${BACKEND_URL}/projects/${id}`)
  },

  // Templates
  saveTemplate(data: any): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.post(`${BACKEND_URL}/templates`, data)
  },

  getTemplates(): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.get(`${BACKEND_URL}/templates`)
  },

  deleteTemplate(id: string): Promise<any> {
    const BACKEND_URL = '/api'
    return axiosInstance.delete(`${BACKEND_URL}/templates/${id}`)
  },

  // Document Parsing
  parseDocument(file: File): Promise<any> {
    const BACKEND_URL = '/api'
    const formData = new FormData()
    formData.append('file', file)
    return axiosInstance.post(`${BACKEND_URL}/parse-document`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // PPTX Parsing (for templates)
  parsePptx(file: File): Promise<any> {
    const BACKEND_URL = '/api'
    const formData = new FormData()
    formData.append('file', file)
    return axiosInstance.post(`${BACKEND_URL}/parse-pptx`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // Remote Logger for Debugging
  remoteLog(message: string, level: 'info' | 'error' | 'warn' = 'info', data?: any): void {
    axiosInstance.post(`${SERVER_URL}/log`, { level, message, data }).catch(() => { })
  },
}