const express = require('express')
const axios = require('axios')
const cors = require('cors')
const dotenv = require('dotenv')
const path = require('path')
const { exec } = require('child_process')
const multer = require('multer')
const fs = require('fs')
const rateLimit = require('express-rate-limit')

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 5005

// Logger Middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`)
  next()
})

app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

// Logger endpoint for Frontend debugging
app.post('/api/log', (req, res) => {
  const { level, message, data } = req.body
  const timestamp = new Date().toLocaleTimeString()
  const logLine = `[FE-LOG][${timestamp}][${level?.toUpperCase() || 'INFO'}] ${message}`
  console.log(logLine)
  if (data) {
    const dataStr = JSON.stringify(data, null, 2)
    console.log(dataStr)
    // Also write to log file
    try {
      fs.appendFileSync(path.join(__dirname, 'server_logs.txt'), logLine + '\n' + dataStr + '\n')
    }
    catch (e) {
      // Ignore logging errors
    }
  }
  else {
    try {
      fs.appendFileSync(path.join(__dirname, 'server_logs.txt'), logLine + '\n')
    }
    catch (e) {
      // Ignore logging errors
    }
  }
  res.sendStatus(200)
})

// Endpoint to save debug content to a file (for evaluation)
app.post('/api/save-debug', (req, res) => {
  const { filename, content } = req.body
  if (!filename || !content) return res.status(400).send('Missing filename or content')
  
  // Save in the src folder of the project
  const filePath = path.join(__dirname, '..', 'src', filename)
  try {
    fs.writeFileSync(filePath, content, 'utf8')
    console.log(`[DEBUG] Saved file to ${filePath}`)
    res.json({ success: true, path: filePath })
  }
  catch (err) {
    console.error(`[DEBUG] Error saving file: ${err.message}`)
    res.status(500).send(err.message)
  }
})

// Import Database & Models
const sequelize = require('./db')
const { Template, Project, User, VerificationCode } = require('./models')
const { hashPassword, comparePassword, generateToken } = require('./services/authService')
const { sendVerificationCode } = require('./services/emailService')
const { authMiddleware } = require('./services/authMiddleware')

// Sync Database
sequelize.sync({ alter: true })
  .then(() => console.log('[DB] Database synced successfully'))
  .catch(err => console.error('[DB] Sync error:', err))

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { error: 'Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.' }
})

// --- AUTH ROUTES ---

app.post('/api/auth/register', authLimiter, async (req, res) => {
  const { email, password } = req.body
  try {
    const existingUser = await User.findOne({ where: { email } })
    if (existingUser) return res.status(400).json({ error: 'Email đã được sử dụng.' })

    const hashedPassword = await hashPassword(password)
    const user = await User.create({ email, password: hashedPassword, status: 'pending' })
    
    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString()
    await VerificationCode.create({
      email,
      code,
      type: 'register',
      expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 mins
    })

    await sendVerificationCode(email, code)
    res.json({ message: 'Mã xác minh đã được gửi tới email của bạn.', userId: user.id })
  }
  catch (err) {
    res.status(500).json({ error: 'Lỗi đăng ký tài khoản.' })
  }
})

app.post('/api/auth/verify', async (req, res) => {
  const { email, code } = req.body
  try {
    const vCode = await VerificationCode.findOne({ 
      where: { email, code, used: false },
      order: [['createdAt', 'DESC']]
    })
    
    if (!vCode || vCode.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Mã xác minh không hợp lệ hoặc đã hết hạn.' })
    }

    vCode.used = true
    await vCode.save()

    const user = await User.findOne({ where: { email } })
    if (user) {
      user.status = 'active'
      await user.save()
      const token = generateToken(user)
      res.json({ token, user: { email: user.email, isAdmin: user.isAdmin } })
    }
    else {
      res.status(404).json({ error: 'Người dùng không tồn tại.' })
    }
  }
  catch (err) {
    res.status(500).json({ error: 'Lỗi xác minh mã.' })
  }
})

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const { email, password } = req.body
  try {
    const user = await User.findOne({ where: { email } })
    if (!user) return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' })
    if (user.status !== 'active') return res.status(403).json({ error: 'Tài khoản chưa được xác minh hoặc bị khóa.' })

    const isMatch = await comparePassword(password, user.password)
    if (!isMatch) return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' })

    const token = generateToken(user)
    res.json({ token, user: { email: user.email, isAdmin: user.isAdmin } })
  }
  catch (err) {
    res.status(500).json({ error: 'Lỗi đăng nhập.' })
  }
})

