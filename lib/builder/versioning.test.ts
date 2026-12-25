import test from "node:test";
import assert from "node:assert/strict";
import { getPresetForIndustry } from "./presets";
import {
  checkoutCheckpointToWorking,
  commitWorkingDraft,
  deployCheckpointToEnv,
  ensureVersioningState,
  prepareServerPayloadForSave,
  promoteEnvironmentSnapshot,
  resolveWebsiteForEnvironment,
} from "./versioning";
import { resolveEditingBoxStyle, applyResponsiveBoxPatch } from "@/components/builder/nested-element-inspector";
import type { ElementBoxStyle } from "./types";

test("DEV checkpoints isolate unreleased edits from live PROD until promoted/deployed", () => {
  const base = ensureVersioningState(
    getPresetForIndustry("jewellery", "Kaju Katli Studio"),
    "Owner"
  );
  const initialProdTitle = base.versioning!.environments.prod.snapshot.businessName;
  assert.equal(initialProdTitle, "Kaju Katli Studio");

  // Modify working copy and commit ONLY to DEV
  const modified = { ...base, businessName: "Kaju Studio V2 (DEV)" };
  const { nextWorkingConfig: devCommitted, checkpoint: cp2 } = commitWorkingDraft(
    modified,
    { message: "Rename brand in DEV", targetEnv: "dev", author: "Owner" }
  );

  // Server payload must keep PROD intact at top-level and under prod env
  const serverSaved = prepareServerPayloadForSave(devCommitted, "Owner");
  assert.equal(serverSaved.businessName, "Kaju Katli Studio");
  assert.equal(
    resolveWebsiteForEnvironment(serverSaved, "prod").config?.businessName,
    "Kaju Katli Studio"
  );
  assert.equal(
    resolveWebsiteForEnvironment(serverSaved, "dev").config?.businessName,
    "Kaju Studio V2 (DEV)"
  );
  assert.equal(
    resolveWebsiteForEnvironment(serverSaved, "uat").config?.businessName,
    "Kaju Katli Studio"
  );

  // Promote DEV -> UAT, still PROD untouched
  const promotedUat = promoteEnvironmentSnapshot(devCommitted, "dev", "uat", "Owner");
  const serverUat = prepareServerPayloadForSave(promotedUat, "Owner");
  assert.equal(
    resolveWebsiteForEnvironment(serverUat, "uat").config?.businessName,
    "Kaju Studio V2 (DEV)"
  );
  assert.equal(
    resolveWebsiteForEnvironment(serverUat, "prod").config?.businessName,
    "Kaju Katli Studio"
  );

  // Promote UAT -> PROD, now live PROD reflects the release
  const promotedProd = promoteEnvironmentSnapshot(promotedUat, "uat", "prod", "Owner");
  const serverProd = prepareServerPayloadForSave(promotedProd, "Owner");
  assert.equal(serverProd.businessName, "Kaju Studio V2 (DEV)");
  assert.equal(
    resolveWebsiteForEnvironment(serverProd, "prod").config?.businessName,
    "Kaju Studio V2 (DEV)"
  );

  // Git checkout back to checkpoint #1 restores baseline into Studio working editor
  const cp1Id = serverProd.versioning!.checkpoints.find((c) => c.number === 1)!.id;
  const checkedOut = checkoutCheckpointToWorking(serverProd, cp1Id);
  assert.equal(checkedOut.businessName, "Kaju Katli Studio");
  assert.equal(checkedOut.versioning?.checkedOutCheckpointId, cp1Id);

  // Rollback PROD directly to checkpoint #1, while keeping cp2 available
  const rolledBack = deployCheckpointToEnv(serverProd, cp1Id, "prod", "Owner");
  assert.equal(
    resolveWebsiteForEnvironment(rolledBack, "prod").config?.businessName,
    "Kaju Katli Studio"
  );
  assert.ok(rolledBack.versioning!.checkpoints.some((c) => c.id === cp2.id));
});

test("Responsive element styles isolate tablet/mobile overrides unless synced across all screens", () => {
  const synced: ElementBoxStyle = { paddingTop: 24, responsiveSyncAll: true };
  assert.equal(resolveEditingBoxStyle(synced, "mobile").paddingTop, 24);

  // Custom per-screen edits only modify chosen breakpoint
  const customMode: ElementBoxStyle = { ...synced, responsiveSyncAll: false };
  const withMobile = applyResponsiveBoxPatch(customMode, { paddingTop: 8, hidden: true }, "mobile");
  assert.equal(resolveEditingBoxStyle(withMobile, "desktop").paddingTop, 24);
  assert.equal(resolveEditingBoxStyle(withMobile, "desktop").hidden, undefined);
  assert.equal(resolveEditingBoxStyle(withMobile, "tablet").paddingTop, 24);
  assert.equal(resolveEditingBoxStyle(withMobile, "mobile").paddingTop, 8);
  assert.equal(resolveEditingBoxStyle(withMobile, "mobile").hidden, true);
});
