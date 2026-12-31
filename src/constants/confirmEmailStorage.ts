/**
 * Session storage keys for the address shown on the confirm pages. It must not be in the URL or in the history state,
 * because analytics scripts record both.
 */
export const SIGNUP_CONFIRM_EMAIL_KEY = "signupConfirmEmail";
export const PASSWORD_RESET_CONFIRM_EMAIL_KEY = "passwordResetConfirmEmail";