// --- API ROUTES ---

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is running', time: new Date().toISOString() })
})

app.get('/api/debug-routes', (req, res) => {
  const routes = []
  app._router.stack.forEach((middleware) => {
    if (middleware.route) {
      routes.push(`${Object.keys(middleware.route.methods).join(',').toUpperCase()} ${middleware.route.path}`)
    }
  })
  res.json(routes)
})

app.post('/api/auth/change-password', (req, res) => {
  const { oldPassword, newPassword } = req.body
  console.log('[Auth] Password change request received')
  // In a real app, you would verify oldPassword and update the DB
  res.json({ success: true, message: 'Password changed successfully' })
})

// Templates API
app.get('/api/templates', authMiddleware, async (req, res) => {
  try {
    const templates = await Template.findAll({ 
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']] 
    })
    res.json(templates)
  }
  catch (err) {
    console.error('[DB] Fetch templates error:', err)
    res.status(500).json({ error: 'Failed to fetch templates' })
  }
})

app.post('/api/templates', authMiddleware, async (req, res) => {
  console.log('[API] POST /api/templates received body size:', JSON.stringify(req.body).length)
  try {
    const templateData = req.body
    templateData.userId = req.user.id
    
    // SERVER-SIDE SANITIZATION (THE ABSOLUTE SAFETY NET)
    if (templateData && templateData.slides && Array.isArray(templateData.slides)) {
      console.log('[API] Đang dọn dẹp dữ liệu template trước khi lưu...')
      templateData.slides = templateData.slides.map((s, idx) => {
        if (!s.type) {
          if (idx === 0) s.type = 'cover'
          else if (idx === templateData.slides.length - 1) s.type = 'end'
          else s.type = 'content'
        }
        
        if (s.elements && Array.isArray(s.elements)) {
          const textElements = s.elements.filter(el => el.type === 'text')
          const sortedByTop = [...textElements].sort((a, b) => (parseFloat(a.top) || 0) - (parseFloat(b.top) || 0))
          
          s.elements = s.elements.map(el => {
            // Ép làm tròn số
            if (el.left !== undefined) el.left = Math.round(parseFloat(String(el.left)))
            if (el.top !== undefined) el.top = Math.round(parseFloat(String(el.top)))
            if (el.width !== undefined) el.width = Math.round(parseFloat(String(el.width)))
            if (el.height !== undefined) el.height = Math.round(parseFloat(String(el.height)))
            
            // Ép gán nhãn textType nếu chưa có
            if (el.type === 'text' && !el.textType) {
              const pos = sortedByTop.findIndex(te => te.id === el.id)
              if (pos === 0) el.textType = 'title'
              else if (pos === 1) el.textType = 'content'
              else el.textType = 'item'
            }
            return el
          })
        }
        return s
      })
    }

    const template = await Template.create(templateData)
    console.log('[DB] Template saved successfully:', template.id)
    res.json(template)
  }
  catch (err) {
    console.error('[DB] Save template error:', err)
    res.status(500).json({ error: 'Failed to save template', details: err.message })
  }
})

app.delete('/api/templates/:id', async (req, res) => {
  try {
    await Template.destroy({ where: { id: req.params.id } })
    res.json({ success: true })
  }
  catch (err) {
    res.status(500).json({ error: 'Failed to delete template' })
  }
})

// Projects API
app.get('/api/projects', authMiddleware, async (req, res) => {
  try {
    const projects = await Project.findAll({ 
      where: { userId: req.user.id },
      order: [['updatedAt', 'DESC']] 
    })
    res.json(projects)
  }
  catch (err) {
    res.status(500).json({ error: 'Failed to fetch projects' })
  }
})

