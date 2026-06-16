(function(){
  // ===== CONFIGURAÇÕES DA ÁGUA =====
  let waterColorBase = [90, 205, 235];
  let waterHighlight = [255, 255, 255];
  let waterShadow = [0, 70, 120];
  
  const canvas = document.getElementById('waterCanvas');
  const ctx = canvas.getContext('2d');

  let w, h;
  let cols, rows;
  let current, previous;
  let lastMouseX = 0, lastMouseY = 0, lastMoveTime = 0;
  
  const scale = 2;

  function resizeCanvas() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    cols = Math.floor(w / scale);
    rows = Math.floor(h / scale);
    
    current = new Float32Array(cols * rows);
    previous = new Float32Array(cols * rows);
  }
  
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // ===== ONDAS =====
  function addRipple(x, y, strength = 65, radius = 14) {
    const cx = Math.floor(x / scale);
    const cy = Math.floor(y / scale);
    
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) {
        const distance = Math.sqrt(i*i + j*j);
        if (distance > radius) continue;
        
        const nx = cx + i;
        const ny = cy + j;
        if (nx > 1 && nx < cols - 1 && ny > 1 && ny < rows - 1) {
          const falloff = 1 - (distance / radius);
          const waveValue = -strength * falloff * falloff * (Math.sin(distance * 0.8) * 0.6 + 0.4);
          const idx = ny * cols + nx;
          previous[idx] += waveValue * 0.7;
        }
      }
    }
  }

  // ===== EVENTOS DO MOUSE =====
  canvas.addEventListener('mousemove', (e) => {
    const now = Date.now();
    if (now - lastMoveTime < 16) return;
    lastMoveTime = now;
    
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    const speed = Math.min(8, Math.hypot(dx, dy) * 0.25);
    let strength = 45 + speed * 3;
    strength = Math.min(80, strength);
    
    addRipple(e.clientX, e.clientY, strength, 12);
    
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });

  canvas.addEventListener('click', (e) => {
    addRipple(e.clientX, e.clientY, 110, 16);
    setTimeout(() => {
      addRipple(e.clientX, e.clientY, 45, 12);
    }, 80);
  });

  canvas.addEventListener('mouseleave', () => {
    lastMouseX = 0;
    lastMouseY = 0;
  });

  // ===== SIMULAÇÃO FÍSICA =====
  function stepSimulation() {
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        current[i] = (
          previous[i - 1] +
          previous[i + 1] +
          previous[i - cols] +
          previous[i + cols]
        ) / 2 - current[i];
        
        current[i] *= 0.992;
      }
    }

    const temp = previous;
    previous = current;
    current = temp;
  }

  // ===== RENDERIZAÇÃO =====
  function renderWater() {
    const imageData = ctx.createImageData(w, h);
    const data = imageData.data;

    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        const shade = previous[i];
        
        const px = (y * scale * w + x * scale) * 4;
        
        const depth = (y / rows) * 0.4 + 0.6;
        const waveIntensity = Math.abs(shade) * 0.012;
        
        const waveR = waveIntensity * 35;
        const waveG = waveIntensity * 45;
        const waveB = waveIntensity * 30;
        
        const waterR = waterColorBase[0] + waveR;
        const waterG = waterColorBase[1] + waveG;
        const waterB = waterColorBase[2] + waveB;
        
        const highlight = shade < 0 ? Math.abs(shade) * 0.35 : 0;
        const shadow = shade > 0 ? shade * 0.12 : 0;
        
        let r = Math.min(255, Math.max(waterColorBase[0] - 50, 
          waterR * depth + highlight * (waterHighlight[0] / 3) - shadow * (waterShadow[0] / 25)
        ));
        
        let g = Math.min(255, Math.max(waterColorBase[1] - 50, 
          waterG * depth + highlight * (waterHighlight[1] / 5) - shadow * (waterShadow[1] / 30)
        ));
        
        let b = Math.min(255, Math.max(waterColorBase[2] - 40, 
          waterB * depth + highlight * (waterHighlight[2] / 8) - shadow * (waterShadow[2] / 40)
        ));
        
        const variation = (Math.random() - 0.5) * 10;
        
        data[px] = Math.min(255, Math.max(0, r + variation));
        data[px + 1] = Math.min(255, Math.max(0, g + variation * 0.9));
        data[px + 2] = Math.min(255, Math.max(0, b + variation * 0.6));
        data[px + 3] = Math.min(255, Math.max(210, 255 - Math.abs(shade) * 0.1));
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  // ===== LOOP =====
  function animate() {
    stepSimulation();
    renderWater();
    requestAnimationFrame(animate);
  }
  
  animate();

  // ===== CONTROLES DE COR =====
  const colorPresets = {
    havaian: [90, 205, 235],
    caribean: [120, 220, 245],
    mediterranean: [70, 180, 220],
    pool: [140, 230, 250],
    deep: [60, 160, 210]
  };

  function updateWaterColor() {
    const r = parseInt(document.getElementById('redSlider').value);
    const g = parseInt(document.getElementById('greenSlider').value);
    const b = parseInt(document.getElementById('blueSlider').value);
    
    waterColorBase = [r, g, b];
    
    document.getElementById('redValue').textContent = r;
    document.getElementById('greenValue').textContent = g;
    document.getElementById('blueValue').textContent = b;
    
    document.getElementById('colorPreview').style.background = `rgb(${r}, ${g}, ${b})`;
    
    const bgStart = [Math.min(255, r + 78), Math.min(255, g + 25), Math.min(255, b + 15)];
    const bgEnd = [Math.min(255, r + 37), Math.min(255, g + 3), Math.min(255, b - 20)];
    document.documentElement.style.setProperty('--bg-start', bgStart.join(', '));
    document.documentElement.style.setProperty('--bg-end', bgEnd.join(', '));
    
    const previewCircle = document.querySelector('.color-panel.minimized .minimized-preview');
    if (previewCircle) {
      previewCircle.style.background = `radial-gradient(circle, rgb(${r}, ${g}, ${b}), rgb(${r-30}, ${g-45}, ${b-35}))`;
    }
  }

  function setPreset(presetName) {
    const colors = colorPresets[presetName];
    if (colors) {
      document.getElementById('redSlider').value = colors[0];
      document.getElementById('greenSlider').value = colors[1];
      document.getElementById('blueSlider').value = colors[2];
      updateWaterColor();
      
      document.querySelectorAll('.preset-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-preset') === presetName) {
          btn.classList.add('active');
        }
      });
    }
  }

  // ===== EVENTOS DO PAINEL =====
  document.getElementById('redSlider').addEventListener('input', updateWaterColor);
  document.getElementById('greenSlider').addEventListener('input', updateWaterColor);
  document.getElementById('blueSlider').addEventListener('input', updateWaterColor);
  
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setPreset(btn.getAttribute('data-preset'));
    });
  });

  // ===== PAINEL ARRASTÁVEL =====
  const colorPanel = document.getElementById('colorPanel');
  const toggleBtn = document.getElementById('toggleBtn');
  const minimizedPreview = document.getElementById('minimizedPreview');
  const panelHeader = document.getElementById('panelHeader');
  
  let isDragging = false;
  let dragOffsetX = 0, dragOffsetY = 0;
  
  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    colorPanel.classList.toggle('minimized');
    toggleBtn.textContent = colorPanel.classList.contains('minimized') ? '+' : '−';
  });
  
  minimizedPreview.addEventListener('click', () => {
    colorPanel.classList.remove('minimized');
    toggleBtn.textContent = '−';
  });
  
  panelHeader.addEventListener('mousedown', (e) => {
    if (e.target.closest('.toggle-btn')) return;
    isDragging = true;
    const rect = colorPanel.getBoundingClientRect();
    dragOffsetX = e.clientX - rect.left;
    dragOffsetY = e.clientY - rect.top;
    colorPanel.style.transition = 'none';
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    let x = e.clientX - dragOffsetX;
    let y = e.clientY - dragOffsetY;
    x = Math.max(0, Math.min(window.innerWidth - colorPanel.offsetWidth, x));
    y = Math.max(0, Math.min(window.innerHeight - colorPanel.offsetHeight, y));
    colorPanel.style.left = x + 'px';
    colorPanel.style.top = y + 'px';
    colorPanel.style.right = 'auto';
  });
  
  document.addEventListener('mouseup', () => {
    isDragging = false;
    colorPanel.style.transition = '';
  });

  // ===== INICIALIZAÇÃO =====
  updateWaterColor();
  setPreset('havaian');
})();