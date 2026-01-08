class ChristmasTree {
  constructor(config) {
    this.config = config;
    this.treePoints = [];
    this.spiralLights = [];
    this.starMesh = null;
    this.originalPositions = null;
    this.explodedPositions = null;
  }

  /**
   * 生成圣诞树点阵的3D坐标
   */
  generateTreePoints() {
    const points = [];
    const totalPoints = this.config.pointCount;
    
    // 按配置的pointCount生成点
    for (let i = 0; i < totalPoints; i++) {
      // 随机分布在锥形体积内
      const normalizedHeight = Math.random();
      const y = normalizedHeight * this.config.height - this.config.height / 2;
      const maxRadius = this._calculateConicalRadius(normalizedHeight);
      
      // 随机半径（偏向外围，形成树的轮廓）
      const radiusFactor = Math.pow(Math.random(), 0.7); // 0.7次方使点偏向外围
      const radius = maxRadius * radiusFactor;
      
      // 随机角度
      const angle = Math.random() * Math.PI * 2;
      const x = radius * Math.cos(angle);
      const z = radius * Math.sin(angle);
      
      points.push({
        x, y, z,
        color: this._assignColor(),
        isSpiral: false
      });
    }
    
    this.treePoints = points;
    return points;
  }

  /**
   * 生成螺旋光球的3D坐标
   */
  generateSpiralLights() {
    const lights = [];
    const count = CONFIG.spiralLights.count;
    const spiralTurns = CONFIG.spiralLights.spiralTurns;
    
    for (let i = 0; i < count; i++) {
      const normalizedHeight = i / (count - 1);
      const y = normalizedHeight * this.config.height - this.config.height / 2;
      
      // 计算该高度处的树体半径
      const treeRadius = this._calculateConicalRadius(normalizedHeight);
      
      // 螺旋半径比树体稍大
      const spiralRadius = treeRadius + CONFIG.spiralLights.radiusOffset;
      
      // 螺旋角度：随高度线性增加
      const angle = normalizedHeight * spiralTurns * Math.PI * 2;
      
      const x = spiralRadius * Math.cos(angle);
      const z = spiralRadius * Math.sin(angle);
      
      lights.push({
        x, y, z,
        color: CONFIG.colors.spiralLight,
        isSpiral: true,
        size: 1.0
      });
    }
    
    this.spiralLights = lights;
    return lights;
  }

  /**
   * 创建3D五角星Mesh（独立于点阵系统）
   */
  createStarMesh() {
    const starSize = CONFIG.star.size;
    const starY = this.config.height / 2 + CONFIG.star.position;
    
    // 创建五角星形状
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = starSize;
    const innerRadius = starSize * 0.4;
    
    // 绘制五角星路径
    for (let i = 0; i < points * 2; i++) {
      const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const radius = (i % 2 === 0) ? outerRadius : innerRadius;
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      
      if (i === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    }
    shape.closePath();
    
    // 挤出五角星几何体（带厚度）
    const extrudeSettings = {
      depth: CONFIG.star.thickness,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3
    };
    
    const geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    
    // 创建带光照效果的金属材质（产生立体感）
    const material = new THREE.MeshStandardMaterial({
      color: CONFIG.colors.star,           // 基础颜色：黄色
      emissive: CONFIG.colors.star,        // 自发光颜色
      emissiveIntensity: 0.6,              // 降低自发光，让光照效果更明显
      metalness: 0.8,                      // 金属度：80%（金属质感）
      roughness: 0.3,                      // 粗糙度：30%（光滑表面，产生明显高光）
      side: THREE.DoubleSide
    });
    
    const starMesh = new THREE.Mesh(geometry, material);
    
    // 定位：树顶上方，立起来朝向屏幕外部
    starMesh.position.set(0, starY, 0);
    // Z轴旋转180度，让双脚在下，单尖头在上
    starMesh.rotation.z = Math.PI;
    // Y轴旋转用于跟随树旋转
    
    this.starMesh = starMesh;
    return starMesh;
  }

  /**
   * 创建Three.js的BufferGeometry
   */
  createTreeGeometry() {
    // 生成点阵和光球
    if (this.treePoints.length === 0) {
      this.generateTreePoints();
    }
    if (this.spiralLights.length === 0) {
      this.generateSpiralLights();
    }
    
    // 合并所有点（不包括star，star是独立的Mesh）
    const allPoints = [...this.treePoints, ...this.spiralLights];
    const pointCount = allPoints.length;
    
    // 创建BufferGeometry
    const geometry = new THREE.BufferGeometry();
    
    // 位置数组
    const positions = new Float32Array(pointCount * 3);
    const colors = new Float32Array(pointCount * 3);
    const sizes = new Float32Array(pointCount);
    
    for (let i = 0; i < pointCount; i++) {
      const point = allPoints[i];
      
      positions[i * 3] = point.x;
      positions[i * 3 + 1] = point.y;
      positions[i * 3 + 2] = point.z;
      
      const color = new THREE.Color(point.color);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      // 减小球体尺寸：普通点2.0，螺旋光球4.0（减小50%）
      sizes[i] = point.isSpiral ? 4.0 : 2.0;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    // 保存原始位置
    this.originalPositions = new Float32Array(positions);
    
    return geometry;
  }

  /**
   * 返回特定状态下的目标点位置
   */
  getPointsForState(state) {
    if (state === 'tree') {
      return this.originalPositions;
    } else if (state === 'exploded') {
      if (!this.explodedPositions) {
        this.explodedPositions = this._calculateExplodedPositions();
      }
      return this.explodedPositions;
    }
    return this.originalPositions;
  }

  /**
   * 计算锥形在归一化高度处的半径
   */
  _calculateConicalRadius(normalizedHeight) {
    // normalizedHeight: 0(底部) -> 1(顶部)
    // 半径从baseRadius线性减小到0
    return this.config.baseRadius * (1 - normalizedHeight);
  }

  /**
   * 根据权重随机分配颜色
   */
  _assignColor() {
    const rand = Math.random();
    if (rand < CONFIG.colors.mainWeight) {
      return CONFIG.colors.main;
    } else {
      return CONFIG.colors.accent;
    }
  }

  /**
   * 计算粒子炸开后的目标位置
   */
  _calculateExplodedPositions() {
    const pointCount = this.treePoints.length + this.spiralLights.length;
    const exploded = new Float32Array(pointCount * 3);
    const allPoints = [...this.treePoints, ...this.spiralLights];
    
    for (let i = 0; i < pointCount; i++) {
      const point = allPoints[i];
      
      // 计算从中心向外的方向向量
      const direction = new THREE.Vector3(point.x, point.y, point.z);
      direction.normalize();
      
      // 添加随机分量，使扩散更自然
      direction.x += (Math.random() - 0.5) * 0.5;
      direction.y += (Math.random() - 0.5) * 0.5;
      direction.z += (Math.random() - 0.5) * 0.5;
      direction.normalize();
      
      // 扩散距离：基础距离 * 随机因子
      const baseDistance = 4.0;
      const randomFactor = 0.8 + Math.random() * 0.4; // 0.8-1.2
      const explodeDistance = baseDistance * randomFactor;
      
      exploded[i * 3] = direction.x * explodeDistance;
      exploded[i * 3 + 1] = direction.y * explodeDistance;
      exploded[i * 3 + 2] = direction.z * explodeDistance;
    }
    
    return exploded;
  }
}

