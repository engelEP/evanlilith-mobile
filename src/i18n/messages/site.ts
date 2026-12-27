import { defineMessages } from "@/i18n/define-messages";

export const site = defineMessages({
  es: {
    title: "Textos y contacto",
    textsSection: "Textos del sitio",
    contactSection: "Contacto",
    texts: {
      heroTitle: "Título de portada",
      heroText: "Texto de portada",
      aboutText: "Texto sobre el negocio",
    },
    channels: {
      whatsappNumber: "WhatsApp",
      email: "Correo de contacto",
      instagramUrl: "Instagram",
      facebookUrl: "Facebook",
      tiktokUrl: "TikTok",
    },
    whatsappHelp: "Escríbelo con el código de tu país.",
    profileHelp: "Escribe @usuario o pega la dirección del perfil.",
    hidden: "Vacío: no aparece en el sitio.",
    willUse: "En el sitio: {value}",
    save: "Guardar",
    saved: "Se guardaron los textos y el contacto",
    saveFailed: "No se guardó",
    restored: "Recuperamos cambios sin guardar",
  },
  en: {
    title: "Texts and contact",
    textsSection: "Website texts",
    contactSection: "Contact",
    texts: {
      heroTitle: "Home page title",
      heroText: "Home page text",
      aboutText: "About text",
    },
    channels: {
      whatsappNumber: "WhatsApp",
      email: "Contact email",
      instagramUrl: "Instagram",
      facebookUrl: "Facebook",
      tiktokUrl: "TikTok",
    },
    whatsappHelp: "Include your country code.",
    profileHelp: "Type @username or paste the profile address.",
    hidden: "Empty: it does not appear on the website.",
    willUse: "On the website: {value}",
    save: "Save",
    saved: "Texts and contact were saved",
    saveFailed: "It was not saved",
    restored: "We recovered unsaved changes",
  },
});
