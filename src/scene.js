import * as THREE from 'three'
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import { CARD_PALETTES } from './data.js'

/**
 * 3D 食物轮盘场景
 * - 食物卡片排成圆环，绕 Y 轴旋转
 * - 抽取时高速旋转 + 缓动减速，停在随机卡片上
 * - 卡片内容（emoji + 文字）用 CSS2DRenderer 叠加，清晰锐利
 */
export class WheelScene {
  constructor(container, onSelect) {
    this.container = container
    this.onSelect = onSelect
    this.cards = []
    this.cssLabels = []
    this.foods = []
    this.group = new THREE.Group()
    this.spinning = false
    this.targetIndex = 0
    this.startAngle = 0
    this.endAngle = 0
    this.spinStart = 0
    this.spinDuration = 3200

    this._init()
    this._bindResize()
    this._loop()
  }

  _init() {
    const { clientWidth: w, clientHeight: h } = this.container

    // 场景
    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(0x0a0118, 0.045)

    // 相机
    this.camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 100)
    this.camera.position.set(0, 3.2, 13)
    this.camera.lookAt(0, 0.3, 0)

    // WebGL 渲染器
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    })
    this.renderer.setSize(w, h)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.domElement.style.position = 'absolute'
    this.renderer.domElement.style.top = '0'
    this.renderer.domElement.style.left = '0'
    this.container.appendChild(this.renderer.domElement)

    // CSS2D 渲染器 — 叠加清晰的 HTML emoji/文字标签
    this.css2dRenderer = new CSS2DRenderer()
    this.css2dRenderer.setSize(w, h)
    this.css2dRenderer.domElement.style.position = 'absolute'
    this.css2dRenderer.domElement.style.top = '0'
    this.css2dRenderer.domElement.style.left = '0'
    this.css2dRenderer.domElement.style.width = '100%'
    this.css2dRenderer.domElement.style.height = '100%'
    this.css2dRenderer.domElement.style.pointerEvents = 'none'
    this.container.appendChild(this.css2dRenderer.domElement)

    // 光照
    this.scene.add(new THREE.AmbientLight(0x8866ff, 0.55))
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8)
    keyLight.position.set(6, 10, 8)
    this.scene.add(keyLight)
    const pinkLight = new THREE.PointLight(0xff5f9e, 2.2, 30)
    pinkLight.position.set(-7, 4, 4)
    this.scene.add(pinkLight)
    const cyanLight = new THREE.PointLight(0x00d4ff, 2.0, 30)
    cyanLight.position.set(7, 4, 4)
    this.scene.add(cyanLight)
    this.scene.add(this.group)

    // 地面网格
    this._createGround()
    // 粒子背景
    this._createParticles()
    // 指针（标记正前方）
    this._createPointer()
  }

  _createGround() {
    const grid = new THREE.GridHelper(60, 60, 0x6633aa, 0x331155)
    grid.position.y = -3.2
    grid.material.transparent = true
    grid.material.opacity = 0.35
    this.scene.add(grid)

    const geo = new THREE.CircleGeometry(8, 64)
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1a0533,
      metalness: 0.4,
      roughness: 0.6,
      transparent: true,
      opacity: 0.6
    })
    const disc = new THREE.Mesh(geo, mat)
    disc.rotation.x = -Math.PI / 2
    disc.position.y = -3.18
    this.scene.add(disc)
  }

  _createParticles() {
    const count = 360
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const palette = [
      [1, 0.37, 0.62],
      [0, 0.83, 1],
      [0.64, 0.29, 1],
      [1, 0.72, 0]
    ]
    for (let i = 0; i < count; i++) {
      const r = 8 + Math.random() * 22
      const theta = Math.random() * Math.PI * 2
      const y = (Math.random() - 0.5) * 18
      positions[i * 3] = Math.cos(theta) * r
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = Math.sin(theta) * r
      const c = palette[(Math.random() * palette.length) | 0]
      colors[i * 3] = c[0]
      colors[i * 3 + 1] = c[1]
      colors[i * 3 + 2] = c[2]
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const mat = new THREE.PointsMaterial({
      size: 0.18,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
    this.particles = new THREE.Points(geo, mat)
    this.scene.add(this.particles)
  }

  _createPointer() {
    const geo = new THREE.ConeGeometry(0.28, 0.7, 4)
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffb800,
      emissive: 0xffb800,
      emissiveIntensity: 1.4,
      metalness: 0.3,
      roughness: 0.4
    })
    this.pointer = new THREE.Mesh(geo, mat)
    this.pointer.position.set(0, 2.1, 6.4)
    this.pointer.rotation.z = Math.PI
    this.scene.add(this.pointer)
  }

  /** 只画纯色渐变背景（不画 emoji/文字，由 CSS2D 处理） */
  _makeCardTexture(palette) {
    const S = 512
    const canvas = document.createElement('canvas')
    canvas.width = S
    canvas.height = S
    const ctx = canvas.getContext('2d')

    // 圆角背景渐变
    const grad = ctx.createLinearGradient(0, 0, S, S)
    grad.addColorStop(0, palette.from)
    grad.addColorStop(1, palette.to)
    ctx.fillStyle = grad
    this._roundRect(ctx, 0, 0, S, S, 48)
    ctx.fill()

    // 内描边发光
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.lineWidth = 8
    this._roundRect(ctx, 16, 16, S - 32, S - 32, 36)
    ctx.stroke()

    // 顶部高光
    const gloss = ctx.createLinearGradient(0, 0, 0, S * 0.5)
    gloss.addColorStop(0, 'rgba(255,255,255,0.35)')
    gloss.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gloss
    this._roundRect(ctx, 16, 16, S - 32, S * 0.5, 36)
    ctx.fill()

    const tex = new THREE.CanvasTexture(canvas)
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
    tex.needsUpdate = true
    return tex
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  /** 根据当前时段重建卡片圆环 + CSS2D 标签 */
  setFoods(foods) {
    // 清理旧卡片
    this.cards.forEach((c) => {
      this.group.remove(c)
      c.material.map?.dispose()
      c.material.dispose()
      c.geometry.dispose()
    })
    this.cards = []

    // 清理旧 CSS2D 标签
    this.cssLabels.forEach((l) => {
      this.group.remove(l)
      if (l.element.parentNode) l.element.parentNode.removeChild(l.element)
    })
    this.cssLabels = []

    this.foods = foods
    const radius = 5.5
    const n = foods.length

    foods.forEach((food, i) => {
      const angle = (i / n) * Math.PI * 2
      const palette = CARD_PALETTES[i % CARD_PALETTES.length]
      const x = Math.sin(angle) * radius
      const z = Math.cos(angle) * radius

      // ---- 3D 背景卡片（纯色，无文字） ----
      const tex = this._makeCardTexture(palette)
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(palette.glow),
        emissiveIntensity: 0.35,
        emissiveMap: tex,
        metalness: 0.2,
        roughness: 0.55,
        side: THREE.DoubleSide
      })
      const geo = new THREE.PlaneGeometry(2.1, 2.1)
      const card = new THREE.Mesh(geo, mat)
      card.position.set(x, 0, z)
      card.rotation.y = angle
      this.group.add(card)
      this.cards.push(card)

      // ---- CSS2D 标签（清晰的 emoji + 文字） ----
      const div = document.createElement('div')
      div.className = 'food-label'
      div.innerHTML = `
        <div class="food-emoji">${food.emoji}</div>
        <div class="food-name">${food.name}</div>
      `
      const css2d = new CSS2DObject(div)
      // 标签位置与卡片中心对齐，略微抬升
      css2d.position.set(x, 0.05, z)
      this.group.add(css2d)
      this.cssLabels.push(css2d)
    })
    this.group.rotation.y = 0
  }

  /** 开始抽取：随机目标 + 缓动减速 */
  spin() {
    if (this.spinning || this.cards.length === 0) return
    this.spinning = true
    const n = this.cards.length
    this.targetIndex = Math.floor(Math.random() * n)

    const targetSelfAngle = (this.targetIndex / n) * Math.PI * 2
    const fullSpins = 5 + Math.floor(Math.random() * 3)
    const normalized = THREE.MathUtils.euclideanModulo(
      -targetSelfAngle,
      Math.PI * 2
    )

    this.startAngle = this.group.rotation.y
    const currentMod = THREE.MathUtils.euclideanModulo(
      this.startAngle,
      Math.PI * 2
    )
    let delta = normalized - currentMod
    if (delta <= 0) delta += Math.PI * 2
    this.endAngle =
      this.startAngle + fullSpins * Math.PI * 2 + delta
    this.spinStart = performance.now()
  }

  /** easeOutCubic 缓动 */
  _ease(t) {
    return 1 - Math.pow(1 - t, 3)
  }

  _loop = () => {
    requestAnimationFrame(this._loop)
    const now = performance.now()

    if (this.spinning) {
      const t = Math.min((now - this.spinStart) / this.spinDuration, 1)
      const e = this._ease(t)
      this.group.rotation.y =
        this.startAngle + (this.endAngle - this.startAngle) * e
      if (t >= 1) {
        this.spinning = false
        this.group.rotation.y = THREE.MathUtils.euclideanModulo(
          this.group.rotation.y,
          Math.PI * 2
        )
        const food = this.foods[this.targetIndex]
        this.onSelect?.(food, this.targetIndex)
      }
    } else {
      this.group.rotation.y += 0.0025
    }

    if (this.particles) {
      this.particles.rotation.y += 0.0008
    }
    const ct = now * 0.0005
    this.camera.position.x = Math.sin(ct) * 0.4
    this.camera.position.y = 3.2 + Math.sin(ct * 1.3) * 0.2
    this.camera.lookAt(0, 0.3, 0)

    this.renderer.render(this.scene, this.camera)
    this.css2dRenderer.render(this.scene, this.camera)
  }

  _bindResize() {
    window.addEventListener('resize', this._onResize)
  }

  _onResize = () => {
    const { clientWidth: w, clientHeight: h } = this.container
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
    this.css2dRenderer.setSize(w, h)
  }

  dispose() {
    window.removeEventListener('resize', this._onResize)
    this.cards.forEach((c) => {
      c.material.map?.dispose()
      c.material.dispose()
      c.geometry.dispose()
    })
    this.cssLabels.forEach((l) => {
      if (l.element.parentNode) l.element.parentNode.removeChild(l.element)
    })
    this.renderer.dispose()
    this.css2dRenderer.dispose()
    this.container.innerHTML = ''
  }
}
