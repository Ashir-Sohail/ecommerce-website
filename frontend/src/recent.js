import { read, write } from './storage'

export const recentIds = () => read('recent', [])
export const rememberProduct = (id) => write('recent', [id, ...recentIds().filter((other) => other !== id)].slice(0, 8))
