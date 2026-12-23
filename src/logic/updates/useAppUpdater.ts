import { useState } from 'react';

import {
  downloadReleaseApk,
  fetchLatestGitHubRelease,
  getInstalledAppVersion,
  launchAndroidApkInstaller,
  type DownloadProgress,
  type ReleaseUpdateInfo,
} from './githubUpdater';

export type UpdaterPhase =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up_to_date'
  | 'downloading'
  | 'ready_to_install'
  | 'error';

export function useAppUpdater() {
  const currentVersion = getInstalledAppVersion();
  const [phase, setPhase] = useState<UpdaterPhase>('idle');
  const [release, setRelease] = useState<ReleaseUpdateInfo | null>(null);
  const [downloadedUri, setDownloadedUri] = useState<string | null>(null);
  const [progress, setProgress] = useState<DownloadProgress>({
    writtenBytes: 0,
    totalBytes: 0,
    fraction: 0,
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isBusy = phase === 'checking' || phase === 'downloading';

  async function installDownloadedApk() {
    if (!downloadedUri) return;
    setErrorMessage(null);
    const installRes = await launchAndroidApkInstaller(downloadedUri);
    if (!installRes.ok) {
      setErrorMessage(installRes.error);
      setPhase('error');
    }
  }

  async function checkForUpdate(): Promise<ReleaseUpdateInfo | null> {
    if (isBusy) return null;
    setErrorMessage(null);
    setPhase('checking');

    const checkRes = await fetchLatestGitHubRelease();
    if (!checkRes.ok) {
      setErrorMessage(checkRes.error);
      setPhase('error');
      return null;
    }

    const latest = checkRes.data;
    setRelease(latest);
    setPhase(latest.hasUpdate ? 'available' : 'up_to_date');
    return latest;
  }

  async function downloadAndInstall(target?: ReleaseUpdateInfo) {
    const info = target ?? release;
    if (!info || phase === 'downloading') return;
    setErrorMessage(null);
    setPhase('downloading');
    setProgress({ writtenBytes: 0, totalBytes: info.apkSizeBytes, fraction: 0 });

    const downloadRes = await downloadReleaseApk(info, (nextProgress) => {
      setProgress(nextProgress);
    });
    if (!downloadRes.ok) {
      setErrorMessage(downloadRes.error);
      setPhase('error');
      return;
    }

    setDownloadedUri(downloadRes.data);
    setPhase('ready_to_install');

    const installRes = await launchAndroidApkInstaller(downloadRes.data);
    if (!installRes.ok) {
      setErrorMessage(installRes.error);
      setPhase('error');
    }
  }

  async function startAutoUpdate() {
    const latest = await checkForUpdate();
    if (latest?.hasUpdate) {
      await downloadAndInstall(latest);
    }
  }

  return {
    currentVersion,
    phase,
    release,
    progress,
    errorMessage,
    isBusy,
    downloadedUri,
    checkForUpdate,
    downloadAndInstall,
    startAutoUpdate,
    installDownloadedApk,
  };
}
