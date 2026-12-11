import { useState } from 'react'

export interface Corner {
  x: number
  y: number
}

export type ScreenType = 'led_wall' | 'projection'
export type ModelChoice = 'auto' | 'gemini-flash' | 'gemini-pro' | 'doubao'

export interface ImageEditParams {
  sceneImageBase64: string
  designImageBase64: string
  /** 4 corners, normalized [0,1], order: TL, TR, BR, BL */
  corners: Corner[]
  extraPrompt?: string
  /** default 'auto' (flash → pro with quality gating) */
  model?: ModelChoice
  /** default 'led_wall' */
  screenType?: ScreenType
  /** below this score the auto chain retries with the next model (0-10, default 7.5) */
  qualityThreshold?: number
}

export interface QualityMetrics {
  resolutionOk: boolean
  textClarityScore: number
  preservationScore: number
  overallScore: number
  warnings: string[]
}

export interface ImageEditResult {
  base64: string
  modelUsed: string
  tokensUsed: number | null
  elapsedSeconds: number
  retryCount: number
  quality: QualityMetrics | null
}

const BACKEND_URL =
  (import.meta.env.VITE_STAGE_AI_BACKEND as string | undefined) ?? ''

export function useImageEdit() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ImageEditResult | null>(null)

  const submit = async (params: ImageEditParams): Promise<ImageEditResult | null> => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const resp = await fetch(`${BACKEND_URL}/api/image-edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scene_image_base64: params.sceneImageBase64,
          design_image_base64: params.designImageBase64,
          corners: params.corners,
          model: params.model ?? 'auto',
          screen_type: params.screenType ?? 'led_wall',
          extra_prompt: params.extraPrompt,
          quality_threshold: params.qualityThreshold ?? 7.5,
        }),
      })

      type RawQ = {
        resolution_ok: boolean
        text_clarity_score: number
        preservation_score: number
        overall_score: number
        warnings: string[]
      }
      let data: {
        success: boolean
        result_image_base64?: string
        error?: string
        model_used: string
        tokens_used?: number | null
        elapsed_seconds: number
        retry_count?: number
        quality?: RawQ | null
      }
      try {
        data = await resp.json()
      } catch {
        throw new Error(`Non-JSON response from backend (HTTP ${resp.status})`)
      }

      if (!data.success || !data.result_image_base64) {
        throw new Error(data.error ?? `Backend returned success=false (HTTP ${resp.status})`)
      }

      const success: ImageEditResult = {
        base64: data.result_image_base64,
        modelUsed: data.model_used,
        tokensUsed: data.tokens_used ?? null,
        elapsedSeconds: data.elapsed_seconds,
        retryCount: data.retry_count ?? 0,
        quality: data.quality
          ? {
              resolutionOk: data.quality.resolution_ok,
              textClarityScore: data.quality.text_clarity_score,
              preservationScore: data.quality.preservation_score,
              overallScore: data.quality.overall_score,
              warnings: data.quality.warnings ?? [],
            }
          : null,
      }
      setResult(success)
      return success
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError(msg)
      return null
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setError(null)
    setResult(null)
  }

  return { loading, error, result, submit, reset }
}
