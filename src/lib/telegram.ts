/**
 * Gửi thông báo đến Telegram Bot của Quản trị viên
 * Cấu hình qua: TELEGRAM_BOT_TOKEN và TELEGRAM_CHAT_ID
 */
export async function sendTelegramAlert(message: string): Promise<boolean> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID

  if (!botToken || !chatId) {
    return false
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    })

    return res.ok
  } catch (err) {
    console.error('Lỗi khi gửi thông báo Telegram:', err)
    return false
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

/**
 * Thông báo ngay cho Admin khi có đơn hàng mới (Chờ liên hệ qua Zalo)
 */
export async function notifyNewZaloOrder({
  orderId,
  orderCode,
  customerName,
  customerEmail,
  productName,
  planName,
  amount,
  createdAt,
  adminDetailUrl,
}: {
  orderId: string
  orderCode: string
  customerName: string
  customerEmail: string
  productName: string
  planName?: string | null
  amount: number
  createdAt: string
  adminDetailUrl?: string
}) {
  const formattedAmount = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount)

  const formattedTime = new Date(createdAt).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
  })

  let msg = `🛒 <b>[DT SHOP] ĐƠN HÀNG MỚI – CHỜ LIÊN HỆ ZALO</b>\n\n`
  msg += `▫️ <b>Mã đơn:</b> <code>${escapeHtml(orderCode)}</code>\n`
  msg += `▫️ <b>Khách hàng:</b> ${escapeHtml(customerName)}\n`
  msg += `▫️ <b>Email:</b> ${escapeHtml(customerEmail)}\n`
  msg += `▫️ <b>Sản phẩm:</b> ${escapeHtml(productName)}${planName ? ` – ${escapeHtml(planName)}` : ''}\n`
  msg += `▫️ <b>Giá:</b> <b>${formattedAmount}</b>\n`
  msg += `🕒 <b>Giờ đặt:</b> ${formattedTime}\n`

  if (adminDetailUrl) {
    msg += `\n👉 <a href="${adminDetailUrl}">Mở chi tiết đơn trong Admin</a>`
  } else {
    msg += `\n👉 Vào trang Quản trị → Đơn hàng (#${orderId.slice(0, 8)}) để xử lý.`
  }

  return sendTelegramAlert(msg)
}
