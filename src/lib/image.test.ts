import { checkImageFile, fitWithin } from "./image";

describe("image helpers", () => {
  it("scales the longest edge down and never up", () => {
    expect(fitWithin(1600, 900)).toEqual({ width: 800, height: 450 });
    expect(fitWithin(900, 1800)).toEqual({ width: 400, height: 800 });
    expect(fitWithin(300, 200)).toEqual({ width: 300, height: 200 });
  });

  it("rejects non-images and very large files", () => {
    expect(checkImageFile(new File(["x"], "a.txt", { type: "text/plain" }))).toMatch(/image file/);
    const big = new File(["x"], "a.jpg", { type: "image/jpeg" });
    Object.defineProperty(big, "size", { value: 9 * 1024 * 1024 });
    expect(checkImageFile(big)).toMatch(/8 MB/);
    expect(checkImageFile(new File(["x"], "a.jpg", { type: "image/jpeg" }))).toBeUndefined();
  });
});
