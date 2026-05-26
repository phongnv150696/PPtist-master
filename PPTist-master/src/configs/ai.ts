export const DEEPSEEK_API_KEY_KEY = 'pptist_deepseek_api_key'
export const FREELLM_API_KEY_KEY = 'pptist_freellm_api_key'
export const FREELLM_BASE_URL_KEY = 'pptist_freellm_base_url'

export const DEEPSEEK_MODELS = [
  { label: 'DeepSeek V4 Flash (Tốc độ cao)', value: 'deepseek/deepseek-v4-flash' },
  { label: 'DeepSeek V3 (Thông minh)', value: 'deepseek/deepseek-chat' },
]

export const FREELLM_MODELS = [
  { label: 'Auto (FreeLLM - Tự động chọn nguồn)', value: 'freellm/auto' },
]

export const GROQ_MODELS = [
  { label: 'Llama 3.3 70B (Groq - Cực nhanh)', value: 'groq/llama-3.3-70b-versatile' },
  { label: 'Mixtral 8x7B (Groq)', value: 'groq/mixtral-8x7b-32768' },
]

export const NVIDIA_MODELS = [
  { label: 'Llama 3.1 405B (NVIDIA - Siêu thông minh)', value: 'nvidia/meta/llama-3.1-405b-instruct' },
  { label: 'Nemotron 70B (NVIDIA)', value: 'nvidia/nvidia/llama-3.1-nemotron-70b-instruct' },
]
