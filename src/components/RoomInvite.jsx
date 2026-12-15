import { memo } from 'react'
import qrcode from 'qrcode-generator'

// Keep the four-module quiet zone inside the SVG so it survives resizing.
export default memo(function RoomInvite({ code, origin }) {
  const url = new URL('/lobby/' + encodeURIComponent(code), origin).href
  const qr = qrcode(0, 'M')
  qr.addData(url)
  qr.make()
  const count = qr.getModuleCount()
  const size = count + 8
  let path = ''
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (qr.isDark(y, x)) path += `M${x + 4} ${y + 4}h1v1h-1z`
    }
  }
  return (
    <details className="room-invite">
      <summary>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" aria-hidden="true">
          <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 13v4h4v4m3-8v4m-8 4h2m5 0h2"/>
        </svg>
        <span className="invite-show">عرض رمز QR</span>
        <span className="invite-hide">إخفاء رمز QR</span>
      </summary>
      <svg className="invite-qr" viewBox={`0 0 ${size} ${size}`} width={size * 6} height={size * 6}
        shapeRendering="crispEdges" role="img" aria-label={`رمز الانضمام إلى الغرفة ${code}`}>
        <rect width={size} height={size} fill="#fff" />
        <path d={path} fill="#101a2d" />
      </svg>
      <p>امسح الرمز بكاميرا جوالك للانضمام إلى الغرفة</p>
    </details>
  )
})
