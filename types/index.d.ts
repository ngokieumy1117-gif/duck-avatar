export type Mood = 'idle' | 'thinking' | 'working' | 'done' | 'error'
export type Who = 'duck' | 'monkey'

declare module 'claude-code' {
  interface PluginState {
    'duck-avatar': { mood: Mood; who: Who; tick: number }
  }
}
