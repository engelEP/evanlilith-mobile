import { normalizeContact, type Channel } from "@/features/site/contact";

it.each([
  ["+505 8888-7777", "50588887777"],
  ["(505) 8888 7777", "50588887777"],
  ["00505 8888 7777", "50588887777"],
  ["+505 (8888)–7777", "50588887777"],
  ["50588887777", "50588887777"],
  ["   ", null],
  ["", null],
  ["8888 7777", undefined],
  ["+8888 7777", undefined],
  ["1234567", undefined],
  ["1234567890123456", undefined],
  ["08888 7777", undefined],
  ["505+88887777", undefined],
  ["8888-7777 ext 2", undefined],
  ["phone", undefined],
])("whatsapp %j", (typed, sent) => {
  expect(normalizeContact("whatsappNumber", typed)).toBe(sent);
});

const ig = "https://www.instagram.com/";
const fb = "https://www.facebook.com/";
const tt = "https://www.tiktok.com/@";

it.each<[Channel, string, string | null | undefined]>([
  ["instagramUrl", "@test.nails", `${ig}test.nails`],
  ["instagramUrl", " test_nails ", `${ig}test_nails`],
  ["instagramUrl", "instagram.com/test", "https://instagram.com/test"],
  ["instagramUrl", "WWW.Instagram.com/Test", `${ig}Test`],
  ["instagramUrl", "http://instagram.com/test", "https://instagram.com/test"],
  ["instagramUrl", `${ig}test?igsh=1`, `${ig}test?igsh=1`],
  ["instagramUrl", "https://links.test/me", "https://links.test/me"],
  ["instagramUrl", "", null],
  ["instagramUrl", "instagram.com", undefined],
  ["instagramUrl", "https://instagram.com/", undefined],
  ["instagramUrl", "facebook.com/test", undefined],
  ["instagramUrl", "https://facebook.com/test", undefined],
  ["instagramUrl", "mysite.com", undefined],
  ["instagramUrl", "test nails", undefined],
  ["instagramUrl", "test/nails", undefined],
  ["instagramUrl", "@", undefined],
  ["instagramUrl", "ftp://instagram.com/test", undefined],
  ["instagramUrl", "https://localhost/test", undefined],
  ["facebookUrl", "test.nails", `${fb}test.nails`],
  ["facebookUrl", "fb.com/test", "https://fb.com/test"],
  ["facebookUrl", `${fb}profile.php?id=12`, `${fb}profile.php?id=12`],
  ["facebookUrl", "Test Nails", undefined],
  ["tiktokUrl", "@test", `${tt}test`],
  ["tiktokUrl", "test", `${tt}test`],
  ["tiktokUrl", "tiktok.com/@test", "https://tiktok.com/@test"],
  ["tiktokUrl", "vm.tiktok.com/abc", "https://vm.tiktok.com/abc"],
  ["tiktokUrl", "tiktok.com/test", undefined],
  ["email", " hola@test.dev ", "hola@test.dev"],
  ["email", "hola@", undefined],
  ["email", "", null],
])("%s %j", (channel, typed, sent) => {
  expect(normalizeContact(channel, typed)).toBe(sent);
});
