// 沙盘的可变场景状态（不经过 React 渲染，useFrame 每帧读取）
export const sceneState = {
  /** 时段：0 白天 → 0.5 黄昏 → 1 夜晚（由页面滚动驱动） */
  t: 0,
  /** 用户缩放倍数（捏合 / ctrl+滚轮 / 按钮），1 为默认，越小越近 */
  zoom: 1,
  /** 进入动画开始时间（performance.now），-1 表示不播放 */
  introAt: -1,
  /** 复位请求计数（按钮触发） */
  reset: 0,
}
export const ZOOM_MIN = 0.55
export const ZOOM_MAX = 1.45
export function setZoom(z: number) {
  sceneState.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z))
}
