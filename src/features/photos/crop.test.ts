import { centerCrop, fitWithin } from "@/features/photos/crop";

describe("centerCrop", () => {
  it("cuts the sides of a landscape picture", () => {
    expect(centerCrop({ width: 4000, height: 3000 })).toEqual({
      originX: 800,
      originY: 0,
      width: 2400,
      height: 3000,
    });
  });

  it("cuts top and bottom of a tall portrait picture", () => {
    expect(centerCrop({ width: 3000, height: 4000 })).toEqual({
      originX: 0,
      originY: 125,
      width: 3000,
      height: 3750,
    });
  });

  it("cuts the sides of a picture wider than 4:5 but taller than wide", () => {
    expect(centerCrop({ width: 900, height: 1000 })).toEqual({
      originX: 50,
      originY: 0,
      width: 800,
      height: 1000,
    });
  });

  it("leaves a 4:5 picture alone", () => {
    expect(centerCrop({ width: 2000, height: 2500 })).toBeNull();
  });
});

describe("fitWithin", () => {
  it("shrinks the long side and never enlarges", () => {
    expect(fitWithin({ width: 2400, height: 3000 }, 1600)).toEqual({
      width: 1280,
      height: 1600,
    });
    expect(fitWithin({ width: 400, height: 500 }, 1600)).toEqual({
      width: 400,
      height: 500,
    });
  });
});
