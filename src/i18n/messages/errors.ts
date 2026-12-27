import type { AppErrorCode } from "@/api/errors";
import type { FieldCode } from "@/contracts/admin-v1";
import { defineMessages } from "@/i18n/define-messages";

export const errors = defineMessages({
  es: {
    codes: {
      INVALID_JSON: "La app envió algo mal. Cierra la app y vuelve a intentar.",
      VALIDATION_FAILED: "Hay datos por corregir. Revisa los campos marcados.",
      UNAUTHENTICATED: "Tu sesión terminó. Vuelve a iniciar sesión.",
      FORBIDDEN: "Esta cuenta no puede editar el sitio. Entra con otra cuenta.",
      NOT_FOUND: "Esto ya no existe. Vuelve a la lista y actualízala.",
      NOT_PUBLISHABLE: "Falta información para publicar. Completa lo marcado.",
      CONFLICT:
        "No se pudo porque algo cambió o está en uso. Actualiza y revisa.",
      TOO_LARGE: "Lo que enviaste es demasiado grande. Usa algo más pequeño.",
      UNSUPPORTED_MEDIA_TYPE:
        "Ese tipo de archivo no sirve. Elige otra foto y vuelve a intentar.",
      CMS_DISABLED:
        "El sitio aún no está listo para editar. Revisa su configuración.",
      AUTH_UNAVAILABLE:
        "No se pudo verificar tu sesión. Inténtalo en unos minutos.",
      STORAGE_UNAVAILABLE:
        "No se pueden guardar fotos ahora. Inténtalo en unos minutos.",
      UNEXPECTED: "Algo salió mal. Vuelve a intentar.",
      NETWORK: "No hay conexión. Revisa tu internet y vuelve a intentar.",
      TIMEOUT: "Tardó demasiado. Revisa tu internet y vuelve a intentar.",
      INVALID_RESPONSE:
        "El sitio respondió algo inesperado. Inténtalo más tarde.",
      INVALID_CREDENTIALS:
        "El correo o la contraseña no coinciden. Revísalos e inténtalo.",
      RATE_LIMITED: "Hiciste muchos intentos. Espera unos minutos.",
    } satisfies Record<AppErrorCode, string>,
    fields: {
      REQUIRED: "Falta este dato. Complétalo.",
      INVALID: "No es válido. Revísalo.",
      TOO_LONG: "Es muy largo. Acórtalo.",
      UNKNOWN: "No se reconoce. Elige otra opción.",
      IN_USE: "Está en uso. Quítalo de donde se usa primero.",
      LIMIT: "Ya llegaste al máximo. Quita otro primero.",
    } satisfies Record<FieldCode, string>,
  },
  en: {
    codes: {
      INVALID_JSON: "The app sent something wrong. Close it and try again.",
      VALIDATION_FAILED: "Some details need fixing. Check the marked fields.",
      UNAUTHENTICATED: "Your session ended. Sign in again.",
      FORBIDDEN: "This account cannot edit the site. Use another account.",
      NOT_FOUND: "This no longer exists. Go back to the list and refresh it.",
      NOT_PUBLISHABLE: "Some details are missing to publish. Fill them in.",
      CONFLICT: "Something changed or is in use. Refresh and check.",
      TOO_LARGE: "What you sent is too big. Use something smaller.",
      UNSUPPORTED_MEDIA_TYPE:
        "That kind of file does not work. Choose another photo and try again.",
      CMS_DISABLED:
        "The site is not ready for editing yet. Check how it is set up.",
      AUTH_UNAVAILABLE:
        "Your session could not be checked. Try again in a few minutes.",
      STORAGE_UNAVAILABLE:
        "Photos cannot be saved right now. Try again in a few minutes.",
      UNEXPECTED: "Something went wrong. Try again.",
      NETWORK: "There is no connection. Check your internet and try again.",
      TIMEOUT: "It took too long. Check your internet and try again.",
      INVALID_RESPONSE:
        "The site answered something unexpected. Try again later.",
      INVALID_CREDENTIALS:
        "The email or password do not match. Check them and try again.",
      RATE_LIMITED: "Too many attempts. Wait a few minutes.",
    },
    fields: {
      REQUIRED: "This is missing. Fill it in.",
      INVALID: "This is not valid. Check it.",
      TOO_LONG: "This is too long. Shorten it.",
      UNKNOWN: "This is not recognized. Choose another option.",
      IN_USE: "This is in use. Remove it from where it is used first.",
      LIMIT: "You reached the maximum. Remove another one first.",
    },
  },
});
