import { formatCurrency } from '@/lib/utils'

interface SendEmailParams {
  to: string
  subject: string
  html: string
}

/**
 * Gửi email thông báo qua Resend HTTP API
 */
export async function sendEmail({ to, subject, html }: SendEmailParams): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  const fromEmail = process.env.FROM_EMAIL || 'DT SHOP <noreply@dtshop.vn>'

  if (!apiKey || apiKey.includes('your_api_key')) {
    return false
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [to],
        subject,
        html,
      }),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      console.error('Lỗi Resend API:', res.status, errText)
      return false
    }

    return true
  } catch (err) {
    console.error('Lỗi gửi email:', err)
    return false
  }
}

function wrapLayout(title: string, bodyHtml: string): string {
  return `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
    <div style="background: #dc2626; color: #ffffff; padding: 20px 24px;">
      <h2 style="margin: 0; font-size: 18px;">DT SHOP – ${title}</h2>
    </div>
    <div style="padding: 24px; color: #111827; font-size: 14px; line-height: 1.6;">
      ${bodyHtml}
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color: #6b7280; margin: 0;">
        Cảnh báo an toàn: DT SHOP chỉ giao dịch qua tài khoản Zalo chính thức được hiển thị trên website. Không chuyển tiền cho bất kỳ tài khoản lạ nào khác.
      </p>
    </div>
  </div>`
}

export async function sendNewOrderAdminEmail({
  to,
  orderCode,
  customerName,
  customerEmail,
  productName,
  planName,
  amount,
  createdAt,
  adminDetailUrl,
}: {
  to: string
  orderCode: string
  customerName: string
  customerEmail: string
  productName: string
  planName?: string | null
  amount: number
  createdAt: string
  adminDetailUrl: string
}) {
  return sendEmail({
    to,
    subject: `[DT SHOP] Đơn hàng mới ${orderCode} – ${formatCurrency(amount)}`,
    html: wrapLayout(
      'Đơn hàng mới chờ liên hệ Zalo',
      `<p>Có đơn hàng mới vừa được khách đặt trên DT SHOP:</p>
       <ul>
         <li><strong>Mã đơn:</strong> <code>${orderCode}</code></li>
         <li><strong>Khách hàng:</strong> ${customerName} (${customerEmail})</li>
         <li><strong>Sản phẩm:</strong> ${productName}${planName ? ` – ${planName}` : ''}</li>
         <li><strong>Giá:</strong> ${formatCurrency(amount)}</li>
         <li><strong>Giờ đặt:</strong> ${new Date(createdAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</li>
       </ul>
       <p><a href="${adminDetailUrl}" style="display:inline-block;padding:10px 16px;background:#dc2626;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">Mở chi tiết đơn trong Admin</a></p>`
    ),
  })
}

export async function sendOrderDeliveredEmail({
  to,
  orderCode,
  productName,
  deliveredContent,
}: {
  to: string
  orderCode: string
  productName: string
  deliveredContent: string
}) {
  return sendEmail({
    to,
    subject: `[DT SHOP] Đơn hàng ${orderCode} đã được bàn giao`,
    html: wrapLayout(
      'Đơn hàng đã được giao',
      `<p>Xin chào,</p>
       <p>Đơn hàng <strong>${orderCode}</strong> (${productName}) của bạn đã được shop bàn giao.</p>
       <pre style="background: #f3f4f6; padding: 12px; border-radius: 8px; font-family: monospace; white-space: pre-wrap;">${deliveredContent}</pre>
       <p>Bạn có thể xem lại key bản quyền hoặc chi tiết đơn hàng tại trang <strong>Tài khoản → Kho License Key / Đơn hàng của tôi</strong>.</p>`
    ),
  })
}
