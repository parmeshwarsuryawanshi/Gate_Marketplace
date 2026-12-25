import { eq } from "drizzle-orm";
import * as schema from "../db/schema";
import { applyPostgresMigrations } from "../lib/server/postgres-relational";
import { getPgPool, withSystemTx, withTenantTx } from "../lib/server/postgres-tx";

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.log("SKIP: DATABASE_URL not set. Set DATABASE_URL in .env to run live PostgreSQL RLS verification.");
    return;
  }

  const { applied } = await applyPostgresMigrations();
  console.log("MIGRATIONS_APPLIED:", applied.join(", "));

  await withSystemTx("rls_test_runner", async (tx) => {
    await tx
      .insert(schema.users)
      .values([
        {
          id: "usr_rls_a",
          name: "RLS Owner A",
          email: "rlsa@gate.test",
          phone: "9900000001",
          legacyRole: "seller",
          passwordHash: "test",
        },
        {
          id: "usr_rls_b",
          name: "RLS Owner B",
          email: "rlsb@gate.test",
          phone: "9900000002",
          legacyRole: "seller",
          passwordHash: "test",
        },
      ])
      .onConflictDoNothing();

    await tx
      .insert(schema.organizations)
      .values([
        {
          id: "org_rls_a",
          slug: "rls-alpha-co",
          name: "RLS Alpha Co",
          orgType: "business",
          subscriptionPlanId: "plan_free",
          createdByUserId: "usr_rls_a",
        },
        {
          id: "org_rls_b",
          slug: "rls-beta-co",
          name: "RLS Beta Co",
          orgType: "business",
          subscriptionPlanId: "plan_free",
          createdByUserId: "usr_rls_b",
        },
      ])
      .onConflictDoNothing();

    await tx
      .insert(schema.businessShops)
      .values([
        {
          id: "shop_rls_a",
          organizationId: "org_rls_a",
          slug: "rls-alpha-co",
          name: "Alpha Shop",
          category: "Food",
        },
        {
          id: "shop_rls_b",
          organizationId: "org_rls_b",
          slug: "rls-beta-co",
          name: "Beta Shop",
          category: "Handmade",
        },
      ])
      .onConflictDoNothing();
  });

  const rowsSeenByA = await withTenantTx(
    { organizationId: "org_rls_a", userId: "usr_rls_a" },
    async (tx) => tx.select().from(schema.businessShops)
  );
  const leakedBToA = rowsSeenByA.some((s) => s.organizationId === "org_rls_b");
  if (leakedBToA) {
    throw new Error("RLS ISOLATION FAILURE: Tenant A observed Tenant B rows!");
  }

  const rowsSeenByB = await withTenantTx(
    { organizationId: "org_rls_b", userId: "usr_rls_b" },
    async (tx) => tx.select().from(schema.businessShops).where(eq(schema.businessShops.organizationId, "org_rls_a"))
  );
  if (rowsSeenByB.length > 0) {
    throw new Error("RLS ISOLATION FAILURE: Tenant B queried Tenant A rows!");
  }

  console.log("POSTGRES_RLS_VERIFIED:OK");
  await getPgPool().end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
