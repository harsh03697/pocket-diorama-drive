// Tilt-shift: a 16-tap disc blur that grows toward the top and bottom edges, plus a soft vignette.
import * as THREE from 'three/webgpu';
import { pass, Fn, uniform, screenUV, screenSize, vec2, vec3, float, smoothstep, abs, length } from 'three/tsl';

export const blur = uniform(1);

export function makePost(renderer, scene, camera) {
  const scenePass = pass(scene, camera, { samples: 4 });
  const tex = scenePass.getTextureNode('output');
  const node = Fn(() => {
    const u = screenUV;
    const amt = smoothstep(float(0.17), float(0.5), abs(u.y.sub(0.53)));
    const px = vec2(1, 1).div(screenSize).mul(screenSize.y.mul(0.0085)).mul(amt).mul(blur);
    let col = tex.sample(u).rgb;
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 16);
      col = col.add(tex.sample(u.add(px.mul(vec2(Math.cos(a) * r, Math.sin(a) * r)))).rgb);
    }
    col = col.div(17);
    const vig = float(1).sub(smoothstep(float(0.42), float(0.95), length(u.sub(0.5))).mul(0.3));
    return vec3(col.mul(vig));
  })();
  const pipeline = new THREE.RenderPipeline(renderer);
  pipeline.outputNode = node;
  return pipeline;
}
