import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

import { fail, ok, type ActionResult } from '../utils/result';

// Leave empty to pause release checks and hide the repository link.
export const UPDATE_REPOSITORY: string = 'theyhatedxve/OwnOS';
const ALLOWED_DOWNLOAD_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

export type GitHubReleaseAsset = {
  name: string;
  browser_download_url: string;
  size: number;
};

type GitHubReleaseApiResponse = {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  assets?: GitHubReleaseAsset[];
};

export type ReleaseUpdateInfo = {
  currentVersion: string;
  latestVersion: string;
  releaseName: string;
  releaseNotes: string;
  publishedAt: string | null;
  apkName: string;
  apkUrl: string;
  apkSizeBytes: number;
  hasUpdate: boolean;
};

export type DownloadProgress = {
  writtenBytes: number;
  totalBytes: number;
  fraction: number;
};

export function getInstalledAppVersion(): string {
  return Constants.expoConfig?.version ?? '1.0.0';
}

export function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^v/i, '');
}

/**
 * Returns > 0 if `latest` is newer than `current`, 0 if equal, < 0 if older.
 */
export function compareSemver(latest: string, current: string): number {
  const a = normalizeVersion(latest)
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);
  const b = normalizeVersion(current)
    .split('-')[0]
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0);

  const maxLen = Math.max(a.length, b.length, 3);
  for (let i = 0; i < maxLen; i += 1) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) return av - bv;
  }
  return 0;
}

export function formatMegabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isTrustedGitHubAssetUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export async function fetchLatestGitHubRelease(): Promise<
  ActionResult<ReleaseUpdateInfo>
> {
  if (!UPDATE_REPOSITORY) return fail('OwnOS updates are paused.');
  const currentVersion = getInstalledAppVersion();

  try {
    const response = await fetch(`https://api.github.com/repos/${UPDATE_REPOSITORY}/releases/latest`, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `OwnOS/${currentVersion}`,
      },
    });

    if (response.status === 404) {
      return fail(
        'No GitHub release published yet. Publish a release with an .apk asset first.'
      );
    }

    if (!response.ok) {
      return fail(`GitHub returned status ${response.status}. Try again later.`);
    }

    const payload = (await response.json()) as GitHubReleaseApiResponse;
    const tag = payload.tag_name?.trim();
    if (!tag) {
      return fail('Latest GitHub release is missing a version tag.');
    }

    const assets = Array.isArray(payload.assets) ? payload.assets : [];
    const apkAsset = assets.find(
      (asset) =>
        typeof asset.name === 'string' &&
        asset.name.toLowerCase().endsWith('.apk') &&
        typeof asset.browser_download_url === 'string' &&
        isTrustedGitHubAssetUrl(asset.browser_download_url)
    );

    if (!apkAsset) {
      return fail(
        `Release ${tag} has no Android .apk file attached yet.`
      );
    }

    const latestVersion = normalizeVersion(tag);
    const hasUpdate = compareSemver(latestVersion, currentVersion) > 0;

    return ok({
      currentVersion,
      latestVersion,
      releaseName: payload.name?.trim() || `OwnOS v${latestVersion}`,
      releaseNotes: payload.body?.trim() || '',
      publishedAt: payload.published_at ?? null,
      apkName: apkAsset.name,
      apkUrl: apkAsset.browser_download_url,
      apkSizeBytes: Number(apkAsset.size) || 0,
      hasUpdate,
    });
  } catch {
    return fail(
      'Could not reach GitHub. Check your internet connection and try again.'
    );
  }
}

export async function downloadReleaseApk(
  release: ReleaseUpdateInfo,
  onProgress: (progress: DownloadProgress) => void
): Promise<ActionResult<string>> {
  if (Platform.OS !== 'android') {
    return fail('In-app APK updates are supported on Android devices only.');
  }

  if (!isTrustedGitHubAssetUrl(release.apkUrl)) {
    return fail('Blocked untrusted APK download host.');
  }

  const cacheDir = FileSystem.cacheDirectory;
  if (!cacheDir) {
    return fail('Local cache directory is unavailable.');
  }

  const safeFileName = `ownos-v${release.latestVersion.replace(/[^0-9A-Za-z._-]/g, '_')}.apk`;
  const targetUri = `${cacheDir}${safeFileName}`;

  try {
    await FileSystem.deleteAsync(targetUri, { idempotent: true });

    const resumable = FileSystem.createDownloadResumable(
      release.apkUrl,
      targetUri,
      {},
      (data) => {
        const expected =
          data.totalBytesExpectedToWrite > 0
            ? data.totalBytesExpectedToWrite
            : release.apkSizeBytes;
        const fraction =
          expected > 0
            ? Math.min(1, Math.max(0, data.totalBytesWritten / expected))
            : 0;
        onProgress({
          writtenBytes: data.totalBytesWritten,
          totalBytes: expected,
          fraction,
        });
      }
    );

    const result = await resumable.downloadAsync();
    if (!result || result.status < 200 || result.status >= 300) {
      return fail('APK download did not complete. Please try again.');
    }

    return ok(result.uri);
  } catch {
    return fail('Failed to download the update APK. Check your connection.');
  }
}

export async function launchAndroidApkInstaller(
  localApkUri: string
): Promise<ActionResult<void>> {
  if (Platform.OS !== 'android') {
    return fail('APK installation is only available on Android.');
  }

  try {
    const contentUri = await FileSystem.getContentUriAsync(localApkUri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      type: 'application/vnd.android.package-archive',
      flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
    });
    return ok();
  } catch {
    return fail(
      'Could not open Android installer. Allow "Install unknown apps" for OwnOS in Android Settings.'
    );
  }
}