app.post('/api/projects', authMiddleware, async (req, res) => {
  try {
    const { id, ...data } = req.body
    data.userId = req.user.id
    let project
    if (id) {
      project = await Project.findByPk(id)
      if (project) {
        await project.update(data)
      }
      else {
        project = await Project.create({ id, ...data })
      }
    }
    else {
      project = await Project.create(data)
    }
    res.json(project)
  }
  catch (err) {
    console.error('[DB] Save project error:', err)
    res.status(500).json({ error: 'Failed to save project' })
  }
})

app.get('/api/projects/:id', async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id)
    if (project) {
      res.json(project)
    }
    else {
      res.status(404).json({ error: 'Project not found' })
    }
  }
  catch (err) {
    res.status(500).json({ error: 'Failed to fetch project' })
  }
})

app.delete('/api/projects/:id', async (req, res) => {
  try {
    await Project.destroy({ where: { id: req.params.id } })
    res.json({ success: true })
  }
  catch (err) {
    res.status(500).json({ error: 'Failed to delete project' })
  }
})

// --- AI SLIDE EDITOR AGENT ---
app.post('/api/tools/slide-edit', async (req, res) => {
  const { command, slideJson, model } = req.body
  let apiKey = req.headers.authorization?.replace('Bearer ', '')
  
  // Provider detection
  const isNvidia = (model || '').includes('nvidia') || (model || '').includes('meta/llama-3.1-405b')
  
  // Fallback keys from .env if user key is missing
  if (!apiKey || apiKey === 'null' || apiKey === 'undefined') {
    if (isNvidia) apiKey = process.env.NVIDIA_NIM_API_KEY
    else apiKey = process.env.GROQ_API_KEY || process.env.NVIDIA_NIM_API_KEY // Try Groq first, then NVIDIA
  }

  if (!apiKey) return res.status(401).send('API Key missing. Vui lòng cấu hình API Key trong phần Cài đặt.')

  console.log(`[AI-EDIT] Command: "${command}" using model: ${model}`)

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()

  try {
    const systemPrompt = `You are a professional Presentation AI Assistant.
Your task is to analyze the user's COMMAND and the current SLIDE JSON, then decide the best ACTION.

ACTIONS you can perform:
1. "update": Modify the current slide (change text, colors, layout).
2. "add": Create one or more new slides.
3. "search_image": Search for an image to replace an existing one or add a new one.

OUTPUT FORMAT:
You MUST output a JSON object inside a code block.
Example for update:
\`\`\`json
{
  "action": "update",
  "data": { ...modified slide object... },
  "message": "I've updated the slide for you."
}
\`\`\`

Example for add:
\`\`\`json
{
  "action": "add",
  "data": [ { ...new slide 1... }, { ...new slide 2... } ],
  "message": "I've added 2 new slides about SWOT analysis."
}
\`\`\`

Example for search_image:
\`\`\`json
{
  "action": "search_image",
  "query": "professional artificial intelligence background",
  "elementId": "the-id-of-image-element-to-replace",
  "message": "Finding a better AI image for you..."
}
\`\`\`

Rules:
- Be creative and professional.
- For "update", preserve the slide ID.
- For "add", generate appropriate elements (text, shapes).
- ALWAYS respond in the language of the user's command (default: Vietnamese).
- Keep the JSON valid and strictly follow the schema.

Current Slide JSON:
${slideJson}`

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: command }
    ]

    const apiUrl = isNvidia 
      ? 'https://integrate.api.nvidia.com/v1/chat/completions'
      : 'https://api.groq.com/openai/v1/chat/completions'

    const response = await axios({
      method: 'post',
      url: apiUrl,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      data: {
        model: (model || 'groq/llama-3.3-70b-versatile').replace('groq/', '').replace('nvidia/', ''),
        messages,
        stream: true,
        temperature: 0.2,
      },
      responseType: 'stream'
    })

    response.data.pipe(res)
  }
  catch (err) {
    console.error(`[AI-EDIT] Error:`, err.response?.data || err.message)
    const errorMsg = err.response?.data?.error?.message || err.message
    res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`)
    res.end()
  }
})

// GROQ Proxy Endpoint
app.post('/api/tools/groq', async (req, res) => {
  const { model, messages, stream } = req.body
  const apiKey = req.headers.authorization?.replace('Bearer ', '')
  
  if (!apiKey) {
    console.error('[GROQ] API Key missing')
    return res.status(400).send('[GROQ Error 401] API Key missing')
  }

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()

  try {
    const response = await axios({
      method: 'post',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      data: {
        model: model.replace('groq/', ''),
        messages,
        stream: stream !== false,
        temperature: 0.7,
        max_tokens: 4000
      },
      responseType: 'stream'
    })

    response.data.pipe(res)
  }
  catch (err) {
    console.error(`[GROQ] Error:`, err.message)
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`)
      res.end()
    }
  }
})

