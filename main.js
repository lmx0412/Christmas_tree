// 全局变量
let scene, camera, renderer, composer;
let particleSystem, stateMachine, gestureDetector;
let christmasTree;
let clock;

/**
 * 初始化整个应用
 */
async function init() {
  try {
    // 初始化Three.js场景
    initThreeJS();
    
    // 初始化圣诞树和粒子系统
    initChristmasTree();
    
    // 初始化手势检测
    await initGestureDetection();
    
    // 初始化状态机
    initStateMachine();
    
    // 隐藏加载提示
    hideLoading();
    
    // 启动动画循环
    clock = new THREE.Clock();
    animate();
    
  } catch (error) {
    console.error('Initialization failed:', error);
    showError('初始化失败：' + error.message);
  }
}

/**
 * 初始化Three.js场景、相机、渲染器
 */
function initThreeJS() {
  // 创建场景
  scene = new THREE.Scene();
  scene.background = new THREE.Color(CONFIG.scene.backgroundColor);
  
  // 创建相机
  camera = new THREE.PerspectiveCamera(
    CONFIG.scene.cameraFOV,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.z = CONFIG.scene.cameraDistance;
  
  // 创建渲染器（简化版本，不使用后处理）
  try {
    renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: false
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);
  } catch (error) {
    console.error('WebGL renderer error:', error);
    throw new Error('WebGL初始化失败: ' + error.message);
  }
  
  // 添加场景光源（为五角星提供立体光照效果）
  // 环境光：基础照明，避免全黑区域
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);
  
  // 方向光：主光源，产生阴影和高光
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 8, 3);  // 右上前方
  scene.add(directionalLight);
  
  // 点光源：辅助光，增强立体感
  const pointLight = new THREE.PointLight(0xffd700, 0.5);  // 金色光
  pointLight.position.set(0, 3, 2);  // 树顶附近
  scene.add(pointLight);
  
  // 暂时不使用后处理，先让基础功能工作
  // initPostProcessing();
}

/**
 * 设置Bloom后处理效果
 */
function initPostProcessing() {
  composer = new THREE.EffectComposer(renderer);
  
  const renderPass = new THREE.RenderPass(scene, camera);
  composer.addPass(renderPass);
  
  const bloomPass = new THREE.UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    CONFIG.bloom.strength,
    CONFIG.bloom.radius,
    CONFIG.bloom.threshold
  );
  composer.addPass(bloomPass);
}

/**
 * 创建圣诞树和粒子系统
 */
function initChristmasTree() {
  christmasTree = new ChristmasTree(CONFIG.tree);
  particleSystem = new ParticleSystem(christmasTree, CONFIG);
  
  const points = particleSystem.createPoints();
  scene.add(points);
  
  // 创建并添加五角星Mesh
  const starMesh = christmasTree.createStarMesh();
  scene.add(starMesh);
  
  // 保存引用供粒子系统使用
  particleSystem.starMesh = starMesh;
}

/**
 * 初始化手势检测
 */
async function initGestureDetection() {
  gestureDetector = new GestureDetector(
    CONFIG.mediapipe,
    onGestureChange
  );
  
  await gestureDetector.init();
  
  const videoElement = document.getElementById('input-video');
  await gestureDetector.startCamera(videoElement);
}

/**
 * 初始化状态机
 */
function initStateMachine() {
  stateMachine = new StateMachine(onStateChange);
}

/**
 * 手势变化回调
 */
function onGestureChange(gesture, handPosition) {
  stateMachine.handleGesture(gesture);
  
  // 存储手部位置供动画循环使用
  window.lastHandPosition = handPosition;
}

/**
 * 状态变化回调
 */
function onStateChange(newState, oldState) {
  // 状态变化时的回调（预留）
}

/**
 * 主动画循环
 */
function animate() {
  requestAnimationFrame(animate);
  
  const deltaTime = clock.getDelta();
  
  // 更新状态机
  const stateInfo = stateMachine.update(deltaTime);
  
  // 更新粒子系统
  const handPosition = window.lastHandPosition || { x: 0.5, y: 0.5 };
  particleSystem.updateState(stateInfo, handPosition);
  
  // 渲染（暂时使用基础渲染器）
  renderer.render(scene, camera);
}

/**
 * 窗口大小变化处理
 */
function onWindowResize() {
  if (!camera || !renderer) return;
  
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

/**
 * 显示错误信息
 */
function showError(message) {
  const errorElement = document.getElementById('error-message');
  errorElement.textContent = message;
  errorElement.style.display = 'block';
  
  // 隐藏加载提示
  hideLoading();
}

/**
 * 隐藏加载提示
 */
function hideLoading() {
  const loadingElement = document.getElementById('loading');
  if (loadingElement) {
    // 延迟2.5秒后隐藏（等待手势识别初始化）
    setTimeout(() => {
      loadingElement.classList.add('hidden');
    }, 2500);
    
    // 更新加载提示文字
    loadingElement.innerHTML = '<p>⏱️ 手势识别准备中...</p><p class="hint">请先移开您的手</p>';
  }
}

/**
 * 隐藏使用说明
 */
function hideInstructions() {
  const instructionsElement = document.getElementById('instructions');
  if (instructionsElement) {
    instructionsElement.classList.add('hidden');
  }
}

// 事件监听器
window.addEventListener('load', async () => {
  try {
    await init();
  } catch (error) {
    console.error('Initialization failed:', error);
    
    // 根据错误类型显示友好提示
    if (error.name === 'NotAllowedError') {
      showError('需要摄像头权限才能使用手势控制，请在浏览器设置中允许。');
    } else if (error.name === 'NotFoundError') {
      showError('未检测到摄像头设备，请连接摄像头后重试。');
    } else {
      showError('初始化失败，请检查摄像头权限和浏览器兼容性。错误：' + error.message);
    }
  }
});

window.addEventListener('resize', onWindowResize);

// 使用说明按钮事件
document.addEventListener('DOMContentLoaded', () => {
  const hideButton = document.getElementById('hide-instructions');
  if (hideButton) {
    hideButton.addEventListener('click', hideInstructions);
  }
});

