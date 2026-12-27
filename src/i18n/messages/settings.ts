import { defineMessages } from "@/i18n/define-messages";

export const settings = defineMessages({
  es: {
    title: "Ajustes",
    language: "Idioma de la app",
    languageHelp: "No cambia el contenido del sitio web.",
    systemLanguage: "Como el teléfono",
    openWebsite: "Ver el sitio web",
    websiteFailed: "No se pudo abrir el sitio",
    version: "Versión {version}",
    signOut: "Cerrar sesión",
    signOutTitle: "¿Cerrar sesión?",
    signOutText:
      "Se borran los formularios sin guardar de este teléfono. Puede tardar unos segundos.",
    signOutConfirm: "Sí, cerrar sesión",
  },
  en: {
    title: "Settings",
    language: "App language",
    languageHelp: "It does not change the content of the website.",
    systemLanguage: "Same as the phone",
    openWebsite: "View the website",
    websiteFailed: "The website could not be opened",
    version: "Version {version}",
    signOut: "Sign out",
    signOutTitle: "Sign out?",
    signOutText:
      "Unsaved forms on this phone are deleted. It can take a few seconds.",
    signOutConfirm: "Yes, sign out",
  },
});
