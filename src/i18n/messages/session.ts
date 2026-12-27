import { defineMessages } from "@/i18n/define-messages";

export const session = defineMessages({
  es: {
    title: "Iniciar sesión",
    logo: "EvanLilith Press On Nails",
    email: "Correo",
    password: "Contraseña",
    showPassword: "Mostrar contraseña",
    hidePassword: "Ocultar contraseña",
    signIn: "Entrar",
    failed: "No se pudo entrar",
    expiredTitle: "Tu sesión terminó",
    expiredText:
      "Vuelve a iniciar sesión. Lo que escribiste sigue guardado en este teléfono.",
    forbiddenTitle: "Cerramos tu sesión",
    forbiddenText:
      "Esa cuenta no puede editar el sitio. Entra con la cuenta administradora. Lo que escribiste sigue guardado.",
  },
  en: {
    title: "Sign in",
    logo: "EvanLilith Press On Nails",
    email: "Email",
    password: "Password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    signIn: "Log in",
    failed: "You could not sign in",
    expiredTitle: "Your session ended",
    expiredText: "Sign in again. What you wrote is still saved on this phone.",
    forbiddenTitle: "We signed you out",
    forbiddenText:
      "That account cannot edit the site. Use the administrator account. What you wrote is still saved.",
  },
});
