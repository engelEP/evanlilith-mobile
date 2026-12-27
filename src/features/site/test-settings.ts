import type { SettingsResponse } from "@/contracts/admin-v1";

export const testSettings: SettingsResponse = {
  contact: {
    whatsappNumber: "50500000000",
    email: "hola@test.dev",
    instagramUrl: "https://www.instagram.com/test",
    facebookUrl: null,
    tiktokUrl: null,
  },
  texts: {
    heroTitle: { es: "Título de prueba", en: "Test title" },
    heroText: { es: "Portada de prueba", en: "Test hero" },
    aboutText: { es: "Nosotros de prueba", en: "Test about" },
  },
};
