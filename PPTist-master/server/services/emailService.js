const nodemailer = require('nodemailer')
const dotenv = require('dotenv')

dotenv.config()

// Configure transporter
// For on-premise, this would be a local SMTP or a company mail server
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

const sendVerificationCode = async (email, code) => {
  if (!process.env.SMTP_USER) {
    const logMsg = `[DEV-MODE] Verification code for ${email}: ${code}`
    console.log('\n' + '='.repeat(50))
    console.log(logMsg)
    console.log('='.repeat(50) + '\n')
    
    // Also write to server_logs.txt for easy access
    const fs = require('fs')
    const path = require('path')
    try {
      fs.appendFileSync(path.join(__dirname, '..', 'server_logs.txt'), `[${new Date().toLocaleTimeString()}] ${logMsg}\n`)
    }
    catch (e) {}
    
    return true
  }

  const mailOptions = {
    from: `"PPTist AI" <${process.env.SMTP_USER}>`,
    to: email,
    subject: 'Mã xác minh tài khoản PPTist',
    html: `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 500px; margin: auto;">
        <h2 style="color: #6f42c1; text-align: center;">PPTist AI Presentation</h2>
        <p>Chào bạn,</p>
        <p>Mã xác minh của bạn là:</p>
        <div style="font-size: 32px; font-weight: bold; text-align: center; letter-spacing: 5px; margin: 20px 0; color: #333;">
          ${code}
        </div>
        <p>Mã này sẽ hết hạn sau 10 phút. Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.</p>
        <hr style="border: none; border-top: 1px solid #eee;" />
        <p style="font-size: 12px; color: #888; text-align: center;">Dự án PPTist AI - Bảo mật cấp doanh nghiệp</p>
      </div>
    `,
  }

  try {
    await transporter.sendMail(mailOptions)
    return true
  }
  catch (err) {
    console.error('[EMAIL] Send error:', err)
    return false
  }
}

module.exports = {
  sendVerificationCode
}
