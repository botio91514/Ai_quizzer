import nodemailer from 'nodemailer'

export function createTransport() {
  const host = process.env.EMAIL_HOST
  const port = Number(process.env.EMAIL_PORT || 587)
  const user = process.env.EMAIL_USER
  const pass = process.env.EMAIL_PASS

  console.log('🔍 SMTP Environment variables:')
  console.log('EMAIL_HOST:', host)
  console.log('EMAIL_PORT:', port)
  console.log('EMAIL_USER:', user ? '***SET***' : 'NOT SET')
  console.log('EMAIL_PASS:', pass ? '***SET***' : 'NOT SET')

  if (!host || !user || !pass) {
    throw new Error('SMTP is not configured. Please set EMAIL_HOST, EMAIL_USER, EMAIL_PASS')
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  })
}

export async function sendOtpEmail(to: string, code: string) {
  const transporter = createTransport()
  const from = process.env.EMAIL_FROM || 'AI Quizzer <no-reply@aiquizzer.local>'

  const info = await transporter.sendMail({
    from,
    to,
    subject: 'Your AI Quizzer verification code',
    text: `Your verification code is ${code}. It expires in 10 minutes.`,
    html: `<p>Your verification code is <b>${code}</b>.</p><p>It expires in 10 minutes.</p>`,
  })
  return info
}
