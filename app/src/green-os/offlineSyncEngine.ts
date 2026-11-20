/**
 * GREEN OS: OFFLINE-FIRST MUTATION SYNC ENGINE & DISTRIBUTED TRACING
 * Standard: Pantura Low-Signal Resilience & Idempotency Guarantee
 */

export interface QueuedMutation {
  idempotencyKey: string;
  correlationId: string;
  scope: 'VOUCHER_REDEEM' | 'VOTER_ENROLL' | 'C1_SUBMIT' | 'INCIDENT_REPORT';
  payload: Record<string, any>;
  createdAt: string;
  retryCount: number;
  status: 'PENDING' | 'SYNCING' | 'COMPLETED' | 'FAILED';
  errorMessage?: string;
}

class OfflineSyncEngine {
  private queueKey = 'GREEN_OS_OFFLINE_MUTATION_QUEUE';
  private correlationHeader = 'X-Correlation-ID';

  // 1. Generate Deterministic / Random UUID v4 Idempotency Key
  generateUUID(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // 2. Enqueue Mutation when Offline / Low-Signal
  enqueueMutation(scope: QueuedMutation['scope'], payload: Record<string, any>): QueuedMutation {
    const queue = this.getQueue();
    const idempotencyKey = this.generateUUID();
    const correlationId = `TRC-${Date.now()}-${idempotencyKey.slice(0, 8)}`;

    const mutation: QueuedMutation = {
      idempotencyKey,
      correlationId,
      scope,
      payload,
      createdAt: new Date().toISOString(),
      retryCount: 0,
      status: 'PENDING'
    };

    queue.push(mutation);
    this.saveQueue(queue);
    return mutation;
  }

  // 3. Get All Pending Mutations
  getQueue(): QueuedMutation[] {
    try {
      const raw = localStorage.getItem(this.queueKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  // 4. Save Queue to Persistent LocalStorage / IndexedDB
  private saveQueue(queue: QueuedMutation[]): void {
    try {
      localStorage.setItem(this.queueKey, JSON.stringify(queue));
    } catch (e) {
      console.error('[OfflineSyncEngine] LocalStorage save failed:', e);
    }
  }

  // 5. Client-Side Image Compressor (WebP < 1MB) for D-Day C1-Plano Photos
  async compressImageForUpload(file: File, maxDimension = 1920, quality = 0.82): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = event => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > height && width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas context unavailable'));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(
            blob => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Blob conversion failed'));
              }
            },
            'image/webp',
            quality
          );
        };
        img.onerror = err => reject(err);
        img.src = event.target?.result as string;
      };
      reader.onerror = err => reject(err);
      reader.readAsDataURL(file);
    });
  }

  // 6. Background Sync Processor (Runs when online event fires)
  async processPendingQueue(apiExecutor: (mutation: QueuedMutation) => Promise<boolean>): Promise<{
    processed: number;
    failed: number;
    remaining: number;
  }> {
    const queue = this.getQueue();
    let processed = 0;
    let failed = 0;

    for (let i = 0; i < queue.length; i++) {
      const item = queue[i];
      if (item.status === 'COMPLETED') continue;

      item.status = 'SYNCING';
      this.saveQueue(queue);

      try {
        const success = await apiExecutor(item);
        if (success) {
          item.status = 'COMPLETED';
          processed++;
        } else {
          item.retryCount++;
          item.status = item.retryCount >= 5 ? 'FAILED' : 'PENDING';
          failed++;
        }
      } catch (err: any) {
        item.retryCount++;
        item.errorMessage = err.message || 'Unknown network error';
        item.status = item.retryCount >= 5 ? 'FAILED' : 'PENDING';
        failed++;
      }
    }

    // Clean up completed mutations
    const activeRemaining = queue.filter(q => q.status !== 'COMPLETED');
    this.saveQueue(activeRemaining);

    return {
      processed,
      failed,
      remaining: activeRemaining.length
    };
  }
}

export const offlineSyncEngine = new OfflineSyncEngine();
