/**
 * CloudBase 文生图示例
 *
 * 使用 @cloudbase/node-sdk 调用混元文生图模型 HY-Image-3.0-Plus-4090-Tob-v1.0，
 * 生成图片后下载 URL 并保存到本地 output/ 目录。
 *
 * 文档参考：
 *   https://docs.cloudbase.net/ai/image-model/text-to-image
 *   https://docs.cloudbase.net/ai/image-model/node-sdk
 *
 * 凭证统一从 .env 读取（已通过 dotenv 加载），请勿将 .env 提交到公开仓库。
 *
 * 运行：
 *   node index.js "一只胖胖的橘猫坐在窗台上打盹，水彩风格，温暖色调"
 */

const fs = require('fs')
const path = require('path')
const https = require('https')
const http = require('http')
const cloudbase = require('@cloudbase/node-sdk')
require('dotenv').config()

// 凭证从 .env 读取（请勿将 .env 提交到公开仓库）
const ENV_ID = process.env.CLOUDBASE_ENV_ID
const API_KEY = process.env.CLOUDBASE_API_KEY
const SECRET_ID = process.env.TENCENTCLOUD_SECRETID
const SECRET_KEY = process.env.TENCENTCLOUD_SECRETKEY

// 命令行第一个参数作为 prompt，未提供则使用默认值
const PROMPT =
  process.argv[2] || '一只胖胖的橘猫坐在窗台上打盹，水彩风格，温暖色调'
const SIZE = process.env.IMAGE_SIZE || '1024x1024'

// 初始化 CloudBase 应用
// accessKey 优先级最高；如需改用密钥鉴权，可改为传入 secretId / secretKey
function initApp() {
  return cloudbase.init({
    env: ENV_ID,
    accessKey: API_KEY,
    // secretId: SECRET_ID,
    // secretKey: SECRET_KEY,
  })
}

// 下载图片为 Buffer
function downloadImage(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    client
      .get(url, (response) => {
        if (response.statusCode !== 200) {
          reject(new Error(`下载图片失败，HTTP ${response.statusCode}`))
          return
        }
        const chunks = []
        response.on('data', (chunk) => chunks.push(chunk))
        response.on('end', () => resolve(Buffer.concat(chunks)))
        response.on('error', reject)
      })
      .on('error', reject)
  })
}

async function main() {
  console.log('🖼  文生图任务开始')
  console.log('   环境 ID：', ENV_ID)
  console.log('   Prompt ：', PROMPT)
  console.log('   尺寸   ：', SIZE)
  console.log('   生成中，请稍候（开启 prompt 改写约需 10 秒以上）...\n')

  const app = initApp()
  const ai = app.ai()

  // 创建混元生图模型
  const imageModel = ai.createImageModel('hunyuan-image')

  // 调用文生图
  const res = await imageModel.generateImage({
    model: 'HY-Image-3.0-Plus-4090-Tob-v1.0',
    prompt: PROMPT,
    size: SIZE,
    revise: { value: true }, // 开启 prompt 改写，效果更佳
  })

  const image = res.data[0]
  console.log('✅ 生成成功')
  console.log('   图片 URL（24 小时有效）：', image.url)
  if (image.revised_prompt) {
    console.log('   改写后的 Prompt：', image.revised_prompt)
  }

  // 下载并保存到本地 output/
  const outputDir = path.join(__dirname, 'output')
  fs.mkdirSync(outputDir, { recursive: true })
  const fileName = `image-${Date.now()}.png`
  const filePath = path.join(outputDir, fileName)

  const buffer = await downloadImage(image.url)
  fs.writeFileSync(filePath, buffer)

  console.log('\n💾 已保存到本地：', filePath)
}

main().catch((err) => {
  console.error('\n❌ 生成失败：', err && err.message ? err.message : err)
  if (err && err.stack) {
    console.error(err.stack.split('\n').slice(0, 3).join('\n'))
  }
  process.exit(1)
})
