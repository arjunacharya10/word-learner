export interface Word {
  word: string
  pos: string | null
  defs: string[]
  source: 'bundled' | 'api' | 'manual'
}
