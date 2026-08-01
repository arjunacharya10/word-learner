export type ViewName = 'lookup' | 'quiz' | 'heatmap'

export interface View {
  el: HTMLElement
  onShow?: () => void
  /** True while this view wants to intercept the 1-3 number-row shortcuts for its
   * own purpose (e.g. the quiz using them to select an answer mid-question). */
  capturesNumberKeys?: () => boolean
}
