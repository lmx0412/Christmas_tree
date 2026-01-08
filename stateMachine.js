const States = {
  TREE: 'tree',               // 静态树
  ROTATING: 'rotating',       // 旋转中
  EXPLODING: 'exploding',     // 炸开过程
  EXPLODED: 'exploded',       // 完全炸开
  REFORMING: 'reforming',     // 重组过程
};

class StateMachine {
  constructor(onStateChange) {
    this.onStateChange = onStateChange;
    this.currentState = States.TREE;
    this.transitionStartTime = 0;
    this.transitionDuration = 0;
  }

  /**
   * 获取当前状态
   */
  getCurrentState() {
    return this.currentState;
  }

  /**
   * 根据手势触发状态转换
   */
  handleGesture(gesture) {
    switch (this.currentState) {
      case States.TREE:
        if (gesture === 'fist') {
          this._transitionTo(States.ROTATING);
        } else if (gesture === 'open') {
          this._transitionTo(States.EXPLODING);
          this.transitionStartTime = performance.now();
          this.transitionDuration = CONFIG.animation.explodeDuration * 1000;
        }
        break;
      
      case States.ROTATING:
        if (gesture === 'open') {
          this._transitionTo(States.EXPLODING);
          this.transitionStartTime = performance.now();
          this.transitionDuration = CONFIG.animation.explodeDuration * 1000;
        }
        break;
      
      case States.EXPLODED:
        if (gesture === 'fist') {
          this._transitionTo(States.REFORMING);
          this.transitionStartTime = performance.now();
          this.transitionDuration = CONFIG.animation.reformDuration * 1000;
        }
        break;
      
      // EXPLODING 和 REFORMING 状态不接受手势输入，自动过渡
    }
  }

  /**
   * 更新状态机（处理过渡动画）
   */
  update(deltaTime) {
    const now = performance.now();
    
    // 处理 EXPLODING 自动过渡
    if (this.currentState === States.EXPLODING) {
      const elapsed = now - this.transitionStartTime;
      const progress = Math.min(elapsed / this.transitionDuration, 1);
      
      if (progress >= 1) {
        this._transitionTo(States.EXPLODED);
      }
      
      return { state: this.currentState, progress };
    }
    
    // 处理 REFORMING 自动过渡
    if (this.currentState === States.REFORMING) {
      const elapsed = now - this.transitionStartTime;
      const progress = Math.min(elapsed / this.transitionDuration, 1);
      
      if (progress >= 1) {
        this._transitionTo(States.TREE);
      }
      
      return { state: this.currentState, progress };
    }
    
    // 其他状态返回完成状态
    return { state: this.currentState, progress: 1 };
  }

  /**
   * 执行状态转换
   */
  _transitionTo(newState) {
    const oldState = this.currentState;
    this.currentState = newState;
    
    // 触发回调
    if (this.onStateChange) {
      this.onStateChange(newState, oldState);
    }
  }
}

