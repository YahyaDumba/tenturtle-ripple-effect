import{
  simulationVertexShader,
  simulationFragmentShader,
  renderVertexShader,
  renderFragmentShader
} from "./shaders.js";

document.addEventListener("DOMContentLoaded", () => {
  const scene = new THREE.Scene();
  const simScene = new THREE.Scene();

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const rippleCanvas = document.getElementById("ripple-canvas");

  const renderer = new THREE.WebGLRenderer({
    canvas: rippleCanvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });

renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const mouse = new THREE.Vector2();
let frame = 0;

const width = window.innerWidth * window.devicePixelRatio;
const height = window.innerHeight * window.devicePixelRatio;

const options = {
  format: THREE.RGBAFormat,
  type: THREE.FloatType,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  stencilBuffer: false,
  depthBuffer: false,
}
let rtA = new THREE.WebGLRenderTarget(width, height, options);
let rtB = new THREE.WebGLRenderTarget(width, height, options);

const simMaterial = new THREE.ShaderMaterial({
  uniforms: {
    textureA: { value: null },
    mouse: { value: mouse },
    resolution: { value: new THREE.Vector2(width, height) },
    time: { value: 0 },
    frame: { value: 0 },
  },
  vertexShader: simulationVertexShader,
  fragmentShader: simulationFragmentShader,
});

const renderMaterial = new THREE.ShaderMaterial({
  uniforms: {
    textureA: { value: null },
    textureB: { value: null },
  },
  vertexShader: renderVertexShader,
  fragmentShader: renderFragmentShader,
  transparent: true,
});

const plane = new THREE.PlaneGeometry(2, 2);
const simQuad = new THREE.Mesh(plane, simMaterial);
const renderQuad = new THREE.Mesh(plane, renderMaterial);

simScene.add(simQuad);
scene.add(renderQuad);

let textTexture = null;

// Capture footer content or create fallback pattern
async function createTexture() {
  try {
    const footerElement = document.querySelector(".footer");
    if (!footerElement) {
      console.warn("Footer element not found, creating fallback pattern");
      createFallbackTexture();
      return;
    }

    // Wait for html2canvas to be available
    if (typeof html2canvas === 'undefined') {
      console.warn("html2canvas not available, creating fallback pattern");
      createFallbackTexture();
      return;
    }

    // Use html2canvas to capture footer
    const canvas = await html2canvas(footerElement, {
      backgroundColor: "#000000",
      scale: Math.min(window.devicePixelRatio, 2),
      logging: false,
      useCORS: true,
      allowTaint: true,
    });

    // Create THREE texture from captured canvas
    textTexture = new THREE.CanvasTexture(canvas);
    textTexture.minFilter = THREE.LinearFilter;
    textTexture.magFilter = THREE.LinearFilter;
    renderMaterial.uniforms.textureB.value = textTexture;
    console.log("Footer texture captured successfully");
  } catch (error) {
    console.error("Error capturing footer:", error);
    createFallbackTexture();
  }
}

// Create a grid pattern for ripple visibility
function createFallbackTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  
  // Black background
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // White grid pattern for ripple distortion visibility
  ctx.strokeStyle = "#333333";
  ctx.lineWidth = 2;
  const gridSize = 32;
  
  for (let i = 0; i <= canvas.width; i += gridSize) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, canvas.height);
    ctx.stroke();
  }
  
  for (let i = 0; i <= canvas.height; i += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(canvas.width, i);
    ctx.stroke();
  }
  
  // Create texture
  textTexture = new THREE.CanvasTexture(canvas);
  textTexture.minFilter = THREE.LinearFilter;
  textTexture.magFilter = THREE.LinearFilter;
  renderMaterial.uniforms.textureB.value = textTexture;
  console.log("Fallback grid texture created");
}

// Wait for page to be fully loaded before capturing
window.addEventListener("load", () => {
  console.log("Page loaded, creating texture...");
  createTexture();
});

// Also try to create immediately
createTexture();

window.addEventListener("resize", () => {
  const newWidth = window.innerWidth * window.devicePixelRatio;
  const newHeight = window.innerHeight * window.devicePixelRatio;

  renderer.setSize(window.innerWidth, window.innerHeight);
  rtA.setSize(newWidth, newHeight);
  rtB.setSize(newWidth, newHeight);
  simMaterial.uniforms.resolution.value.set(newWidth, newHeight);
  
  createTexture();
});

document.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX * window.devicePixelRatio;
  mouse.y = (window.innerHeight - e.clientY) * window.devicePixelRatio;
});

document.addEventListener("mouseleave", () => {
  mouse.set(0, 0);
});

const animate = () => {
  simMaterial.uniforms.frame.value = frame++;
  simMaterial.uniforms.time.value = performance.now() / 1000;
  simMaterial.uniforms.textureA.value = rtA.texture;

  renderer.setRenderTarget(rtB);
  renderer.render(simScene, camera);

  renderMaterial.uniforms.textureA.value = rtB.texture;
  renderMaterial.uniforms.textureB.value = textTexture;
  renderer.setRenderTarget(null);
  renderer.render(scene, camera);

  const temp = rtA;
  rtA = rtB;
  rtB = temp;

  requestAnimationFrame(animate);
}

animate();

});