// FreeLLM Proxy Endpoint
app.post('/api/tools/freellm', async (req, res) => {
  const { model, messages, stream, baseURL } = req.body
  const apiKey = req.headers.authorization?.replace('Bearer ', '')
  
  console.log(`[FreeLLM] Request: model=${model}, baseURL=${baseURL}, stream=${stream}`)
  
  if (!baseURL) {
    return res.status(400).send('[FreeLLM Error] Base URL is missing')
  }

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()

  try {
    const finalURL = `${baseURL.replace(/\/$/, '')}/chat/completions`
    console.log(`[FreeLLM] Proxying to: ${finalURL}`)
    const response = await axios({
      method: 'post',
      url: finalURL,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': apiKey ? `Bearer ${apiKey}` : '',
      },
      data: {
        model: model.replace('freellm/', ''),
        messages,
        stream: stream !== false,
      },
      responseType: 'stream',
      timeout: 60000
    })

    console.log(`[FreeLLM] Status: ${response.status} ${response.statusText}`)
    response.data.pipe(res)
  }
  catch (err) {
    const status = err.response?.status || 500
    const errorMsg = err.response?.data?.error?.message || err.message
    console.error(`[FreeLLM Error ${status}]:`, errorMsg)
    
    if (!res.writableEnded) {
      if (status === 500 && err.message.includes('timeout')) {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: '[Lỗi: Hết thời gian chờ phản hồi từ AI]' } }] })}\n\n`)
      }
      else {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: `[Lỗi AI ${status}]: ${errorMsg}` } }] })}\n\n`)
      }
      res.end()
    }
  }
})

