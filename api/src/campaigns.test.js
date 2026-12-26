import { describe, expect, it, vi } from "vitest";
import { forCampaign } from "./campaigns.js";

describe("forCampaign", () => {
  it.each([[null, "westeros", "campaign.json"], ["westeros", "westeros", "campaign.json"], ["board-game", "board-game", "board-game.json"], ["dance", "dance", "dance-of-the-dragons.json"]])("name %j uses %s", async (name, id, file) => {
    const answer = vi.fn(async () => "reply");
    expect(await forCampaign(name, answer)).toBe("reply");
    expect(answer).toHaveBeenCalledWith({ id, file });
  });

  it.each(["", "narnia", "campaign.json", "../campaign", "constructor", "Westeros"])("refuses %j without touching any file", async (name) => {
    const answer = vi.fn();
    const res = await forCampaign(name, answer);
    expect(res.status).toBe(404);
    expect(answer).not.toHaveBeenCalled();
  });
});
