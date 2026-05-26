export const SERVER_URL = (import.meta.env.MODE === 'development') ? 'http://127.0.0.1:5005/api' : 'https://server.pptist.cn'

export const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || 'AIzaSyAsZnN95unqTFhVGEQScT2rS7Au8REdf8k'
export const GOOGLE_CX = import.meta.env.VITE_GOOGLE_CX || '637dbec5dcba14c81'
export const PIXABAY_API_KEY = import.meta.env.VITE_PIXABAY_API_KEY || '43391480-d09618f7fcdba39c9dfa5b7c8'
export const BING_API_KEY = import.meta.env.VITE_BING_API_KEY || ''
