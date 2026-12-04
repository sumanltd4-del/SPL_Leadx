
/**
 * SPL LEADX
 * Application logger
 *
 * Never log passwords, OTPs, bank details,
 * access tokens or private user information.
 */

const IS_DEVELOPMENT = import.meta.env.DEV;

const PREFIX = "[SPL LEADX]";

function output(level, message, data) {
  if (!IS_DEVELOPMENT) return;

  const timestamp = new Date().toISOString();
  const formattedMessage = `${PREFIX} [${timestamp}] ${message}`;

  switch (level) {
    case "error":
      console.error(formattedMessage, data ?? "");
      break;

    case "warn":
      console.warn(formattedMessage, data ?? "");
      break;

    case "debug":
      console.debug(formattedMessage, data ?? "");
      break;

    default:
      console.log(formattedMessage, data ?? "");
  }
}

export const logger = {
  info(message, data) {
    output("info", message, data);
  },

  success(message, data) {
    output("info", `✓ ${message}`, data);
  },

  warn(message, data) {
    output("warn", message, data);
  },

  error(message, data) {
    output("error", message, data);
  },

  debug(message, data) {
    output("debug", message, data);
  },

  group(label) {
    if (IS_DEVELOPMENT) {
      console.group(`${PREFIX} ${label}`);
    }
  },

  groupEnd() {
    if (IS_DEVELOPMENT) {
      console.groupEnd();
    }
  },

  time(label) {
    if (IS_DEVELOPMENT) {
      console.time(`${PREFIX} ${label}`);
    }
  },

  timeEnd(label) {
    if (IS_DEVELOPMENT) {
      console.timeEnd(`${PREFIX} ${label}`);
    }
  },
};

export default logger;
