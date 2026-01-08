# 🎄 Interactive Christmas Tree

一个基于 WebGL 的交互式 3D 圣诞树，通过摄像头手势识别实现实时交互。

![Christmas Tree Demo](https://img.shields.io/badge/status-active-success)
![WebGL](https://img.shields.io/badge/WebGL-supported-blue)
![Three.js](https://img.shields.io/badge/Three.js-r128-orange)

## ✨ 特性

- 🌟 **3D 粒子系统**：4500+ 个发光粒子组成的圣诞树
- 💎 **真实光照**：Phong 光照模型，实现球体质感和金属高光
- 🎆 **螺旋光带**：100 个珍珠白光球环绕树体，形成优雅光带
- ⭐ **立体五角星**：树顶 3D 五角星，带金属质感
- 🤚 **手势识别**：基于 MediaPipe Hands 的实时手势检测
- 🔄 **流畅动画**：状态机驱动的粒子动画系统

## 🎮 交互方式

| 手势 | 效果 |
|------|------|
| 💪 **握拳** | 圣诞树绕 Y 轴旋转，跟随手的左右移动 |
| ✋ **张开手** | 粒子炸开，散布整个屏幕 |
| 👆 **炸开状态移动手** | 粒子群整体跟随手部移动 |
| 💪 **再次握拳** | 粒子重组，恢复圣诞树形态 |

## 🚀 快速开始

### 前置要求

- 现代浏览器（Chrome 90+, Safari 14+, Firefox 88+）
- 支持 WebGL 2.0
- 摄像头（用于手势识别）
- 本地服务器（推荐）或 HTTPS 环境

### 运行方法

#### 方法 1：使用 Python 本地服务器

```bash
# Python 3
python3 -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

然后访问：`http://localhost:8000`

#### 方法 2：使用 Node.js 本地服务器

```bash
# 安装 http-server（全局）
npm install -g http-server

# 运行
http-server -p 8000
```

#### 方法 3：使用 VS Code Live Server

1. 安装 "Live Server" 扩展
2. 右键 `index.html` → "Open with Live Server"

### 首次使用

1. 打开页面后，浏览器会请求摄像头权限，请**允许**
2. 等待 2 秒初始化时间（避免误触发）
3. 将手伸到摄像头前，开始互动！

## 🏗️ 技术架构

### 核心技术栈

- **Three.js r128**：WebGL 3D 渲染引擎
- **MediaPipe Hands**：Google 手势识别库
- **Vanilla JavaScript**：无框架依赖

### 模块化设计

```
Christmas_tree/
├── index.html              # 主页面
├── styles.css              # 样式文件
├── config.js               # 配置参数（颜色、数量、阈值等）
├── main.js                 # 主程序入口和初始化
├── christmasTree.js        # 圣诞树几何生成
├── particleSystem.js       # 粒子系统和 Shader
├── gestureDetector.js      # 手势识别逻辑
└── stateMachine.js         # 状态机管理
```

### 关键技术实现

#### 1. 粒子系统 Shader

使用自定义 ShaderMaterial 实现：
- **3D 球面法线计算**：将 2D Point Sprite 模拟为 3D 球体
- **Phong 光照模型**：环境光 + 漫反射 + 镜面高光
- **自发光效果**：30% 自发光 + 边缘透明，产生发光感

#### 2. 手势识别算法

基于 MediaPipe 21 个手部关键点：
- **距离判定**：计算指尖到手掌中心的欧氏距离
- **简化算法**：仅使用距离阈值，无角度依赖
- **平滑处理**：避免识别抖动

#### 3. 状态机设计

五状态系统：
```
TREE → ROTATING → EXPLODING → EXPLODED → REFORMING → TREE
```

每个状态对应不同的粒子行为和动画过渡。

## ⚙️ 配置参数

所有可调参数位于 `config.js`：

| 参数类别 | 关键参数 | 说明 |
|---------|---------|------|
| **几何** | `pointCount` | 点阵数量（默认 4500） |
| | `spiralLights.count` | 螺旋光球数量（默认 100） |
| **颜色** | `colors.main` | 主色调（暖白色） |
| | `colors.accent` | 点缀色（紫红色） |
| | `colors.mainWeight` | 主色占比（默认 50%） |
| **手势** | `fistThreshold` | 握拳判定阈值（默认 0.38） |
| | `openThreshold` | 张开判定阈值（默认 0.48） |

## 🎨 视觉效果优化历程

1. **初版**：基础点阵 + 简单渐变
2. **珠光版**：彩虹边缘 + 高光效果（但像白雾）
3. **实体版**：Phong 光照 + 硬边界（实体感强但不够亮）
4. **最终版**：提亮 80% + 自发光 + 轻微透明（璀璨发光）

## 🐛 故障排除

### 问题：摄像头无法启动

**解决方法：**
1. 检查浏览器摄像头权限设置
2. 确保使用 HTTPS 或 localhost
3. 尝试刷新页面重新授权

### 问题：WebGL 初始化失败

**解决方法：**
1. 打开 `webgl-test.html` 诊断 WebGL 支持情况
2. 启用浏览器硬件加速：
   - **Chrome**: `chrome://settings` → 高级 → 系统 → 硬件加速
   - **Safari**: 偏好设置 → 高级 → 显示开发菜单 → WebGL
3. 更新显卡驱动程序

### 问题：手势识别不准确

**解决方法：**
1. 确保光线充足
2. 手部保持在摄像头中央
3. 调整 `config.js` 中的 `fistThreshold` 和 `openThreshold` 参数
4. 查看浏览器控制台的距离值日志（调试模式）

## 📊 性能指标

- **粒子数量**：4620 个（4500 点阵 + 120 螺旋球）
- **目标帧率**：60 FPS
- **实际帧率**：55-60 FPS（现代 GPU）
- **内存占用**：~50-80 MB
- **手势延迟**：< 100ms

## 🎯 未来改进方向

- [ ] 添加音效系统（炸开、重组音效）
- [ ] 支持多种圣诞树形状模板
- [ ] 音乐可视化（粒子随音乐跳动）
- [ ] 截图分享功能
- [ ] 更多手势识别（比心、点赞等）
- [ ] 移动端触摸支持

## 📝 开发日志

- **2025-12-19**: 初始版本完成，实现基础交互
- **2025-12-19**: 优化视觉效果，实现 Phong 光照
- **2025-12-19**: 大幅提亮，增加发光效果，最终调优

## 👤 作者

liumengxuan

## 📄 许可证

MIT License - 自由使用、修改和分发

---

⭐ 如果这个项目对你有帮助，欢迎 Star！

🎄 祝你圣诞快乐！Merry Christmas! 🎅

