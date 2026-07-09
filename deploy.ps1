# ========================================
# What2Eat · 一键部署脚本
# 用法：在项目根目录运行
#   powershell -ExecutionPolicy Bypass -File deploy.ps1
# 或带提交信息：
#   powershell -ExecutionPolicy Bypass -File deploy.ps1 -msg "添加新功能"
# ========================================

param(
    [string]$msg = "更新代码"
)

$ErrorActionPreference = "Continue"
$project = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $project

# ---------- 工具函数：带 kkgithub 镜像回退的推送 ----------
function Invoke-GithubPush {
    param([string]$RefSpec)

    $out = git push github $RefSpec 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  推送成功（直连 GitHub）" -ForegroundColor Green
        return $true
    }

    if ($out -match "timed out|Failed to connect|Could not resolve|Connection refused|SSL|Connection timed") {
        Write-Host "  直连失败（网络），切换 kkgithub 镜像重试..." -ForegroundColor Yellow

        git config --local url."https://kkgithub.com/".insteadOf "https://github.com/"

        # 复制凭据：github.com -> kkgithub.com
        $credFile = Join-Path $env:USERPROFILE ".git-credentials"
        $addedCred = $false
        if (Test-Path $credFile) {
            $lines = Get-Content $credFile -Encoding ascii
            $ghLine  = $lines | Where-Object { $_ -match "@github.com" }   | Select-Object -First 1
            $kkExist = $lines | Where-Object { $_ -match "@kkgithub.com" }
            if ($ghLine -and -not $kkExist) {
                $auth = $ghLine -replace "https://", "" -replace "@github.com.*", ""
                Add-Content $credFile "https://${auth}@kkgithub.com" -Encoding ascii
                $addedCred = $true
            }
        }

        git push github $RefSpec 2>&1 | Out-Host
        $ok = $LASTEXITCODE -eq 0

        git config --local --unset url."https://kkgithub.com/".insteadOf 2>$null
        if ($addedCred -and (Test-Path $credFile)) {
            $lines = Get-Content $credFile -Encoding ascii
            $lines | Where-Object { $_ -notmatch "@kkgithub.com" } | Set-Content $credFile -Encoding ascii
        }

        if ($ok) { Write-Host "  推送成功（kkgithub 镜像）" -ForegroundColor Green }
        else      { Write-Host "  镜像推送也失败，请检查网络或凭据" -ForegroundColor Red }
        return $ok
    }

    Write-Host "  推送失败（非网络原因），可能需要先 git pull --rebase" -ForegroundColor Red
    return $false
}

# ---------- 开场 ----------
Write-Host "================================" -ForegroundColor Cyan
Write-Host "  What2Eat · 部署脚本" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan

# 检查远程
$remote = git remote get-url github 2>$null
if (-not $remote) {
    Write-Host "`n未配置 github 远程仓库，请先执行：" -ForegroundColor Red
    Write-Host "  git remote add github https://github.com/wangzhengwei-gua/eat.git" -ForegroundColor Yellow
    Write-Host "并确保已在 GitHub 创建名为 eat 的空仓库。" -ForegroundColor Yellow
    exit 1
}
Write-Host "远程仓库：$remote" -ForegroundColor DarkGray

# 1. 构建
Write-Host "`n[1/4] 构建生产版本..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "构建失败，已中止" -ForegroundColor Red
    exit 1
}
Write-Host "  构建完成" -ForegroundColor Green

# 2. 提交源码
Write-Host "`n[2/4] 提交源码到 main 分支..." -ForegroundColor Yellow
git add -A
git status --short
$commitOut = git commit -m $msg --quiet 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "  源码已提交" -ForegroundColor Green
} else {
    Write-Host "  无源码变更（或已是最新）" -ForegroundColor DarkGray
}

# 3. 推送源码
Write-Host "`n[3/4] 推送源码..." -ForegroundColor Yellow
Invoke-GithubPush "main"

# 4. 部署 dist 到 gh-pages 分支
Write-Host "`n[4/4] 部署构建产物到 gh-pages 分支..." -ForegroundColor Yellow
$deployOk = $true
npx --yes gh-pages -d dist -m "deploy: $msg" --remote github 2>&1 | Out-Host
if ($LASTEXITCODE -ne 0) {
    $deployOk = $false
    Write-Host "  直连失败，切换 kkgithub 镜像重试..." -ForegroundColor Yellow
    git config --local url."https://kkgithub.com/".insteadOf "https://github.com/"
    # 复制凭据
    $credFile = Join-Path $env:USERPROFILE ".git-credentials"
    $addedCred = $false
    if (Test-Path $credFile) {
        $lines = Get-Content $credFile -Encoding ascii
        $ghLine  = $lines | Where-Object { $_ -match "@github.com" }   | Select-Object -First 1
        $kkExist = $lines | Where-Object { $_ -match "@kkgithub.com" }
        if ($ghLine -and -not $kkExist) {
            $auth = $ghLine -replace "https://", "" -replace "@github.com.*", ""
            Add-Content $credFile "https://${auth}@kkgithub.com" -Encoding ascii
            $addedCred = $true
        }
    }
    npx --yes gh-pages -d dist -m "deploy: $msg" --remote github 2>&1 | Out-Host
    $deployOk = $LASTEXITCODE -eq 0
    git config --local --unset url."https://kkgithub.com/".insteadOf 2>$null
    if ($addedCred -and (Test-Path $credFile)) {
        $lines = Get-Content $credFile -Encoding ascii
        $lines | Where-Object { $_ -notmatch "@kkgithub.com" } | Set-Content $credFile -Encoding ascii
    }
}

# 收尾
Write-Host "`n================================" -ForegroundColor Cyan
if ($deployOk) {
    Write-Host "  部署完成！" -ForegroundColor Green
    Write-Host "================================" -ForegroundColor Cyan
    Write-Host "GitHub Pages 地址（1-2 分钟后生效）：" -ForegroundColor White
    Write-Host "  https://wangzhengwei-gua.github.io/eat/" -ForegroundColor Cyan
    Write-Host "`n首次部署后请到仓库 Settings -> Pages -> Source 选择 gh-pages 分支" -ForegroundColor Yellow
} else {
    Write-Host "  部署失败，请检查上方日志" -ForegroundColor Red
    Write-Host "================================" -ForegroundColor Cyan
}
