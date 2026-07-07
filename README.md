# CloudBase 文生图示例

使用 [`@cloudbase/node-sdk`](https://docs.cloudbase.net/) 调用腾讯云开发（CloudBase）混元文生图模型 `HY-Image-3.0-Plus-4090-Tob-v1.0`，根据文本生成图片并自动保存到本地。

- 文档：<https://docs.cloudbase.net/ai/image-model/text-to-image>
- Node SDK 调用：<https://docs.cloudbase.net/ai/image-model/node-sdk>

## 前置条件

- 已开通[云开发环境](https://console.cloud.tencent.com/tcb)，并拥有生图资源
- Node.js 16+
- `@cloudbase/node-sdk` >= 3.18.3（`package.json` 已指定）

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.example .env
# 然后编辑 .env，填入你的环境 ID 和腾讯云密钥

# 3. 运行（可传入自定义 prompt）
npm start
# 或指定描述文本
node index.js "赛博朋克风格的未来城市夜景，霓虹灯，雨天"
```

运行成功后，图片会保存在 `output/` 目录，同时控制台会打印图片 URL（**24 小时后失效**）和改写后的 prompt。

## 环境变量

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `CLOUDBASE_ENV_ID` | 是 | 云开发环境 ID |
| `TENCENTCLOUD_SECRETID` | 本地运行必填 | 腾讯云密钥 ID，[获取地址](https://console.cloud.tencent.com/cam/capi) |
| `TENCENTCLOUD_SECRETKEY` | 本地运行必填 | 腾讯云密钥 Key |
| `IMAGE_SIZE` | 否 | 图片尺寸，默认 `1024x1024` |

> 在云函数 / 云托管中运行时，密钥由平台自动注入，无需配置 `SECRETID/SECRETKEY`。

## 生图参数说明

| 参数 | 类型 | 必选 | 说明 |
| --- | --- | --- | --- |
| `model` | string | 是 | 模型名称，固定 `HY-Image-3.0-Plus-4090-Tob-v1.0` |
| `prompt` | string | 是 | 图片描述文本，最多 500 字 |
| `size` | string | 否 | 图片尺寸，默认 `1024x1024` |
| `revise` | `{ value: boolean }` | 否 | 是否开启 prompt 改写，开启后效果更佳但耗时增加 |

### 支持的尺寸

| 尺寸 | 比例 | 说明 |
| --- | --- | --- |
| `1024x1024` | 1:1 | 正方形（默认） |
| `1280x720` | 16:9 | 横向宽屏 |
| `720x1280` | 9:16 | 纵向竖屏 |
| `1280x1280` | 1:1 | 正方形（大尺寸） |

## 部署为云函数

本示例的 `index.js` 是本地可执行脚本。若要部署为云函数，核心调用逻辑一致，入口改为：

```js
const cloudbase = require('@cloudbase/node-sdk')
const app = cloudbase.init({ env: process.env.ENV_ID })
const ai = app.ai()

exports.main = async (event) => {
  const { prompt, size = '1024x1024' } = event
  const imageModel = ai.createImageModel('hunyuan-image')
  const res = await imageModel.generateImage({
    model: 'HY-Image-3.0-Plus-4090-Tob-v1.0',
    prompt,
    size,
    revise: { value: true },
  })
  return {
    url: res.data[0].url,
    revisedPrompt: res.data[0].revised_prompt,
  }
}
```

> 生图耗时较长，建议将云函数超时时间设置为 **900 秒**。
