export function modelDisplayName(modelUsed: string | undefined): string {
  if (!modelUsed) return 'AI 图像模型'
  const m = modelUsed.toLowerCase()
  if (m.includes('gemini-3-pro-image')) return 'Gemini 3 Pro Image'
  if (m.includes('gemini-3.1-flash-image') || m.includes('gemini-3-flash-image')) {
    return 'Gemini 3 Flash Image'
  }
  if (m.includes('gemini-2.5-flash-image')) return 'Gemini 2.5 Flash Image'
  if (m.includes('doubao')) return '豆包图像编辑 4.0'
  return modelUsed
}
