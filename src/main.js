import './style.css'
import { MEALS } from './data.js'
import { WheelScene } from './scene.js'

let currentMeal = 'breakfast'
let scene

const tabs = document.querySelectorAll('.tab')
const btnSpin = document.getElementById('btn-spin')
const btnAgain = document.getElementById('btn-again')
const btnClose = document.getElementById('btn-close')
const overlay = document.getElementById('result-overlay')
const resultEmoji = document.getElementById('result-emoji')
const resultName = document.getElementById('result-name')

function init() {
  scene = new WheelScene(
    document.getElementById('canvas-wrap'),
    (food) => showResult(food)
  )
  loadMeal(currentMeal)
}

function loadMeal(mealKey) {
  currentMeal = mealKey
  const foods = MEALS[mealKey].foods
  scene.setFoods(foods)
}

function showResult(food) {
  resultEmoji.textContent = food.emoji
  resultName.textContent = food.name
  overlay.classList.add('show')
  btnSpin.disabled = false
}

function closeResult() {
  overlay.classList.remove('show')
}

function spin() {
  if (btnSpin.disabled) return
  overlay.classList.remove('show')
  btnSpin.disabled = true
  scene.spin()
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    if (tab.classList.contains('active') || btnSpin.disabled) return
    tabs.forEach((t) => t.classList.remove('active'))
    tab.classList.add('active')
    overlay.classList.remove('show')
    loadMeal(tab.dataset.meal)
  })
})

btnSpin.addEventListener('click', spin)
btnAgain.addEventListener('click', spin)
btnClose.addEventListener('click', closeResult)

// 点击遮罩空白处关闭结果弹窗（点击卡片本身不关闭）
overlay.addEventListener('click', (e) => {
  if (e.target === overlay) closeResult()
})

// 键盘：空格抽取，Esc 关闭弹窗
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault()
    spin()
  } else if (e.code === 'Escape' && overlay.classList.contains('show')) {
    closeResult()
  }
})

init()
