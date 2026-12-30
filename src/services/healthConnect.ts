import { Capacitor, registerPlugin } from '@capacitor/core';
import type { WatchMetrics } from '../types';

export type HealthAvailability = 'available' | 'update_required' | 'unavailable' | 'web';

export interface PermissionStatus {
  grantedCount: number;
  requiredCount: number;
  hasAny: boolean;
  allGranted: boolean;
}

interface HealthConnectPluginInterface {
  getAvailability(): Promise<{ status: HealthAvailability; available: boolean }>;
  checkPermissions(): Promise<PermissionStatus>;
  requestPermissions(): Promise<PermissionStatus>;
  readDailyMetrics(options: { date: string }): Promise<Omit<WatchMetrics, 'source'>>;
  openHealthConnectSettings(): Promise<void>;
  openBoatApp(): Promise<{ opened: boolean }>;
}

const HealthConnect = registerPlugin<HealthConnectPluginInterface>('HealthConnect');

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function getHealthAvailability(): Promise<HealthAvailability> {
  if (!isNativeAndroid()) return 'web';
  try {
    const res = await HealthConnect.getAvailability();
    return res.status;
  } catch {
    return 'unavailable';
  }
}

export async function checkHealthPermissions(): Promise<PermissionStatus> {
  if (!isNativeAndroid()) {
    return { grantedCount: 0, requiredCount: 7, hasAny: false, allGranted: false };
  }
  return HealthConnect.checkPermissions();
}

export async function requestHealthPermissions(): Promise<PermissionStatus> {
  if (!isNativeAndroid()) {
    throw new Error('Health Connect is only available inside the FIT-IT Android app.');
  }
  return HealthConnect.requestPermissions();
}

export async function readHealthMetrics(date: string): Promise<WatchMetrics> {
  if (!isNativeAndroid()) {
    throw new Error('Health Connect sync is only available inside the FIT-IT Android app.');
  }
  const raw = await HealthConnect.readDailyMetrics({ date });
  return {
    ...raw,
    source: 'health_connect',
  };
}

export async function openHealthConnectSettings(): Promise<void> {
  if (!isNativeAndroid()) return;
  await HealthConnect.openHealthConnectSettings();
}

export async function openBoatCrestApp(): Promise<boolean> {
  if (!isNativeAndroid()) return false;
  const res = await HealthConnect.openBoatApp();
  return res.opened;
}

export function formatSourcePackage(pkg: string): string {
  const lower = pkg.toLowerCase();
  if (lower.includes('coveiot') || lower.includes('boat')) return 'boAt Crest';
  if (lower.includes('google.android.apps.fitness')) return 'Google Fit';
  if (lower.includes('samsung') || lower.includes('shealth')) return 'Samsung Health';
  if (lower.includes('mi.health') || lower.includes('xiaomi')) return 'Mi Fitness';
  if (lower.includes('fitbit')) return 'Fitbit';
  const parts = pkg.split('.');
  return parts[parts.length - 1] || pkg;
}
