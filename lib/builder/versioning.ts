import type {
  WebsiteCheckpoint,
  WebsiteConfig,
  WebsiteEnvironment,
  WebsiteEnvironmentDeployment,
  WebsiteSnapshot,
  WebsiteVersioningState,
} from "@/lib/builder/types";

const MAX_CHECKPOINTS = 40;

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function generateShortHash(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(6, "0").slice(0, 6);
}

/**
 * Strips `versioning` metadata and returns a clean, immutable WebsiteSnapshot.
 */
export function extractWebsiteSnapshot(config: WebsiteConfig): WebsiteSnapshot {
  const {
    version,
    ownerType,
    ownerId,
    businessName,
    industry,
    theme,
    socialLinks,
    navigation,
    footer,
    assets,
    pages,
  } = config;
  return deepClone({
    version,
    ownerType,
    ownerId,
    businessName,
    industry,
    theme,
    socialLinks,
    navigation,
    footer,
    assets,
    pages,
  });
}

function makeDeployment(
  checkpoint: WebsiteCheckpoint
): WebsiteEnvironmentDeployment {
  return {
    checkpointId: checkpoint.id,
    shortHash: checkpoint.shortHash,
    message: checkpoint.message,
    updatedAt: checkpoint.createdAt,
    snapshot: deepClone(checkpoint.snapshot),
  };
}

/**
 * Initializes `versioning` on older/legacy configs with Checkpoint #1 live on DEV, UAT, and PROD.
 */
export function ensureVersioningState(
  config: WebsiteConfig,
  author = "Merchant"
): WebsiteConfig {
  if (
    config.versioning &&
    config.versioning.environments?.dev &&
    config.versioning.environments?.uat &&
    config.versioning.environments?.prod
  ) {
    return config;
  }

  const snapshot = extractWebsiteSnapshot(config);
  const now = new Date().toISOString();
  const shortHash = generateShortHash(
    `${config.ownerId || config.businessName}-init-${snapshot.pages.length}`
  );
  const initialCheckpoint: WebsiteCheckpoint = {
    id: `chk-${shortHash}-1`,
    shortHash,
    number: 1,
    message: "Initial storefront baseline",
    createdAt: now,
    author,
    environment: "prod",
    snapshot,
  };

  const dep = makeDeployment(initialCheckpoint);
  const versioning: WebsiteVersioningState = {
    environments: {
      dev: deepClone(dep),
      uat: deepClone(dep),
      prod: deepClone(dep),
    },
    checkpoints: [initialCheckpoint],
    checkedOutCheckpointId: initialCheckpoint.id,
  };

  return {
    ...config,
    versioning,
  };
}

/**
 * Hydrates Studio editor working tree from the DEV environment (while preserving full versioning state).
 */
export function hydrateStudioWorkingConfig(
  storedConfig: WebsiteConfig,
  author = "Merchant"
): WebsiteConfig {
  const initialized = ensureVersioningState(storedConfig, author);
  const devSnapshot = initialized.versioning?.environments?.dev?.snapshot;
  if (!devSnapshot) return initialized;
  return {
    ...deepClone(devSnapshot),
    versioning: deepClone(initialized.versioning),
  };
}

/**
 * Resolves which snapshot should be rendered by /shops/[slug] or /events/[slug]
 * based on `?env=dev|uat|prod` query parameter. Defaults strictly to PROD.
 */
export function resolveWebsiteForEnvironment(
  storedConfig: WebsiteConfig | undefined,
  requestedEnv?: string | null
): {
  config: WebsiteConfig | undefined;
  activeEnv: WebsiteEnvironment;
  deployment?: WebsiteEnvironmentDeployment;
} {
  if (!storedConfig) return { config: undefined, activeEnv: "prod" };

  const normalized: WebsiteEnvironment =
    requestedEnv === "dev" || requestedEnv === "uat" ? requestedEnv : "prod";

  if (!storedConfig.versioning?.environments) {
    return { config: storedConfig, activeEnv: "prod" };
  }

  const dep =
    storedConfig.versioning.environments[normalized] ||
    storedConfig.versioning.environments.prod;

  if (!dep?.snapshot) {
    return { config: storedConfig, activeEnv: normalized };
  }

  return {
    activeEnv: normalized,
    deployment: dep,
    config: {
      ...deepClone(dep.snapshot),
      versioning: storedConfig.versioning,
    },
  };
}

