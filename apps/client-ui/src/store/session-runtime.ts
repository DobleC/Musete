import type {
  ClientMessage,
  NetworkTransport,
  ServerMessage,
  TransportConnectionState,
} from "@musete/shared-protocol";
import type {
  ReleaseWakeLockFn,
  StopScanFn,
} from "../adapters/index.js";
import type { HostMatchController } from "../host/host-match-controller.js";

class SessionRuntimeManager {
  private controller: HostMatchController | null = null;
  private transport: NetworkTransport | null = null;
  private unsubMessages: (() => void) | null = null;
  private unsubState: (() => void) | null = null;
  private stopMdnsScanFn: StopScanFn | null = null;
  private releaseWakeLockFn: ReleaseWakeLockFn | null = null;
  private clientActionSeq = 1;
  private sessionEpoch = 0;
  private mdnsScanEpoch = 0;

  public nextSessionEpoch(): number {
    this.sessionEpoch += 1;
    return this.sessionEpoch;
  }

  public getSessionEpoch(): number {
    return this.sessionEpoch;
  }

  public nextMdnsScanEpoch(): number {
    this.mdnsScanEpoch += 1;
    return this.mdnsScanEpoch;
  }

  public getMdnsScanEpoch(): number {
    return this.mdnsScanEpoch;
  }

  public setController(controller: HostMatchController | null): void {
    if (this.controller && this.controller !== controller) {
      this.controller.dispose();
    }
    this.controller = controller;
  }

  public getController(): HostMatchController | null {
    return this.controller;
  }

  public setWakeLockRelease(fn: ReleaseWakeLockFn | null): void {
    if (this.releaseWakeLockFn) {
      void this.releaseWakeLockFn();
    }
    this.releaseWakeLockFn = fn;
  }

  public setMdnsStopFn(fn: StopScanFn | null, expectedEpoch?: number): void {
    if (fn && expectedEpoch !== undefined && expectedEpoch !== this.mdnsScanEpoch) {
      void fn().catch(() => {});
      return;
    }
    if (this.stopMdnsScanFn && this.stopMdnsScanFn !== fn) {
      void this.stopMdnsScanFn().catch(() => {});
    }
    this.stopMdnsScanFn = fn;
  }

  public async stopMdns(): Promise<void> {
    this.mdnsScanEpoch += 1;
    if (this.stopMdnsScanFn) {
      const stop = this.stopMdnsScanFn;
      this.stopMdnsScanFn = null;
      await stop().catch(() => {});
    }
  }

  public bindTransport(
    transport: NetworkTransport,
    onStateChange: (state: TransportConnectionState) => void,
    onServerMessage: (msg: ServerMessage) => void
  ): void {
    this.unsubMessages?.();
    this.unsubState?.();
    this.transport = transport;
    this.unsubState = transport.onStateChange(onStateChange);
    this.unsubMessages = transport.onMessage(onServerMessage);
  }

  public async send(message: ClientMessage): Promise<void> {
    if (!this.transport) return;
    await this.transport.send(message);
  }

  public nextSeq(): number {
    this.clientActionSeq += 1;
    return this.clientActionSeq;
  }

  public cleanupAll(): void {
    this.sessionEpoch += 1;
    void this.stopMdns();
    this.unsubMessages?.();
    this.unsubMessages = null;
    this.unsubState?.();
    this.unsubState = null;
    if (this.transport) {
      void this.transport.disconnect();
      this.transport = null;
    }
    if (this.controller) {
      this.controller.dispose();
      this.controller = null;
    }
    if (this.releaseWakeLockFn) {
      void this.releaseWakeLockFn();
      this.releaseWakeLockFn = null;
    }
  }
}

export const sessionRuntime = new SessionRuntimeManager();
