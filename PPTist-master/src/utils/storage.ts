export const getDeepSeekAPIKey = () => localStorage.getItem('deepseek_api_key') || ''
export const setDeepSeekAPIKey = (key: string) => localStorage.setItem('deepseek_api_key', key)

export const getFreeLLMAPIKey = () => localStorage.getItem('freellm_api_key') || ''
export const setFreeLLMAPIKey = (key: string) => localStorage.setItem('freellm_api_key', key)

export const getFreeLLMBaseURL = () => localStorage.getItem('freellm_base_url') || 'http://localhost:3001/v1'
export const setFreeLLMBaseURL = (url: string) => localStorage.setItem('freellm_base_url', url)

export const getGeminiAPIKey = () => localStorage.getItem('gemini_api_key') || ''
export const setGeminiAPIKey = (key: string) => localStorage.setItem('gemini_api_key', key)

export const getOpenRouterAPIKey = () => localStorage.getItem('openrouter_api_key') || ''
export const setOpenRouterAPIKey = (key: string) => localStorage.setItem('openrouter_api_key', key)

export const getGroqAPIKey = () => localStorage.getItem('groq_api_key') || ''
export const setGroqAPIKey = (key: string) => localStorage.setItem('groq_api_key', key)

export const getNvidiaAPIKey = () => localStorage.getItem('nvidia_api_key') || ''
export const setNvidiaAPIKey = (key: string) => localStorage.setItem('nvidia_api_key', key)

export const getFccKey = () => localStorage.getItem('fcc_key') || ''
export const setFccKey = (key: string) => localStorage.setItem('fcc_key', key)

export const getNovitaAPIKey = () => localStorage.getItem('novita_api_key') || ''
export const setNovitaAPIKey = (key: string) => localStorage.setItem('novita_api_key', key)

export const getHuggingFaceAPIKey = () => localStorage.getItem('huggingface_api_key') || ''
export const setHuggingFaceAPIKey = (key: string) => localStorage.setItem('huggingface_api_key', key)

export const getMistralAPIKey = () => localStorage.getItem('mistral_api_key') || ''
export const setMistralAPIKey = (key: string) => localStorage.setItem('mistral_api_key', key)
