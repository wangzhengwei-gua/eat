# 🍽️ What2Eat · 今天吃什么？

一个炫酷的 **3D 随机选餐器** —— 让「选择困难症」交给 3D 命运转盘。

支持 **早餐 / 午餐 / 晚餐** 三个时段，每个时段配有专属食物库。点击「开始抽取」，3D 圆环上的食物卡片高速旋转 → 减速 → 停在随机结果上。

![tech](https://img.shields.io/badge/Vite-5.x-646CFF) ![tech](https://img.shields.io/badge/Three.js-0.161-000000)

## ✨ 特性

- 🎰 **3D 圆环轮盘**：食物卡片在圆环上排列，绕 Y 轴旋转抽取
- 🎨 **CanvasTexture 卡片**：每张卡片实时绘制 emoji + 名称 + 渐变发光描边
- ✨ **赛博朋克氛围**：粒子背景 + 网格地面 + 多色点光源 + 霓虹玻璃拟态 UI
- 🎯 **缓动动画**：`easeOutCubic` 控制 5~7 圈旋转后精准停在结果上
- 📱 **响应式适配**：桌面 / 移动端均可使用
- ⌨️ **空格快捷键**：键盘 `Space` 快速抽取

## 🚀 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器 (默认 http://localhost:5173)
npm run dev
```

## 📦 构建生产版本

```bash
npm run build      # 产物输出到 dist/
npm run preview    # 本地预览构建产物
```

## 🌐 部署到 GitHub Pages

### 方式一：手动部署（最简单）

1. 把代码推送到 GitHub 仓库
2. 本地执行 `npm run build`，生成 `dist/` 目录
3. 把 `dist/` 内容推送到仓库的 `gh-pages` 分支：

```bash
npm run build
npx gh-pages -d dist
```

4. 在 GitHub 仓库 **Settings → Pages** 中，将 Source 设置为 `gh-pages` 分支 `/ (root)`
5. 等待几分钟，访问 `https://<你的用户名>.github.io/<仓库名>/`

> `vite.config.js` 中已配置 `base: './'`，使用相对路径，部署到子路径下也能正常加载资源。

### 方式二：GitHub Actions 自动部署

在仓库 `.github/workflows/deploy.yml` 添加：

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
    steps:
      - uses: actions/deploy-pages@v4
```

然后在 **Settings → Pages → Source** 选择 **GitHub Actions**。

## 🍜 自定义食物

编辑 `src/data.js`，修改 `MEALS` 中各时段的 `foods` 数组即可：

```js
{
  breakfast: {
    label: '早餐',
    foods: [
      { name: '豆浆油条', emoji: '🥟' },
      // 添加更多...
    ]
  }
}
```

## 🛠️ 技术栈

- **Vite** — 构建工具 / 开发服务器
- **Three.js** — 3D 渲染（圆环、粒子、光照、纹理）
- **原生 CSS** — 霓虹玻璃拟态 UI

## 📁 项目结构

```
eat/
├── index.html          # 入口 HTML
├── vite.config.js      # Vite 配置 (base: './')
├── package.json
└── src/
    ├── main.js         # 主逻辑 / 事件绑定
    ├── scene.js        # Three.js 3D 场景
    ├── data.js         # 食物数据 + 卡片配色
    └── style.css       # 样式
```

## License

MIT
