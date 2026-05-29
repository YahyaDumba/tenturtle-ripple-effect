export const simulationVertexShader = `
varying vec2 vUv;
void main() {
vUv = uv;
gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

export const simulationFragmentShader = `
uniform sampler2D textureA;
uniform vec2 mouse;
uniform vec2 resolution;
uniform float time;
uniform int frame;
varying vec2 vUv;

const float delta = 1.4;

void main() {
vec2 uv = vUv;

// Initialize with visible ripples on first few frames
if (frame < 3) {
  float wave = sin(uv.x * 20.0 + time * 3.0) * sin(uv.y * 20.0 + time * 3.0) * 0.3;
  gl_FragColor = vec4(wave, 0.0, 0.0, 0.0);
  return;
} 

vec4 data = texture2D(textureA, uv);
float pressure = data.x;
float pVel = data.y;

vec2 texelSize = 1.0 / resolution;
float p_right = texture2D(textureA, uv + vec2(texelSize.x, 0.0)).x;  
float p_left = texture2D(textureA, uv + vec2(-texelSize.x, 0.0)).x;
float p_up = texture2D(textureA, uv + vec2(0.0, texelSize.y)).x;
float p_down = texture2D(textureA, uv + vec2(0.0, -texelSize.y)).x;

if (uv.x <= texelSize.x) p_left = p_right; 
if (uv.x >= 1.0 - texelSize.x) p_right = p_left;
if (uv.y <= texelSize.y) p_down = p_up; 
if (uv.y >= 1.0 - texelSize.y) p_up = p_down;

pVel += delta * (-2.0 * pressure + p_right + p_left) / 4.0; 
pVel += delta * (-2.0 * pressure + p_up + p_down) / 4.0;

pressure += delta * pVel;

pVel -= 0.005 * delta * pressure;
pVel *= 1.0 - 0.002 * delta;
pressure *= 0.999;

vec2 mouseUV = mouse / resolution;
float dist = distance(uv, mouseUV);

// Trigger ripples from mouse with larger radius
if(dist < 0.08) { 
    pressure += 5.0 * (1.0 - dist / 0.08);
}

// Add continuous ripples based on time for constant wave effect
pressure += sin(time * 3.0 + length(uv) * 8.0) * 0.1;

gl_FragColor = vec4(pressure, pVel,
(p_right - p_left) / 2.0,
(p_up - p_down) / 2.0);
}
`;

export const renderVertexShader = `
varying vec2 vUv;
void main() {
vUv = uv;
gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const renderFragmentShader = `
uniform sampler2D textureA;
uniform sampler2D textureB;
varying vec2 vUv;

void main() {
  vec4 data = texture2D(textureA, vUv);
  
  // Apply strong distortion from ripple waves
  vec2 distortion = data.zw * 0.8;
  
  // Sample the content with distortion applied
  vec4 color = texture2D(textureB, vUv + distortion);
  
  // Enhance ripple visibility with brightness variation
  float rippleStrength = length(data.zw);
  float highlight = sin(rippleStrength * 50.0) * 0.15 + 0.85;
  
  gl_FragColor = vec4(
    color.rgb * highlight,
    color.a
  );
}
`;

