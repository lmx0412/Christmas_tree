class ParticleSystem {
  constructor(christmasTree, config) {
    this.christmasTree = christmasTree;
    this.config = config;
    this.points = null;
    this.geometry = null;
    this.originalPositions = null;
    this.explodedPositions = null;
    this.starMesh = null;
    this.starOriginalPosition = null;
    this.starExplodedPosition = null;
  }

  /**
   * 创建Three.js Points对象
   */
  createPoints() {
    // 创建几何体
    this.geometry = this.christmasTree.createTreeGeometry();
    
    // 保存位置引用
    this.originalPositions = this.christmasTree.getPointsForState('tree');
    this.explodedPositions = this.christmasTree.getPointsForState('exploded');
    
    // 创建圆形纹理（让点看起来像球形）
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    // 绘制径向渐变圆形
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    
    const texture = new THREE.CanvasTexture(canvas);
    
    // 使用ShaderMaterial支持每个点不同的大小和更好的光泽效果
    const material = new THREE.ShaderMaterial({
      uniforms: {
        pointTexture: { value: texture },
        baseSize: { value: 0.15 }  // 减小基础尺寸，配合size调整
      },
      vertexShader: `
        uniform float baseSize;
        attribute float size;
        varying vec3 vColor;
        varying float vSize;
        
        void main() {
          vColor = color;
          vSize = size;
          
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = baseSize * size * 100.0 / -mvPosition.z;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D pointTexture;
        varying vec3 vColor;
        varying float vSize;
        
        void main() {
          vec2 center = vec2(0.5);
          float dist = length(gl_PointCoord - center);
          
          // === 1. 清晰硬边界，消除雾化 ===
          if (dist > 0.5) discard;
          
          // === 2. 计算3D球面法线 ===
          // 假设点是完美球体，根据2D坐标反推3D法线
          float z = sqrt(max(0.0, 1.0 - 4.0 * dist * dist));
          vec3 normal = normalize(vec3(
            (gl_PointCoord.x - 0.5) * 2.0,
            (gl_PointCoord.y - 0.5) * 2.0,
            z
          ));
          
          // === 3. Phong光照模型（大幅提亮） ===
          vec3 lightDir = normalize(vec3(0.6, 0.8, 1.0));  // 右上前方光源
          vec3 viewDir = vec3(0.0, 0.0, 1.0);  // 视线方向（朝向屏幕外）
          
          // 环境光（提高57%，增强基础亮度）
          float ambient = 0.55;
          
          // 漫反射（提高33%，增强立体感）
          float diffuse = max(dot(normal, lightDir), 0.0);
          diffuse = diffuse * 0.8;
          
          // 镜面高光（提高60%，增强金属感）
          vec3 reflectDir = reflect(-lightDir, normal);
          float specular = pow(max(dot(viewDir, reflectDir), 0.0), 48.0);
          specular = specular * 0.8;
          
          // === 4. 螺旋球特殊处理（大幅提亮） ===
          bool isSpiral = vSize > 3.0;  // 螺旋球size=4.0，普通点=2.0
          float baseBrightness = isSpiral ? 1.4 : 1.0;
          
          // === 5. 组合光照 ===
          float totalLight = (ambient + diffuse) * baseBrightness;
          
          // === 6. 应用到颜色 ===
          vec3 litColor = vColor * totalLight;
          
          // === 7. 添加自发光效果（30%） ===
          vec3 emissive = vColor * 0.3;
          
          // 添加纯白高光（金属感）
          vec3 finalColor = litColor + vec3(specular * 0.8) + emissive;
          
          // === 8. 微妙的边缘高光（增强立体感） ===
          float rimFactor = pow(1.0 - z, 3.0);
          finalColor += vColor * rimFactor * 0.15;
          
          // === 9. 边缘轻微透明，增强发光感 ===
          float edgeAlpha = mix(0.92, 1.0, z);
          gl_FragColor = vec4(finalColor, edgeAlpha);
        }
      `,
      transparent: true,               // 启用透明度，允许发光效果
      blending: THREE.NormalBlending,  // 正常混合，避免颜色累加
      depthWrite: true,                // 启用深度写入
      depthTest: true,                 // 启用深度测试
      vertexColors: true
    });
    
    // 创建Points对象
    this.points = new THREE.Points(this.geometry, material);
    
    return this.points;
  }

  /**
   * 根据状态更新粒子位置
   */
  updateState(stateInfo, handPosition) {
    const { state, progress } = stateInfo;
    
    switch (state) {
      case States.TREE:
        this._updateTreeState();
        break;
      
      case States.ROTATING:
        this._updateRotatingState(handPosition);
        break;
      
      case States.EXPLODING:
        this._updateExplodingState(progress);
        break;
      
      case States.EXPLODED:
        this._updateExplodedState(handPosition);
        break;
      
      case States.REFORMING:
        this._updateReformingState(progress);
        break;
    }
  }

  /**
   * 树形状态（静态）
   */
  _updateTreeState() {
    // 确保旋转归零
    this.points.rotation.y = 0;
    this.points.position.x = 0;
    
    // 确保位置是原始位置
    const positions = this.geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i++) {
      positions[i] = this.originalPositions[i];
    }
    this.geometry.attributes.position.needsUpdate = true;
    
    // 星星回到原位
    if (this.starMesh) {
      if (!this.starOriginalPosition) {
        this.starOriginalPosition = this.starMesh.position.clone();
      }
      this.starMesh.position.copy(this.starOriginalPosition);
      this.starMesh.rotation.x = 0;
      this.starMesh.rotation.y = 0;
      this.starMesh.rotation.z = Math.PI;  // 保持180度旋转，双脚在下
      this.starMesh.visible = true;
    }
  }

  /**
   * 旋转状态
   */
  _updateRotatingState(handPosition) {
    // 根据手的X位置计算旋转角度
    // handPosition.x: 0(左) -> 1(右)
    // 反转方向：手向右移动树向左转
    const targetRotation = -(handPosition.x - 0.5) * Math.PI * 2;
    
    // 应用旋转
    this.points.rotation.y = targetRotation;
    
    // 确保位置归零
    this.points.position.x = 0;
    
    // 星星跟随旋转
    if (this.starMesh) {
      this.starMesh.rotation.y = targetRotation;
      this.starMesh.visible = true;
    }
  }

  /**
   * 炸开过渡动画
   */
  _updateExplodingState(progress) {
    // 使用缓动函数
    const easedProgress = this._easeOutCubic(progress);
    
    // 线性插值：原始位置 -> 扩散位置
    const positions = this.geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i++) {
      positions[i] = this._lerp(
        this.originalPositions[i],
        this.explodedPositions[i],
        easedProgress
      );
    }
    
    this.geometry.attributes.position.needsUpdate = true;
    
    // 炸开过程中清除旋转
    this.points.rotation.y = 0;
    this.points.position.x = 0;
    
    // 星星也炸开
    if (this.starMesh) {
      if (!this.starOriginalPosition) {
        this.starOriginalPosition = this.starMesh.position.clone();
      }
      if (!this.starExplodedPosition) {
        // 星星向上炸出
        this.starExplodedPosition = new THREE.Vector3(
          (Math.random() - 0.5) * 3,
          this.starOriginalPosition.y + 4,
          (Math.random() - 0.5) * 3
        );
      }
      
      this.starMesh.position.lerpVectors(
        this.starOriginalPosition,
        this.starExplodedPosition,
        easedProgress
      );
      
      // 炸开时旋转（主要Y轴，加一点Z轴翻滚）
      this.starMesh.rotation.y = easedProgress * Math.PI * 4;
      this.starMesh.rotation.z = easedProgress * Math.PI * 2;
    }
  }

  /**
   * 炸开状态（整体跟随手移动）
   */
  _updateExplodedState(handPosition) {
    // 粒子已经处于扩散位置，整体跟随手的X位置移动
    // handPosition.x: 0(左) -> 1(右)
    // 映射到 -3 到 3 的移动范围
    const moveRange = 3;
    this.points.position.x = (handPosition.x - 0.5) * moveRange * 2;
    
    // 确保旋转归零
    this.points.rotation.y = 0;
    
    // 星星保持在炸开位置
    if (this.starMesh && this.starExplodedPosition) {
      this.starMesh.position.copy(this.starExplodedPosition);
      this.starMesh.position.x += (handPosition.x - 0.5) * moveRange * 2;
    }
  }

  /**
   * 重组过渡动画
   */
  _updateReformingState(progress) {
    // 使用缓动函数
    const easedProgress = this._easeOutCubic(progress);
    
    // 线性插值：扩散位置 -> 原始位置
    const positions = this.geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i++) {
      positions[i] = this._lerp(
        this.explodedPositions[i],
        this.originalPositions[i],
        easedProgress
      );
    }
    
    this.geometry.attributes.position.needsUpdate = true;
    
    // 重组过程中逐渐将位置归零
    this.points.position.x = this.points.position.x * (1 - easedProgress);
    this.points.rotation.y = 0;
    
    // 星星也重组
    if (this.starMesh && this.starOriginalPosition && this.starExplodedPosition) {
      this.starMesh.position.lerpVectors(
        this.starExplodedPosition,
        this.starOriginalPosition,
        easedProgress
      );
      
      // 重组时反向旋转回来（Y轴旋转归零）
      this.starMesh.rotation.y = (1 - easedProgress) * Math.PI * 4;
      this.starMesh.rotation.z = (1 - easedProgress) * Math.PI * 2;
    }
  }

  /**
   * 线性插值
   */
  _lerp(start, end, t) {
    return start + (end - start) * t;
  }

  /**
   * 缓动函数：easeOutCubic
   */
  _easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }
}