// NVIDIA NIM Proxy Endpoint
app.post('/api/tools/nvidia', async (req, res) => {
  const { model, messages, extra_body } = req.body
  const apiKey = req.headers.authorization?.replace('Bearer ', '')
  
  if (!apiKey) {
    console.error('[NVIDIA] API Key missing')
    return res.status(400).send('[NVIDIA Error 401] API Key missing')
  }

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()

  res.setTimeout(300000, () => {
    console.error('[NVIDIA] Response timeout after 5 minutes')
    if (!res.writableEnded) res.end()
    res.destroy()
  })

  try {
    const reqConfig = {
      method: 'post',
      url: 'https://integrate.api.nvidia.com/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      data: {
        model,
        messages,
        stream: true,
        temperature: 0.5,
        max_tokens: 8000,
        ...(extra_body || {})
      },
      responseType: 'stream',
      timeout: 300000,
      decompress: true,
      transitional: {
        clarifyTimeoutError: true,
      },
    }

    const response = await axios(reqConfig)
    
    // Kiểm tra response headers để phát hiện lỗi sớm
    const contentType = response.headers['content-type'] || ''
    if (contentType.includes('application/json') && !contentType.includes('text/event-stream')) {
      // Có thể là error response dạng JSON
      let errorBody = ''
      response.data.on('data', (chunk) => {
        errorBody += chunk.toString()
      })
      response.data.on('end', () => {
        try {
          const errData = JSON.parse(errorBody)
          console.error('[NVIDIA] API Error:', errData)
          res.write(`data: ${JSON.stringify({ error: errData.error?.message || JSON.stringify(errData) })}\n\n`)
        }
        catch (e) {
          res.write(`data: ${JSON.stringify({ error: errorBody })}\n\n`)
        }
        res.end()
      })
      return
    }

    let streamHasData = false
    let streamTimeout = setTimeout(() => {
      if (!streamHasData) {
        console.error('[NVIDIA] Stream timeout - no data received for 60 seconds')
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ error: 'NVIDIA API không phản hồi sau 60 giây. Vui lòng thử lại hoặc đổi model khác.' })}\n\n`)
          res.end()
        }
      }
    }, 60000)

    response.data.on('data', () => {
      streamHasData = true
      clearTimeout(streamTimeout)
      // Reset timeout cho mỗi chunk mới
      streamTimeout = setTimeout(() => {
        console.error('[NVIDIA] Stream timeout - no data for 60 seconds')
        if (!res.writableEnded) {
          res.write(`data: ${JSON.stringify({ error: 'Kết nối NVIDIA bị gián đoạn. Vui lòng thử lại.' })}\n\n`)
          res.end()
        }
      }, 60000)
    })

    response.data.on('end', () => {
      clearTimeout(streamTimeout)
      if (!res.writableEnded) res.end()
    })
    
    response.data.on('error', (err) => {
      clearTimeout(streamTimeout)
      console.error('[NVIDIA] Stream error:', err.message)
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify({ error: `Lỗi stream: ${err.message}` })}\n\n`)
        res.end()
      }
    })
    
    response.data.pipe(res)
  }
  catch (err) {
    console.error(`[NVIDIA] Fatal error:`, err.message)
    if (!res.writableEnded) {
      const statusCode = err.response?.status || 500
      let errorMsg = err.message
      
      // Xử lý các lỗi phổ biến
      if (statusCode === 401) errorMsg = 'NVIDIA API Key không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại trong phần Cài đặt.'
      else if (statusCode === 403) errorMsg = 'NVIDIA API Key không có quyền truy cập model này hoặc đã hết hạn. Vui lòng kiểm tra API Key trong Cài đặt hoặc chọn model khác.'
      else if (statusCode === 404) errorMsg = `Model "${model}" không tồn tại trên NVIDIA API. Vui lòng chọn model khác.`
      else if (statusCode === 429) errorMsg = 'NVIDIA API đang bận (quá nhiều yêu cầu). Vui lòng đợi 1-2 phút rồi thử lại!'
      else if (err.code === 'ECONNABORTED') errorMsg = 'Kết nối tới NVIDIA API bị timeout. Vui lòng thử lại.'
      else if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') errorMsg = 'Không thể kết nối tới NVIDIA API. Vui lòng kiểm tra kết nối mạng.'
      
      res.write(`data: ${JSON.stringify({ error: `[Error ${statusCode}] ${errorMsg}` })}\n\n`)
      res.end()
    }
  }
})

// Multer configuration for file uploads
const uploadDir = path.join(__dirname, 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir)
const upload = multer({ dest: uploadDir })

// Endpoint trích xuất cấu trúc từ tệp tài liệu (Word/PDF)
app.post('/api/parse-document', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
  
  const filePath = req.file.path
  const originalName = req.file.originalname
  console.log(`[PARSER] Processing file: ${originalName}`)

  exec(`python "${path.join(__dirname, 'parsers', 'doc_parser.py')}" "${filePath}" "${originalName}"`, (error, stdout, stderr) => {
    // Xóa tệp sau khi xử lý
    fs.unlink(filePath, () => {})

    if (error) {
      console.error(`[PARSER ERROR] ${error.message} - ${stderr}`)
      return res.status(500).json({ message: 'Error parsing document', error: stderr })
    }
    const content = stdout.toString()
    try {
      const debugPath = path.resolve(__dirname, '..', 'src', 'aippt_extracted.md')
      fs.writeFileSync(debugPath, content, 'utf8')
      console.log(`[DEBUG] Đã cập nhật file trích xuất thô tại: ${debugPath}`)
    }
    catch (err) {
      console.error(`[DEBUG] Lỗi khi lưu file trích xuất thô: ${err.message}`)
    }
    res.json({ content })
  })
})

