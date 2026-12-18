/**
 * ComfyUI workflow graphs (API format) built from user parameters.
 * Node names verified against ComfyUI master (comfy_extras/nodes_lt.py, nodes.py).
 */

export type ImageParams = {
  prompt: string;
  negative: string;
  width: number;
  height: number;
  steps: number;
  cfg: number;
  seed: number;
  checkpoint: string;
};

export type VideoParams = {
  prompt: string;
  negative: string;
  width: number;
  height: number;
  /** Frame count. LTX requires 8n + 1 (e.g. 97 frames). */
  length: number;
  /** Frames per second, defaults to 25. */
  fps: number;
  steps: number;
  cfg: number;
  seed: number;
  checkpoint: string;
};

function randSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

export function buildImageWorkflow(p: ImageParams): Record<string, unknown> {
  const seed = p.seed ?? randSeed();
  return {
    "1": {
      class_type: "CheckpointLoaderSimple",
      inputs: { ckpt_name: p.checkpoint },
    },
    "2": {
      class_type: "CLIPTextEncode",
      inputs: { text: p.prompt, clip: ["1", 1] },
    },
    "3": {
      class_type: "CLIPTextEncode",
      inputs: { text: p.negative, clip: ["1", 1] },
    },
    "4": {
      class_type: "EmptyLatentImage",
      inputs: { width: p.width, height: p.height, batch_size: 1 },
    },
    "5": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps: p.steps,
        cfg: p.cfg,
        sampler_name: "dpmpp_2m",
        scheduler: "karras",
        denoise: 1,
        model: ["1", 0],
        positive: ["2", 0],
        negative: ["3", 0],
        latent_image: ["4", 0],
      },
    },
    "6": {
      class_type: "VAEDecode",
      inputs: { samples: ["5", 0], vae: ["1", 2] },
    },
    "7": {
      class_type: "SaveImage",
      inputs: { filename_prefix: "prism/img", images: ["6", 0] },
    },
  };
}

export function buildVideoWorkflow(p: VideoParams): Record<string, unknown> {
  const seed = p.seed ?? randSeed();
  return {
    "1": {
      class_type: "CheckpointLoaderSimple",
      inputs: { ckpt_name: p.checkpoint },
    },
    "2": {
      class_type: "CLIPTextEncode",
      inputs: { text: p.prompt, clip: ["1", 1] },
    },
    "3": {
      class_type: "CLIPTextEncode",
      inputs: { text: p.negative, clip: ["1", 1] },
    },
    "4": {
      class_type: "LTXVConditioning",
      inputs: {
        positive: ["2", 0],
        negative: ["3", 0],
        frame_rate: p.fps,
      },
    },
    "5": {
      class_type: "EmptyLTXVLatentVideo",
      inputs: {
        width: p.width,
        height: p.height,
        length: p.length,
        batch_size: 1,
      },
    },
    "6": {
      class_type: "KSampler",
      inputs: {
        seed,
        steps: p.steps,
        cfg: p.cfg,
        sampler_name: "euler",
        scheduler: "trailing",
        denoise: 1,
        model: ["1", 0],
        positive: ["4", 0],
        negative: ["4", 1],
        latent_image: ["5", 0],
      },
    },
    "7": {
      class_type: "VAEDecode",
      inputs: { samples: ["6", 0], vae: ["1", 2] },
    },
    "8": {
      class_type: "SaveAnimatedWEBP",
      inputs: {
        images: ["7", 0],
        filename_prefix: "prism/vid",
        fps: p.fps,
        lossless: false,
        quality: 85,
        method: "default",
      },
    },
  };
}
