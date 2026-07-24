import { describe, expect, it, vi } from "vitest";

import { updateInviteGateSetting } from "@/lib/settings/system-settings";

describe("system settings store", () => {
  it("creates missing system settings schema before saving the invite gate", async () => {
    const execute = vi.fn(async () => undefined);
    const payloads: unknown[] = [];
    let updateCalls = 0;

    const fakeDb = {
      execute,
      update: () => ({
        set: (payload: unknown) => {
          payloads.push(payload);

          return {
            where: () => ({
              returning: async () => {
                updateCalls += 1;

                if (updateCalls === 1) {
                  throw Object.assign(new Error('relation "system_settings" does not exist'), {
                    code: "42P01",
                  });
                }

                return [{ id: "global", inviteGateRequired: 0, updatedAt: null }];
              },
            }),
          };
        },
      }),
      insert: () => ({
        values: () => ({
          returning: async () => [],
        }),
      }),
    };

    const settings = await updateInviteGateSetting(fakeDb, {
      inviteGateRequired: false,
      updatedBy: "device-owner",
    });

    expect(settings.inviteGateRequired).toBe(false);
    expect(execute).toHaveBeenCalledTimes(2);
    expect(payloads).toHaveLength(2);
    expect(payloads).toEqual([
      expect.objectContaining({ inviteGateRequired: 0, updatedBy: null }),
      expect.objectContaining({ inviteGateRequired: 0, updatedBy: null }),
    ]);
  });
});