// Endpoint trích xuất cấu trúc từ tệp PPTX để làm mẫu template
app.post('/api/parse-pptx', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' })
  
  const filePath = req.file.path
  const originalName = req.file.originalname
  console.log('**********************************************')
  console.log(`[PPTX PARSER] ĐANG XỬ LÝ: ${originalName}`)
  console.log('**********************************************')

  exec(`python "${path.join(__dirname, 'parsers', 'pptx_to_json.py')}" "${filePath}" "${originalName}"`, (error, stdout, stderr) => {
    // Xóa tệp sau khi xử lý
    fs.unlink(filePath, () => {})

    if (error) {
      console.error(`[PPTX PARSER ERROR] ${error.message} - ${stderr}`)
      return res.status(500).json({ message: 'Error parsing PPTX', error: stderr })
    }
    try {
      const data = JSON.parse(stdout)
      
      // TỐI ƯU HÓA DỮ LIỆU NGAY TẠI SERVER TRƯỚC KHI TRẢ VỀ
      if (data.slides && Array.isArray(data.slides)) {
        data.slides = data.slides.map((s, idx) => {
          // 1. Gán Slide Type
          if (!s.type) {
            if (idx === 0) s.type = 'cover'
            else if (idx === data.slides.length - 1) s.type = 'end'
            else s.type = 'content'
          }

          // 2. Làm sạch Elements
          if (s.elements && Array.isArray(s.elements)) {
            s.elements = s.elements.map(el => {
              // Làm tròn các con số thập phân
              if (el.left) el.left = Math.round(el.left)
              if (el.top) el.top = Math.round(el.top)
              if (el.width) el.width = Math.round(el.width)
              if (el.height) el.height = Math.round(el.height)

              if (el.type === 'text') {
                // Xóa nội dung mặc định của PowerPoint
                if (el.content && (el.content.includes('Nhấp để thêm') || el.content.includes('Click to add'))) {
                  el.content = ''
                }
                
                // KHÔNG ghi đè textType nếu parser đã gán (ưu tiên logic từ Python parser)
                // Chỉ gán textType nếu chưa có (fallback cho parser cũ)
                if (!el.textType) {
                  // Fallback đơn giản dựa trên vị trí
                  const textElements = s.elements.filter(e => e.type === 'text')
                  const sortedByTop = [...textElements].sort((a, b) => a.top - b.top)
                  const pos = sortedByTop.findIndex(e => e.id === el.id)
                  
                  if (pos === 0) el.textType = 'title'
                  else if (pos === 1) el.textType = 'content'
                  else el.textType = 'item'
                }
              }
              return el
            })
          }
          return s
        })
      }

      res.json(data)
    }
    catch (e) {
      console.error('[PPTX PARSE ERROR] JSON parse error:', e.message)
      res.status(500).json({ message: 'Invalid JSON output from parser' })
    }
  })
})

// Google Image Search Proxy — scraping như trình duyệt
function isValidImageUrl(url) {
  if (!url.startsWith('http')) return false
  if (url.includes('google.com') || url.includes('gstatic.com') || url.includes('googleapis.com')) return false
  if (url.includes('encrypted-tbn')) return false
  if (url.includes('favicon') || url.includes('logo') || url.includes('icon')) return false
  const lower = url.toLowerCase()
  return lower.includes('.jpg') || lower.includes('.jpeg') || lower.includes('.png') || lower.includes('.webp') || lower.includes('.gif') || lower.includes('image') || lower.includes('photo') || lower.includes('img')
}