/**
 * Creates a new immutable checkpoint from the Studio working draft and saves it into `targetEnv`.
 */
export function commitWorkingDraft(
  config: WebsiteConfig,
  opts: {
    message?: string;
    targetEnv?: WebsiteEnvironment;
    author?: string;
  }
): {
  nextWorkingConfig: WebsiteConfig;
  checkpoint: WebsiteCheckpoint;
} {
  const base = ensureVersioningState(config, opts.author);
  const versioning = deepClone(base.versioning!);
  const targetEnv = opts.targetEnv || "dev";
  const nextNum =
    (versioning.checkpoints[0]?.number || versioning.checkpoints.length) + 1;
  const now = new Date().toISOString();
  const snapshot = extractWebsiteSnapshot(base);
  const cleanMsg =
    (opts.message || "").trim() ||
    (targetEnv === "prod"
      ? `Release #${nextNum} to PROD`
      : targetEnv === "uat"
        ? `Stage #${nextNum} to UAT`
        : `Checkpoint #${nextNum} (DEV)`);

  const shortHash = generateShortHash(
    `${now}-${nextNum}-${cleanMsg}-${snapshot.pages.length}`
  );
  const checkpoint: WebsiteCheckpoint = {
    id: `chk-${shortHash}-${nextNum}`,
    shortHash,
    number: nextNum,
    message: cleanMsg,
    createdAt: now,
    author: opts.author || "Merchant",
    environment: targetEnv,
    parentId: versioning.checkedOutCheckpointId || versioning.checkpoints[0]?.id,
    snapshot,
  };

  const dep = makeDeployment(checkpoint);
  versioning.environments.dev = deepClone(dep);
  if (targetEnv === "uat") {
    versioning.environments.uat = deepClone(dep);
  } else if (targetEnv === "prod") {
    versioning.environments.uat = deepClone(dep);
    versioning.environments.prod = deepClone(dep);
  }

  versioning.checkpoints = [checkpoint, ...versioning.checkpoints].slice(
    0,
    MAX_CHECKPOINTS
  );
  versioning.checkedOutCheckpointId = checkpoint.id;

  return {
    checkpoint,
    nextWorkingConfig: {
      ...snapshot,
      versioning,
    },
  };
}

/**
 * Promotes the currently deployed snapshot of `fromEnv` -> `toEnv` (e.g., DEV -> UAT, or UAT -> PROD)
 * and appends a promotion checkpoint record.
 */
export function promoteEnvironmentSnapshot(
  config: WebsiteConfig,
  fromEnv: WebsiteEnvironment,
  toEnv: WebsiteEnvironment,
  author = "Merchant"
): WebsiteConfig {
  const base = ensureVersioningState(config, author);
  const versioning = deepClone(base.versioning!);
  const sourceDep = versioning.environments[fromEnv];
  const now = new Date().toISOString();

  const nextNum =
    (versioning.checkpoints[0]?.number || versioning.checkpoints.length) + 1;
  const label = `Promote ${fromEnv.toUpperCase()} → ${toEnv.toUpperCase()} (${sourceDep.shortHash})`;
  const shortHash = generateShortHash(`${now}-${nextNum}-${label}`);

  const checkpoint: WebsiteCheckpoint = {
    id: `chk-${shortHash}-${nextNum}`,
    shortHash,
    number: nextNum,
    message: label,
    createdAt: now,
    author,
    environment: toEnv,
    parentId: sourceDep.checkpointId,
    snapshot: deepClone(sourceDep.snapshot),
  };

  const dep = makeDeployment(checkpoint);
  versioning.environments[toEnv] = deepClone(dep);
  if (toEnv === "prod") {
    versioning.checkedOutCheckpointId = checkpoint.id;
  }
  versioning.checkpoints = [checkpoint, ...versioning.checkpoints].slice(
    0,
    MAX_CHECKPOINTS
  );

  return {
    ...extractWebsiteSnapshot(base),
    versioning,
  };
}

