import { storeImage } from '../../../integration/storage';
import { ImageStyleMode, SlideImage } from "@/types/presentation";

export interface SaveImageAssetParams {
  bytes: Buffer;
  mimeType: string;
  presentationId?: string;
  slideId?: string;
  slotIndex: number;
  alt: string;
  caption?: string;
  prompt: string;
  negativePrompt?: string;
  styleMode: ImageStyleMode;
  provider: "alem-t2i" | "demo" | "upload";
  isDemo: boolean;
}

export async function saveImageAssetToStorage(params: SaveImageAssetParams): Promise<SlideImage> {
  const id = await storeImage(params.bytes, params.mimeType, params.provider === 'demo' && params.isDemo);
  return {
    id, assetId: id, url: '/api/slides?route=image&id=' + encodeURIComponent(id),
    alt: params.alt, caption: params.caption || '', fit: 'cover', slotIndex: params.slotIndex,
    prompt: params.prompt, negativePrompt: params.negativePrompt, styleMode: params.styleMode,
    isDemo: params.isDemo, provider: params.provider, generatedAt: new Date().toISOString()
  };
}

export function parseDataUrlToBuffer(dataUrl: string) {
  const match = /^data:(image\/(?:png|jpeg|webp|avif));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
  if (!match) throw new Error('Выберите PNG, JPEG или WebP.');
  return {bytes: Buffer.from(match[2], 'base64'), mimeType: match[1].toLowerCase()};
}
