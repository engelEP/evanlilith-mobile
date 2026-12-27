import { env, mockApiUrl, parseApiUrl } from "@/config/env";

test("reads the address of the environment", () => {
  expect(env.apiUrl).toBe("https://api.test/api/admin/v1");
});

test("removes trailing slashes", () => {
  expect(parseApiUrl("https://a.test/v1//", false)).toBe("https://a.test/v1");
});

test("allows http only in development", () => {
  expect(parseApiUrl("http://10.0.2.2:3000/v1", true)).toBe(
    "http://10.0.2.2:3000/v1",
  );
  expect(() => parseApiUrl("http://a.test", false)).toThrow("https");
});

test.each([undefined, "", "secret-value", "ftp://a.test"])(
  "refuses %p without repeating it",
  (value) => {
    expect(() => parseApiUrl(value, true)).toThrow("EXPO_PUBLIC_API_URL");
    expect(() => parseApiUrl(value, true)).not.toThrow("secret-value");
  },
);

test("the fake API is behind the development server", () => {
  expect(mockApiUrl("abc-8081.exp.direct")).toBe(
    "https://abc-8081.exp.direct/api/admin/v1",
  );
  expect(mockApiUrl("192.168.1.5:8081")).toBe(
    "http://192.168.1.5:8081/api/admin/v1",
  );
});

test("a release build refuses the fake API", () => {
  expect(() => parseApiUrl("mock", false)).toThrow(/https/);
});