/**
 * Loads a historical checkpoint back into the Studio working editor (`git checkout <sha>`).
 */
export function checkoutCheckpointToWorking(
  config: WebsiteConfig,
  checkpointId: string
): WebsiteConfig {
  const base = ensureVersioningState(config);
  const cp = base.versioning?.checkpoints.find((c) => c.id === checkpointId);
  if (!cp) return base;

  return {
    ...deepClone(cp.snapshot),
    versioning: {
      ...deepClone(base.versioning!),
      checkedOutCheckpointId: cp.id,
    },
  };
}

/**
 * Deploys or rolls back any historical checkpoint directly into a target environment (`dev` | `uat` | `prod`).
 */
export function deployCheckpointToEnv(
  config: WebsiteConfig,
  checkpointId: string,
  targetEnv: WebsiteEnvironment,
  author = "Merchant"
): WebsiteConfig {
  const base = ensureVersioningState(config, author);
  const versioning = deepClone(base.versioning!);
  const targetCp = versioning.checkpoints.find((c) => c.id === checkpointId);
  if (!targetCp) return base;

  const now = new Date().toISOString();
  const dep: WebsiteEnvironmentDeployment = {
    checkpointId: targetCp.id,
    shortHash: targetCp.shortHash,
    message: targetCp.message,
    updatedAt: now,
    snapshot: deepClone(targetCp.snapshot),
  };

  versioning.environments[targetEnv] = dep;
  const workingSnapshot =
    targetEnv === "dev"
      ? deepClone(targetCp.snapshot)
      : extractWebsiteSnapshot(base);
  if (targetEnv === "dev") {
    versioning.checkedOutCheckpointId = targetCp.id;
  }

  return {
    ...workingSnapshot,
    versioning,
  };
}

/**
 * Prepares the payload persisted to server storage:
 * Top-level WebsiteConfig fields ALWAYS hold PROD's snapshot so live public websites
 * only reflect changes published to PROD, while `versioning.environments.dev/uat` hold previews.
 */
export function prepareServerPayloadForSave(
  workingConfig: WebsiteConfig,
  author = "Merchant"
): WebsiteConfig {
  const normalized = ensureVersioningState(workingConfig, author);
  const prodSnapshot = normalized.versioning?.environments?.prod?.snapshot;
  if (!prodSnapshot) return normalized;

  return {
    ...deepClone(prodSnapshot),
    versioning: deepClone(normalized.versioning),
  };
}

/**
 * Checks whether the current Studio working tree has uncommitted edits compared to DEV.
 */
export function hasUncommittedChanges(config: WebsiteConfig): boolean {
  const devSnap = config.versioning?.environments?.dev?.snapshot;
  if (!devSnap) return true;
  try {
    return JSON.stringify(extractWebsiteSnapshot(config)) !== JSON.stringify(devSnap);
  } catch {
    return true;
  }
}

export function hasEnvDiff(
  config: WebsiteConfig,
  envA: WebsiteEnvironment,
  envB: WebsiteEnvironment
): boolean {
  const snapA = config.versioning?.environments?.[envA]?.snapshot;
  const snapB = config.versioning?.environments?.[envB]?.snapshot;
  if (!snapA || !snapB) return false;
  try {
    return JSON.stringify(snapA) !== JSON.stringify(snapB);
  } catch {
    return false;
  }
}
