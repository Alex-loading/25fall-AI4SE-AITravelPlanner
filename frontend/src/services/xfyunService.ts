/**
 * 科大讯飞语音识别服务
 * 文档：https://www.xfyun.cn/doc/spark/spark_zh_iat.html
 */

import CryptoJS from 'crypto-js';

// 语音识别配置
interface XfyunConfig {
  appId: string;
  apiKey: string;
  apiSecret: string;
}

// 识别结果
interface RecognitionResult {
  text: string;
  isFinal: boolean;
}

// 识别回调
type RecognitionCallback = (result: RecognitionResult) => void;
type ErrorCallback = (error: string) => void;

class XfyunVoiceService {
  private config: XfyunConfig;
  private ws: WebSocket | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private audioProcessor: ScriptProcessorNode | null = null;
  private isRecording = false;
  private isFirstFrame = true; // 🔥 新增：标记是否是第一帧
  private onRecognition: RecognitionCallback | null = null;
  private onError: ErrorCallback | null = null;

  constructor(config: XfyunConfig) {
    this.config = config;
  }

  /**
   * 生成 WebSocket 鉴权 URL
   */
  private getWebSocketUrl(): string {
    const url = 'wss://iat-api.xfyun.cn/v2/iat';
    const host = 'iat-api.xfyun.cn';
    const date = new Date().toUTCString();
    const algorithm = 'hmac-sha256';
    const headers = 'host date request-line';
    const signatureOrigin = `host: ${host}\ndate: ${date}\nGET /v2/iat HTTP/1.1`;

    const signatureSha = CryptoJS.HmacSHA256(signatureOrigin, this.config.apiSecret);
    const signature = CryptoJS.enc.Base64.stringify(signatureSha);

    const authorizationOrigin = `api_key="${this.config.apiKey}", algorithm="${algorithm}", headers="${headers}", signature="${signature}"`;
    const authorization = btoa(authorizationOrigin);

    return `${url}?authorization=${authorization}&date=${encodeURIComponent(date)}&host=${host}`;
  }

  /**
   * 开始录音和识别
   */
  async startRecognition(
    onRecognition: RecognitionCallback,
    onError: ErrorCallback
  ): Promise<void> {
    if (this.isRecording) {
      console.warn('Already recording');
      return;
    }

    this.onRecognition = onRecognition;
    this.onError = onError;
    this.isFirstFrame = true; // 🔥 重置第一帧标记

    try {
      // 获取麦克风权限
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;

      // 创建 WebSocket 连接
      const wsUrl = this.getWebSocketUrl();
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.startAudioCapture(stream);
      };

      this.ws.onmessage = (event) => {
        this.handleMessage(event.data);
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.onError?.('语音识别连接失败');
        this.stopRecognition();
      };

      this.ws.onclose = () => {
        console.log('WebSocket closed');
        this.stopRecognition();
      };

    } catch (error) {
      console.error('Failed to start recording:', error);
      this.onError?.('无法访问麦克风，请检查权限设置');
    }
  }

  /**
   * 开始音频捕获
   */
  private startAudioCapture(stream: MediaStream): void {
    this.audioContext = new AudioContext({ sampleRate: 16000 });
    const source = this.audioContext.createMediaStreamSource(stream);

    // 使用 ScriptProcessorNode 处理音频（兼容性更好）
    this.audioProcessor = this.audioContext.createScriptProcessor(4096, 1, 1);

    this.audioProcessor.onaudioprocess = (e) => {
      if (!this.isRecording || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
        return;
      }

      const inputData = e.inputBuffer.getChannelData(0);
      const pcmData = this.float32ToPCM16(inputData);

      // 🔥 确定当前帧状态：0-第一帧，1-中间帧，2-最后一帧
      let frameStatus = 1; // 默认中间帧
      if (this.isFirstFrame) {
        frameStatus = 0; // 第一帧
        this.isFirstFrame = false;
        console.log('🎤 发送第一帧音频数据');
      }

      // 发送音频数据
      const params = {
        common: {
          app_id: this.config.appId,
        },
        business: {
          language: 'zh_cn',
          domain: 'iat',
          accent: 'mandarin',
          vad_eos: 2000, // 🔥 优化：2秒无声音自动结束（原来是5秒）
          dwa: 'wpgs',
          ptt: 0, // 🔥 添加：返回标点符号
          pd: 'food', // 🔥 添加：领域个性化（可选：food-美食，game-游戏，travel-旅游等）
        },
        data: {
          status: frameStatus, // 🔥 使用正确的帧状态
          format: 'audio/L16;rate=16000',
          encoding: 'raw',
          audio: this.arrayBufferToBase64(pcmData),
        },
      };

      this.ws?.send(JSON.stringify(params));
    };

    source.connect(this.audioProcessor);
    this.audioProcessor.connect(this.audioContext.destination);
    this.isRecording = true;
  }

  /**
   * 处理识别消息
   */
  private handleMessage(data: string): void {
    try {
      const result = JSON.parse(data);

      if (result.code !== 0) {
        console.error('Recognition error:', result);
        this.onError?.(`识别错误: ${result.message || '未知错误'}`);
        return;
      }

      // 解析识别结果
      if (result.data && result.data.result) {
        const ws = result.data.result.ws;
        let text = '';

        ws.forEach((item: any) => {
          item.cw.forEach((word: any) => {
            text += word.w;
          });
        });

        const isFinal = result.data.status === 2;

        this.onRecognition?.({
          text,
          isFinal,
        });

        if (isFinal) {
          this.stopRecognition();
        }
      }
    } catch (error) {
      console.error('Failed to parse message:', error);
      this.onError?.('解析识别结果失败');
    }
  }

  /**
   * 停止录音和识别
   */
  stopRecognition(): void {
    this.isRecording = false;

    // 关闭 WebSocket 连接
    if (this.ws) {
      if (this.ws.readyState === WebSocket.OPEN) {
        // 发送结束帧
        const params = {
          data: {
            status: 2,
            format: 'audio/L16;rate=16000',
            encoding: 'raw',
            audio: '',
          },
        };
        this.ws.send(JSON.stringify(params));
        this.ws.close();
      }
      this.ws = null;
    }

    // 断开音频处理器
    if (this.audioProcessor) {
      this.audioProcessor.disconnect();
      this.audioProcessor = null;
    }

    // 关闭音频上下文
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    // 停止所有音频轨道（关闭麦克风）
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => {
        track.stop();
        console.log('Microphone track stopped:', track.label);
      });
      this.mediaStream = null;
    }

    // 清空回调
    this.onRecognition = null;
    this.onError = null;
  }

  /**
   * Float32Array 转 PCM16
   */
  private float32ToPCM16(float32Array: Float32Array): ArrayBuffer {
    const pcm16 = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return pcm16.buffer;
  }

  /**
   * ArrayBuffer 转 Base64
   */
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * 检查浏览器是否支持
   */
  static isSupported(): boolean {
    return !!(
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      window.WebSocket &&
      window.AudioContext
    );
  }
}

// 导出单例
let xfyunService: XfyunVoiceService | null = null;

export const initXfyunService = (config: XfyunConfig): XfyunVoiceService => {
  xfyunService = new XfyunVoiceService(config);
  return xfyunService;
};

export const getXfyunService = (): XfyunVoiceService => {
  if (!xfyunService) {
    throw new Error('XfyunService not initialized. Call initXfyunService first.');
  }
  return xfyunService;
};

export default XfyunVoiceService;
