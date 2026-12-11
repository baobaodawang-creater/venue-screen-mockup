import type { MaterialParams, MaterialType } from '@/store/types'

export interface TemplateObject {
  type: MaterialType
  params?: Partial<MaterialParams>
  position: [number, number, number]
  rotation?: [number, number, number]
}

export interface SceneTemplate {
  id: string
  name: string
  description: string
  preview: string
  objects: TemplateObject[]
}

export const SCENE_TEMPLATES: SceneTemplate[] = [
  {
    id: 'gov-meeting',
    name: '政府会议',
    description: '10x8m 会议厅, 主舞台 + 背屏',
    preview: '🏛️',
    objects: [
      { type: 'stageBase', params: { width: 8, depth: 3, height: 0.4 }, position: [0, 0, 0] },
      { type: 'ledPanel', params: { cols: 10, rows: 5, pitch: 'P3' }, position: [0, 2.5, -2] },
      { type: 'truss400', params: { length: 10 }, position: [0, 5, -1.5] },
      {
        type: 'truss400',
        params: { length: 5 },
        position: [-5, 2.5, -1.5],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        type: 'truss400',
        params: { length: 5 },
        position: [5, 2.5, -1.5],
        rotation: [0, 0, Math.PI / 2],
      },
    ],
  },
  {
    id: 'corporate-annual',
    name: '企业年会',
    description: '主舞台 + 主背屏 + 双侧屏 + 门架桁架',
    preview: '🎉',
    objects: [
      { type: 'stageBase', params: { width: 10, depth: 4, height: 0.6 }, position: [0, 0, 0] },
      {
        type: 'ledPanel',
        params: { cols: 12, rows: 6, pitch: 'P3' },
        position: [0, 3, -2.5],
      },
      {
        type: 'ledPanel',
        params: { cols: 4, rows: 6, pitch: 'P3' },
        position: [-6.5, 3, -1.2],
        rotation: [0, Math.PI / 6, 0],
      },
      {
        type: 'ledPanel',
        params: { cols: 4, rows: 6, pitch: 'P3' },
        position: [6.5, 3, -1.2],
        rotation: [0, -Math.PI / 6, 0],
      },
      { type: 'truss400', params: { length: 14 }, position: [0, 6, 0.5] },
      { type: 'truss400', params: { length: 14 }, position: [0, 6, -2.5] },
      {
        type: 'truss400',
        params: { length: 6 },
        position: [-7, 3, 0.5],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        type: 'truss400',
        params: { length: 6 },
        position: [7, 3, 0.5],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        type: 'truss400',
        params: { length: 6 },
        position: [-7, 3, -2.5],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        type: 'truss400',
        params: { length: 6 },
        position: [7, 3, -2.5],
        rotation: [0, 0, Math.PI / 2],
      },
    ],
  },
  {
    id: 'wedding',
    name: '婚礼仪式',
    description: '弧形舞台 + 氛围背景',
    preview: '💒',
    objects: [
      { type: 'stageBase', params: { width: 6, depth: 4, height: 0.3 }, position: [0, 0, 0] },
      { type: 'ledPanel', params: { cols: 8, rows: 4, pitch: 'P4' }, position: [0, 2.3, -2] },
      { type: 'truss400', params: { length: 10 }, position: [0, 4.5, -1] },
      {
        type: 'truss400',
        params: { length: 4 },
        position: [-5, 2.3, -1],
        rotation: [0, 0, Math.PI / 2],
      },
      {
        type: 'truss400',
        params: { length: 4 },
        position: [5, 2.3, -1],
        rotation: [0, 0, Math.PI / 2],
      },
    ],
  },
]
