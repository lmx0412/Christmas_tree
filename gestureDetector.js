class GestureDetector {
  constructor(config, onGestureChange) {
    this.config = config;
    this.onGestureChange = onGestureChange;
    this.hands = null;
    this.camera = null;
    this.gestureHistory = [];
    this.currentGesture = 'unknown';
    this.currentHandPosition = { x: 0.5, y: 0.5 };
    this.isInitialized = false;  // 初始化标志
    this.initTimeout = null;      // 初始化延迟定时器
  }

  /**
   * 初始化MediaPipe Hands
   */
  async init() {
    this.hands = new Hands({
      locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    this.hands.setOptions({
      maxNumHands: this.config.maxNumHands,
      modelComplexity: this.config.modelComplexity,
      minDetectionConfidence: this.config.minDetectionConfidence,
      minTrackingConfidence: this.config.minTrackingConfidence,
    });

    this.hands.onResults((results) => {
      this._onResults(results);
    });
  }

  /**
   * 启动摄像头并开始检测
   */
  async startCamera(videoElement) {
    this.camera = new Camera(videoElement, {
      onFrame: async () => {
        await this.hands.send({ image: videoElement });
      },
      width: 640,
      height: 480
    });

    await this.camera.start();
    
    // 延迟2秒后才开始接受手势（给用户准备时间）
    this.initTimeout = setTimeout(() => {
      this.isInitialized = true;
    }, 2000);
  }

  /**
   * 处理MediaPipe返回的结果
   */
  _onResults(results) {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];
      this.processHandLandmarks(landmarks);
    }
  }

  /**
   * 处理手部关键点
   */
  processHandLandmarks(landmarks) {
    // 判定手势
    const gesture = this._calculateGesture(landmarks);
    
    // 平滑手势
    const smoothedGesture = this._smoothGesture(gesture);
    
    // 获取手部位置
    const handPosition = this._getHandPosition(landmarks);
    
    // 如果手势发生变化，触发回调
    if (smoothedGesture !== this.currentGesture) {
      this.currentGesture = smoothedGesture;
      this.currentHandPosition = handPosition;
      
      // 只有初始化完成后才触发回调
      if (this.isInitialized && this.onGestureChange) {
        this.onGestureChange(smoothedGesture, handPosition);
      }
    } else {
      // 即使手势没变，也更新位置
      this.currentHandPosition = handPosition;
      
      // 持续更新hand position供动画使用
      if (this.isInitialized && this.onGestureChange && (smoothedGesture === 'fist' || smoothedGesture === 'open')) {
        window.lastHandPosition = handPosition;
      }
    }
  }

  /**
   * 综合判定当前手势
   */
  _calculateGesture(landmarks) {
    const distance = this._getFingertipToPalmDistance(landmarks);
    const angles = this._getFingerBendAngles(landmarks);
    const avgAngle = angles.reduce((a, b) => a + b, 0) / angles.length;
    
    
    // 简化判定：主要依靠距离（大幅放宽握拳阈值）
    
    // 握拳判定：距离小于0.38（非常宽松）
    if (distance < 0.38) {
      return 'fist';
    }
    
    // 张开判定：距离大于0.48（稍微提高）
    if (distance > 0.48) {
      return 'open';
    }
    
    return 'unknown';
  }

  /**
   * 计算指尖到手掌中心的总距离
   */
  _getFingertipToPalmDistance(landmarks) {
    // 手掌中心：landmark[0](手腕)和landmark[9](中指根部)的中点
    const palmCenter = {
      x: (landmarks[0].x + landmarks[9].x) / 2,
      y: (landmarks[0].y + landmarks[9].y) / 2,
      z: (landmarks[0].z + landmarks[9].z) / 2
    };
    
    // 5个指尖：大拇指4, 食指8, 中指12, 无名指16, 小指20
    const fingertips = [4, 8, 12, 16, 20];
    
    let totalDistance = 0;
    for (const tipIndex of fingertips) {
      const tip = landmarks[tipIndex];
      const distance = Math.sqrt(
        Math.pow(tip.x - palmCenter.x, 2) +
        Math.pow(tip.y - palmCenter.y, 2) +
        Math.pow(tip.z - palmCenter.z, 2)
      );
      totalDistance += distance;
    }
    
    // 归一化（大约的归一化值）
    return totalDistance;
  }

  /**
   * 计算手指弯曲角度
   */
  _getFingerBendAngles(landmarks) {
    const angles = [];
    
    // 对每根手指计算弯曲角度
    // 食指：5-6-7-8
    angles.push(this._calculateAngle(landmarks[5], landmarks[6], landmarks[7]));
    
    // 中指：9-10-11-12
    angles.push(this._calculateAngle(landmarks[9], landmarks[10], landmarks[11]));
    
    // 无名指：13-14-15-16
    angles.push(this._calculateAngle(landmarks[13], landmarks[14], landmarks[15]));
    
    // 小指：17-18-19-20
    angles.push(this._calculateAngle(landmarks[17], landmarks[18], landmarks[19]));
    
    return angles;
  }

  /**
   * 计算三点形成的角度
   */
  _calculateAngle(point1, point2, point3) {
    // 向量 point2->point1
    const v1 = {
      x: point1.x - point2.x,
      y: point1.y - point2.y,
      z: point1.z - point2.z
    };
    
    // 向量 point2->point3
    const v2 = {
      x: point3.x - point2.x,
      y: point3.y - point2.y,
      z: point3.z - point2.z
    };
    
    // 计算向量点积
    const dotProduct = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
    
    // 计算向量长度
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);
    
    // 计算夹角（弧度）
    const cosAngle = dotProduct / (mag1 * mag2);
    const angleRad = Math.acos(Math.max(-1, Math.min(1, cosAngle)));
    
    // 转换为度
    return angleRad * (180 / Math.PI);
  }

  /**
   * 获取手部中心位置（归一化坐标）
   */
  _getHandPosition(landmarks) {
    // 使用中指根部作为手部位置
    const handCenter = landmarks[9];
    
    return {
      x: handCenter.x,
      y: handCenter.y,
      z: handCenter.z
    };
  }

  /**
   * 平滑手势识别结果，避免抖动
   */
  _smoothGesture(gesture) {
    // 添加到历史记录
    this.gestureHistory.push(gesture);
    
    // 保持队列长度
    if (this.gestureHistory.length > CONFIG.gesture.smoothingFrames) {
      this.gestureHistory.shift();
    }
    
    // 多数投票
    const gestureCounts = {};
    for (const g of this.gestureHistory) {
      gestureCounts[g] = (gestureCounts[g] || 0) + 1;
    }
    
    let maxCount = 0;
    let mostFrequentGesture = 'unknown';
    for (const [g, count] of Object.entries(gestureCounts)) {
      if (count > maxCount) {
        maxCount = count;
        mostFrequentGesture = g;
      }
    }
    
    return mostFrequentGesture;
  }
}