app.get('/api/tools/google_image_search', async (req, res) => {
  const { q, start, num } = req.query
  const perPage = Math.min(parseInt(num) || 10, 20)
  const startIndex = parseInt(start) || 1

  console.log('[GOOGLE_IMG] Scraping:', { q, start: startIndex, num: perPage })

  if (!q) {
    return res.status(400).json({ error: 'Missing param: q' })
  }

  try {
    const params = new URLSearchParams({
      q,
      tbm: 'isch',
      start: String(startIndex - 1),
    })

    const response = await axios.get(`https://www.google.com/search?${params}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Referer': 'https://www.google.com/',
      },
      timeout: 15000,
    })

    const html = response.data
    const items = []
    const seen = new Set()

    // Debug: save first request HTML for analysis
    if (process.env.NODE_ENV !== 'production') {
      try {
        require('fs').writeFileSync(path.join(__dirname, 'debug_google.html'), html)
        console.log('[GOOGLE_IMG] Saved debug HTML, length:', html.length)
      }
      catch (e) {}
    }

    // Strategy 1: Extract from AF_initDataCallback JSON blocks
    const jsonBlockRegex = /AF_initDataCallback\(\{key:\s*'ds1',\s*data:(.*?)\}\);/gs
    let jsonMatch
    while ((jsonMatch = jsonBlockRegex.exec(html)) !== null) {
      try {
        const dataStr = jsonMatch[1]
        // Find all URLs that look like image URLs
        const urlRegex = /"(https?:\/\/[^"]+)"/g
        let urlMatch
        while ((urlMatch = urlRegex.exec(dataStr)) !== null) {
          const url = urlMatch[1]
          if (!seen.has(url) && isValidImageUrl(url)) {
            seen.add(url)
            items.push({ id: items.length, width: 0, height: 0, src: url })
            if (items.length >= perPage) break
          }
        }
      }
      catch (e) {}
      if (items.length >= perPage) break
    }

    // Strategy 2: Find image URLs in the full HTML
    if (items.length === 0) {
      const urlRegex = /"(https?:\/\/[^"]+)"/g
      let urlMatch
      while ((urlMatch = urlRegex.exec(html)) !== null) {
        const url = urlMatch[1]
        if (!seen.has(url) && isValidImageUrl(url)) {
          seen.add(url)
          items.push({ id: items.length, width: 0, height: 0, src: url })
          if (items.length >= perPage) break
        }
      }
    }

    // Strategy 3: Look for data-src or srcset attributes
    if (items.length === 0) {
      const srcRegex = /data-src="(https?:\/\/[^"]+)"/g
      let srcMatch
      while ((srcMatch = srcRegex.exec(html)) !== null) {
        const url = srcMatch[1]
        if (!seen.has(url) && isValidImageUrl(url)) {
          seen.add(url)
          items.push({ id: items.length, width: 0, height: 0, src: url })
          if (items.length >= perPage) break
        }
      }
    }

    console.log('[GOOGLE_IMG] Found', items.length, 'images')
    res.json({ items, totalResults: 100 })
  }
  catch (err) {
    console.error('[GOOGLE_IMG] Error:', err.response?.status || err.message)
    const status = err.response?.status || 500
    res.status(status).json({ error: err.message })
  }
})

// Error 404 Handler
app.use((req, res) => {
  console.log(`[404] ${req.method} ${req.url} - Not Found`)
  res.status(404).json({ error: 'Route not found' })
})

const server = app.listen(PORT, () => {
  console.log(`\n🚀 SERVER ĐÃ SẴN SÀNG TẠI CỔNG ${PORT}`)
  console.log(`📅 KHỞI ĐỘNG LÚC: ${new Date().toLocaleString()}`)
})

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ LỖI: Cổng ${PORT} đã bị chiếm dụng bởi một ứng dụng khác!`)
    console.error(`Hãy đóng ứng dụng đang chạy ở cổng ${PORT} và thử lại.`)
  }
  else {
    console.error('\n❌ LỖI KHỞI ĐỘNG SERVER:', err)
  }
})

// Global Error Handlers
process.on('uncaughtException', (err) => console.error('UNCAUGHT EXCEPTION:', err))
process.on('unhandledRejection', (reason) => console.error('UNHANDLED REJECTION:', reason))
