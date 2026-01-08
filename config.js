const CONFIG = {
  // 圣诞树几何参数
  tree: {
    pointCount: 4500,              // 点阵数量（翻倍，更密集）
    height: 3,                     // 树高度（Three.js单位）
    baseRadius: 1.5,               // 底部半径
    layers: 15,                    // 分层数量
    randomOffset: 0.03,            // 随机偏移幅度（0-1）
  },
  
  // 螺旋光球参数
  spiralLights: {
    count: 100,                    // 光球数量（翻倍，形成光带）
    spiralTurns: 4,                // 螺旋圈数
    sphereSize: 0.16,              // 光球尺寸（点阵的3倍大）
    radiusOffset: 0.15,            // 相对树体的径向偏移（贴近主干）
  },
  
  // 五角星参数
  star: {
    size: 0.15,                    // 五角星大小
    thickness: 0.06,               // 厚度
    position: 0.20,                // 相对树顶的高度
  },
  
  // 颜色配置
  colors: {
    main: 0xFFF8DC,                // 主色：暖白色
    accent: 0xDC5B8C,              // 点缀色：温暖紫红色
    mainWeight: 0.5,               // 主色比例（50%白色，50%紫红色）
    spiralLight: 0xFFF5F0,         // 螺旋光球颜色：珍珠乳白色
    star: 0xFFFF00,                // 五角星颜色：黄色
    emissiveIntensity: 2.0,        // 自发光强度
    spiralEmissive: 2.7,           // 螺旋光球自发光强度（降低，减少过度发光）
  },
  
  // 粒子动画参数
  animation: {
    explodeSpeed: 3.0,             // 炸开速度
    explodeDuration: 0.4,          // 炸开动画时长（秒）
    reformDuration: 0.6,           // 重组动画时长（秒）
    rotationSpeed: 0.5,            // 旋转基础速度
  },
  
  // 手势识别参数
  gesture: {
    fistThreshold: 0.15,           // 握拳判定阈值（归一化距离）
    openThreshold: 0.45,           // 张开判定阈值
    fingerBendAngle: 90,           // 手指弯曲角度阈值（度）
    smoothingFrames: 3,            // 平滑帧数
  },
  
  // 场景参数
  scene: {
    backgroundColor: 0x0a0a0a,     // 背景色：近黑
    cameraDistance: 5,             // 相机距离
    cameraFOV: 50,                 // 视场角
  },
  
  // Bloom后处理参数
  bloom: {
    strength: 1.8,                 // 辉光强度
    radius: 0.5,                   // 辉光半径
    threshold: 0.1,                // 辉光阈值
  },
  
  // MediaPipe配置
  mediapipe: {
    maxNumHands: 1,                // 最多检测手数
    modelComplexity: 1,            // 模型复杂度 (0/1)
    minDetectionConfidence: 0.7,   // 检测置信度
    minTrackingConfidence: 0.5,    // 追踪置信度
  },
};

