// 读取服务器上的密码/配置文件 /home/zilye/pw/pwds.properties（key=value 格式）。
// 本地开发环境没有该文件，返回空对象；所有消费方按“文件不存在则跳过”处理。
import { existsSync, readFileSync } from 'node:fs'
import { logger } from './logger.js'

export const pwFile = process.env.PW_FILE || '/home/zilye/pw/pwds.properties'

let cached = null

export function readPwFile() {
  if (cached) {
    return cached
  }
  cached = {}
  if (!existsSync(pwFile)) {
    logger.info(`未找到密码文件 ${pwFile}（本地开发环境属正常，跳过从文件读取配置）`)
    return cached
  }
  try {
    const text = readFileSync(pwFile, 'utf8')
    for (const rawLine of text.split(/\r?\n/)) {
      const match = rawLine.match(/^\s*([A-Za-z0-9_.-]+)\s*=\s*(.*?)\s*$/)
      if (match) {
        cached[match[1]] = match[2]
      }
    }
    logger.info(`已从密码文件 ${pwFile} 读取 ${Object.keys(cached).length} 个键`)
  } catch (err) {
    logger.warn(`读取密码文件失败: ${pwFile}`, err)
  }
  return cached
}
