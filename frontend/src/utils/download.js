// Saves a Blob as a file, using the name from Content-Disposition when present
export function saveBlob(blob, fallbackName, contentDisposition) {
  let name = fallbackName
  const match = /filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i.exec(contentDisposition || '')
  if (match) name = decodeURIComponent(match[1] || match[2])
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
